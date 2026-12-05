import { Location } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import * as L from 'leaflet';
import { Subject, catchError, of, switchMap, tap } from 'rxjs';

import { ApiService } from '../../core/api.service';
import { leerError } from '../../core/errores';
import {
  Categoria,
  DireccionSugerida,
  Foto,
  PublicacionDetalle,
  PublicacionRequest,
  ResultadoGeocodificacion,
  QuienVive,
  TipoInmueble,
} from '../../core/modelos';
import { SesionService } from '../../core/sesion.service';
import {
  ETIQUETA_CATEGORIA,
  ETIQUETA_INMUEBLE,
  ETIQUETA_QUIEN_VIVE,
  ejemploDescripcion,
  esViviendaCompleta,
  etiquetaConjunto,
  normalizarCelular,
  pesos,
  urlFoto,
} from '../../shared/formato';
import { LIMITES_ARMENIA, crearMapa, iconoPin } from '../../shared/mapa-base';
import { mensajeError, validadorCelular } from '../../shared/validacion';

const MAX_FOTOS = 8; // igual que nestly.fotos.max-por-publicacion en la API
const MAX_BYTES_FOTO = 8 * 1024 * 1024;
const TIPOS_FOTO = ['image/jpeg', 'image/png', 'image/webp'];

interface FotoNueva {
  archivo: File;
  vista: string;
}

type Campo =
  | 'categoria'
  | 'tipoInmueble'
  | 'precio'
  | 'barrio'
  | 'direccion'
  | 'nombreConjunto'
  | 'piso'
  | 'habitaciones'
  | 'banos'
  | 'metrosCuadrados'
  | 'serviciosIncluidos'
  | 'banoPrivado'
  | 'amoblada'
  | 'internetIncluido'
  | 'alimentacionIncluida'
  | 'habitacionesDisponibles'
  | 'quienVive'
  | 'parqueaderos'
  | 'divisiones'
  | 'frenteMetros'
  | 'fondoMetros'
  | 'descripcion'
  | 'contactoNombre'
  | 'contactoTelefono'
  | 'contactoEmail';

/** Formulario para crear (ruta /publicar) o editar (ruta /publicaciones/:id/editar) una publicación. */
@Component({
  selector: 'app-formulario-publicacion',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './formulario-publicacion.html',
  styleUrl: './formulario-publicacion.scss',
})
export class FormularioPublicacion {
  /** Parámetro :id de la ruta; solo existe al editar. */
  readonly id = input<string>();

  private readonly api = inject(ApiService);
  private readonly sesion = inject(SesionService);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly contenedorMapa = viewChild.required<ElementRef<HTMLDivElement>>('mapa');

  private readonly fb = inject(NonNullableFormBuilder);
  protected readonly form = this.fb.group({
    // Arriendo, venta o habitación; de ahí salen el tipo de oferta y, en habitaciones, el tipo de inmueble
    categoria: this.fb.control<Categoria>('ARRIENDO', Validators.required),
    tipoInmueble: this.fb.control<TipoInmueble>('APARTAMENTO', Validators.required),
    precio: this.fb.control<number | null>(null, [
      Validators.required,
      Validators.min(1),
      Validators.max(100_000_000_000),
    ]),
    barrio: ['', [Validators.required, Validators.maxLength(120)]],
    direccion: ['', [Validators.required, Validators.maxLength(200)]],
    nombreConjunto: ['', Validators.maxLength(120)],
    piso: this.fb.control<number | null>(null, [Validators.min(1), Validators.max(60)]),
    habitaciones: this.fb.control<number | null>(null, [
      Validators.required,
      Validators.min(0),
      Validators.max(30),
    ]),
    banos: this.fb.control<number | null>(null, [Validators.required, Validators.min(0), Validators.max(20)]),
    metrosCuadrados: this.fb.control<number | null>(null, [Validators.min(1), Validators.max(100_000)]),
    serviciosIncluidos: this.fb.control<boolean | null>(null, Validators.required),
    // Solo para habitaciones (los validadores se activan al elegir "Habitación")
    banoPrivado: this.fb.control<boolean | null>(null),
    amoblada: this.fb.control<boolean | null>(null),
    internetIncluido: this.fb.control<boolean | null>(null),
    alimentacionIncluida: this.fb.control<boolean | null>(null),
    habitacionesDisponibles: this.fb.control<number | null>(1),
    quienVive: this.fb.control<QuienVive | null>(null),
    // Locales, oficinas y lotes (los obligatorios se activan según el tipo)
    parqueaderos: this.fb.control<number | null>(null, [Validators.min(0), Validators.max(100)]),
    divisiones: this.fb.control<number | null>(null, [Validators.min(0), Validators.max(100)]),
    frenteMetros: this.fb.control<number | null>(null, [Validators.min(0.1), Validators.max(10_000)]),
    fondoMetros: this.fb.control<number | null>(null, [Validators.min(0.1), Validators.max(10_000)]),
    descripcion: ['', Validators.maxLength(2000)],
    contactoNombre: [this.sesion.usuario()?.nombre ?? '', [Validators.required, Validators.maxLength(120)]],
    contactoTelefono: [this.sesion.usuario()?.telefono ?? '', [Validators.required, validadorCelular]],
    // Opcional y vacío por defecto: el propietario decide si comparte su correo
    contactoEmail: ['', [Validators.email, Validators.maxLength(160)]],
  });

  protected readonly categoria = toSignal(this.form.controls.categoria.valueChanges, {
    initialValue: this.form.controls.categoria.value,
  });
  private readonly tipoElegido = toSignal(this.form.controls.tipoInmueble.valueChanges, {
    initialValue: this.form.controls.tipoInmueble.value,
  });
  protected readonly esArriendo = computed(() => this.categoria() !== 'VENTA');
  protected readonly esHabitacion = computed(() => this.categoria() === 'HABITACION');
  /** Tipo que se va a guardar: la habitación se elige como categoría. */
  protected readonly tipo = computed<TipoInmueble>(() => (this.esHabitacion() ? 'HABITACION' : this.tipoElegido()));
  protected readonly esVivienda = computed(() => esViviendaCompleta(this.tipo()));
  protected readonly esLote = computed(() => this.tipo() === 'LOTE');
  protected readonly etiquetaConjunto = computed(() => etiquetaConjunto(this.tipo()));
  protected readonly ejemploDescripcion = computed(() => ejemploDescripcion(this.tipo()));
  protected readonly precioEscrito = toSignal(this.form.controls.precio.valueChanges, { initialValue: null });
  protected readonly largoDescripcion = toSignal(this.form.controls.descripcion.valueChanges, {
    initialValue: '',
  });

  /** Id de la publicación que se está editando (también se fija tras crearla). */
  protected readonly idEdicion = signal<number | null>(null);
  protected readonly cargando = signal(false);
  protected readonly enviando = signal(false);
  protected readonly intentoEnviar = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly erroresServidor = signal<Record<string, string>>({});

  protected readonly ubicacion = signal<L.LatLng | null>(null);
  protected readonly buscando = signal(false);
  protected readonly resultados = signal<ResultadoGeocodificacion[]>([]);
  protected readonly avisoUbicacion = signal<string | null>(null);

  protected readonly fotosExistentes = signal<Foto[]>([]);
  protected readonly fotosNuevas = signal<FotoNueva[]>([]);
  protected readonly avisoFotos = signal<string | null>(null);
  protected readonly totalFotos = computed(() => this.fotosExistentes().length + this.fotosNuevas().length);
  protected readonly maxFotos = MAX_FOTOS;

  protected readonly etiquetaInmueble = ETIQUETA_INMUEBLE;
  protected readonly etiquetaCategoria = ETIQUETA_CATEGORIA;
  protected readonly categorias = Object.keys(ETIQUETA_CATEGORIA) as Categoria[];
  /** La habitación se elige como categoría, no como tipo de inmueble. */
  protected readonly tiposInmueble = (Object.keys(ETIQUETA_INMUEBLE) as TipoInmueble[]).filter(
    (t) => t !== 'HABITACION',
  );
  protected readonly etiquetaQuienVive = ETIQUETA_QUIEN_VIVE;
  protected readonly opcionesQuienVive = Object.keys(ETIQUETA_QUIEN_VIVE) as QuienVive[];
  protected readonly pesos = pesos;
  protected readonly urlFoto = urlFoto;

  private mapa?: L.Map;
  private marcador?: L.Marker;

  /** true mientras Dirección o Barrio tengan el valor que puso el mapa (y no el usuario). */
  private direccionDelMapa = false;
  private barrioDelMapa = false;
  protected readonly buscandoDireccionPin = signal(false);
  private readonly consultasPin = new Subject<L.LatLng>();

  constructor() {
    // Al ubicar el pin, se consulta la dirección de ese punto (switchMap descarta consultas viejas)
    this.consultasPin
      .pipe(
        tap(() => this.buscandoDireccionPin.set(true)),
        switchMap((pos) =>
          this.api.geocodificarInversa(pos.lat, pos.lng).pipe(catchError(() => of(null))),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((sugerencia) => {
        this.buscandoDireccionPin.set(false);
        if (sugerencia) {
          this.aplicarSugerencia(sugerencia);
        }
      });

    // Si el usuario escribe, el campo deja de considerarse "del mapa" y no se vuelve a reemplazar
    this.form.controls.direccion.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => (this.direccionDelMapa = false));
    this.form.controls.barrio.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => (this.barrioDelMapa = false));

    // Cada categoría y cada tipo de inmueble piden sus propios datos
    this.form.controls.categoria.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.ajustarValidadores());
    this.form.controls.tipoInmueble.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.ajustarValidadores());

    effect(() => {
      const id = this.id();
      if (id) {
        untracked(() => this.cargarParaEditar(Number(id)));
      }
    });

    afterNextRender(() => this.iniciarMapa());

    inject(DestroyRef).onDestroy(() => {
      this.mapa?.remove();
      this.fotosNuevas().forEach((f) => URL.revokeObjectURL(f.vista));
    });
  }

  /**
   * Mismas reglas que la API (ReglasPublicacion): "servicios incluidos" solo en arriendo y no en lotes;
   * habitaciones y baños en casas y apartamentos; área y baños en locales y oficinas; área y datos
   * del terreno en lotes; los datos de habitación, solo en habitaciones.
   */
  private ajustarValidadores(): void {
    const c = this.form.controls;
    const categoria = c.categoria.value;
    const tipo: TipoInmueble = categoria === 'HABITACION' ? 'HABITACION' : c.tipoInmueble.value;
    const habitacion = tipo === 'HABITACION';
    const vivienda = esViviendaCompleta(tipo);
    const local = tipo === 'LOCAL';
    const oficina = tipo === 'OFICINA';
    const lote = tipo === 'LOTE';
    const requerir = (control: (typeof c)[keyof typeof c], requerido: boolean, otros: ValidatorFn[] = []) => {
      control.setValidators(requerido ? [Validators.required, ...otros] : otros);
      control.updateValueAndValidity({ emitEvent: false });
    };
    requerir(c.serviciosIncluidos, categoria !== 'VENTA' && !lote);
    requerir(c.habitaciones, vivienda, [Validators.min(0), Validators.max(30)]);
    requerir(c.banos, vivienda || local || oficina, [Validators.min(0), Validators.max(20)]);
    requerir(c.metrosCuadrados, local || oficina || lote, [Validators.min(1), Validators.max(100_000)]);
    requerir(c.banoPrivado, habitacion);
    requerir(c.amoblada, habitacion);
    requerir(c.internetIncluido, habitacion);
    requerir(c.alimentacionIncluida, habitacion);
    requerir(c.habitacionesDisponibles, habitacion, [Validators.min(1), Validators.max(20)]);
    requerir(c.quienVive, habitacion);
  }

  protected errorDe(campo: Campo): string | null {
    const servidor = this.erroresServidor();
    const delServidor =
      campo === 'serviciosIncluidos'
        ? servidor['serviciosIncluidosValido']
        : campo === 'categoria'
          ? (servidor['tipoOperacion'] ?? servidor['tipoInmueble'])
          : servidor[campo];
    return mensajeError(this.form.controls[campo], delServidor);
  }

  protected errorUbicacion(): string | null {
    if (this.ubicacion()) {
      return null;
    }
    const servidor = this.erroresServidor()['latitud'] ?? this.erroresServidor()['longitud'];
    if (servidor) {
      return servidor;
    }
    return this.intentoEnviar() ? 'Ubica el inmueble en el mapa.' : null;
  }

  // ---------- Ubicación ----------

  protected buscarDireccion(): void {
    const direccion = this.form.controls.direccion.value.trim();
    if (direccion.length < 3) {
      this.form.controls.direccion.markAsTouched();
      this.avisoUbicacion.set('Escribe la dirección antes de buscarla.');
      return;
    }
    this.buscando.set(true);
    this.avisoUbicacion.set(null);
    this.resultados.set([]);
    this.api.geocodificar(direccion).subscribe({
      next: (lista) => {
        this.buscando.set(false);
        if (lista.length === 0) {
          this.avisoUbicacion.set(
            'No se encontró esa dirección. Haz clic en el mapa donde está el inmueble para poner el pin.',
          );
        } else if (lista.length === 1) {
          this.elegirResultado(lista[0]);
        } else {
          this.resultados.set(lista);
        }
      },
      error: (e) => {
        this.buscando.set(false);
        this.avisoUbicacion.set(leerError(e).mensaje);
      },
    });
  }

  protected elegirResultado(r: ResultadoGeocodificacion): void {
    this.resultados.set([]);
    this.ponerPin(L.latLng(r.latitud, r.longitud), true);
    this.avisoUbicacion.set(
      'La búsqueda ubica la calle, no siempre el número exacto. Arrastra el pin hasta el lugar correcto.',
    );
  }

  private iniciarMapa(): void {
    // La rueda del ratón hace zoom con el puntero sobre el mapa, para ubicar el pin con precisión
    this.mapa = crearMapa(this.contenedorMapa().nativeElement, { scrollWheelZoom: true });
    this.mapa.on('click', (e: L.LeafletMouseEvent) => {
      if (this.ponerPin(e.latlng, false)) {
        this.consultasPin.next(e.latlng);
      }
    });
    const actual = this.ubicacion();
    if (actual) {
      this.ponerPin(actual, true);
    }
  }

  /** Devuelve false si la posición está fuera de Armenia. */
  private ponerPin(posicion: L.LatLng, centrar: boolean): boolean {
    if (!LIMITES_ARMENIA.contains(posicion)) {
      this.avisoUbicacion.set('Esa ubicación está fuera de Armenia. Solo se pueden publicar inmuebles de Armenia.');
      return false;
    }
    this.ubicacion.set(posicion);
    if (!this.mapa) {
      return true; // el mapa la pintará al crearse
    }
    if (this.marcador) {
      this.marcador.setLatLng(posicion);
    } else {
      this.marcador = L.marker(posicion, {
        icon: iconoPin('#0f766e', true),
        draggable: true,
        autoPan: true,
        title: 'Ubicación del inmueble (se puede arrastrar)',
      }).addTo(this.mapa);
      this.marcador.on('dragend', () => {
        const nueva = this.marcador!.getLatLng();
        if (LIMITES_ARMENIA.contains(nueva)) {
          this.ubicacion.set(nueva);
          this.avisoUbicacion.set(null);
          this.consultasPin.next(nueva);
        } else {
          this.marcador!.setLatLng(this.ubicacion()!);
          this.avisoUbicacion.set('El pin debe quedar dentro de Armenia.');
        }
      });
    }
    if (centrar) {
      this.mapa.setView(posicion, 17);
    }
    return true;
  }

  /**
   * Llena Dirección y Barrio con lo que OpenStreetMap conoce del punto, sin reemplazar
   * lo que el usuario haya escrito.
   */
  private aplicarSugerencia(s: DireccionSugerida): void {
    const llenados: string[] = [];
    const direccion = this.form.controls.direccion;
    if (s.direccion && (!direccion.value.trim() || this.direccionDelMapa)) {
      direccion.setValue(s.direccion, { emitEvent: false });
      direccion.markAsTouched();
      this.direccionDelMapa = true;
      llenados.push('la dirección');
    }
    const barrio = this.form.controls.barrio;
    if (s.barrio && (!barrio.value.trim() || this.barrioDelMapa)) {
      barrio.setValue(s.barrio, { emitEvent: false });
      barrio.markAsTouched();
      this.barrioDelMapa = true;
      llenados.push('el barrio');
    }
    if (llenados.length === 0) {
      return;
    }
    const completado = `Se completó ${llenados.join(' y ')} según la ubicación del pin.`;
    this.avisoUbicacion.set(
      this.direccionDelMapa && !s.incluyeNumero
        ? `${completado} Agrega el número de la casa a la dirección, por ejemplo: ${s.direccion} # 15-30.`
        : `${completado} Revisa que sea correcto.`,
    );
  }

  // ---------- Fotos ----------

  protected agregarFotos(evento: Event): void {
    const entrada = evento.target as HTMLInputElement;
    const archivos = Array.from(entrada.files ?? []);
    entrada.value = ''; // permite volver a elegir el mismo archivo
    const rechazadas: string[] = [];
    const nuevas: FotoNueva[] = [];

    for (const archivo of archivos) {
      if (this.totalFotos() + nuevas.length >= MAX_FOTOS) {
        rechazadas.push(`${archivo.name} (ya hay ${MAX_FOTOS} fotos)`);
      } else if (!TIPOS_FOTO.includes(archivo.type)) {
        rechazadas.push(`${archivo.name} (formato no permitido)`);
      } else if (archivo.size > MAX_BYTES_FOTO) {
        rechazadas.push(`${archivo.name} (pesa más de 8 MB)`);
      } else {
        nuevas.push({ archivo, vista: URL.createObjectURL(archivo) });
      }
    }
    this.fotosNuevas.update((lista) => [...lista, ...nuevas]);
    this.avisoFotos.set(rechazadas.length ? `No se agregaron: ${rechazadas.join(', ')}.` : null);
  }

  protected quitarFotoNueva(foto: FotoNueva): void {
    URL.revokeObjectURL(foto.vista);
    this.fotosNuevas.update((lista) => lista.filter((f) => f !== foto));
  }

  protected quitarFotoExistente(foto: Foto): void {
    const id = this.idEdicion();
    if (!id || !confirm('¿Eliminar esta foto? No se puede deshacer.')) {
      return;
    }
    this.api.eliminarFoto(id, foto.id).subscribe({
      next: () => this.fotosExistentes.update((lista) => lista.filter((f) => f.id !== foto.id)),
      error: (e) => this.avisoFotos.set(leerError(e).mensaje),
    });
  }

  // ---------- Contacto ----------

  protected readonly correoCuenta = this.sesion.usuario()?.email ?? null;

  protected usarCorreoCuenta(): void {
    const control = this.form.controls.contactoEmail;
    control.setValue(this.correoCuenta ?? '');
    control.markAsTouched();
  }

  // ---------- Guardar ----------

  protected guardar(): void {
    this.intentoEnviar.set(true);
    this.erroresServidor.set({});
    this.error.set(null);
    this.form.markAllAsTouched();

    const posicion = this.ubicacion();
    if (this.form.invalid || !posicion) {
      this.error.set('Revisa los campos marcados en rojo.');
      this.enfocarPrimerError();
      return;
    }

    const solicitud = this.construirSolicitud(posicion);
    const id = this.idEdicion();
    const peticion = id ? this.api.actualizarPublicacion(id, solicitud) : this.api.crearPublicacion(solicitud);

    this.enviando.set(true);
    peticion.subscribe({
      next: (p) => {
        if (!id) {
          // A partir de aquí se trata como edición, por si fallan las fotos y hay que reintentar
          this.idEdicion.set(p.id);
          this.location.replaceState(`/publicaciones/${p.id}/editar`);
        }
        this.subirFotosYTerminar(p.id);
      },
      error: (e) => {
        const err = leerError(e);
        this.error.set(err.mensaje);
        this.erroresServidor.set(err.campos);
        this.enviando.set(false);
        setTimeout(() => this.enfocarPrimerError());
      },
    });
  }

  private subirFotosYTerminar(id: number): void {
    const nuevas = this.fotosNuevas();
    if (nuevas.length === 0) {
      this.router.navigate(['/publicaciones', id]);
      return;
    }
    this.api.subirFotos(id, nuevas.map((f) => f.archivo)).subscribe({
      next: () => {
        nuevas.forEach((f) => URL.revokeObjectURL(f.vista));
        this.fotosNuevas.set([]);
        this.router.navigate(['/publicaciones', id]);
      },
      error: (e) => {
        this.enviando.set(false);
        this.error.set(
          `La publicación se guardó, pero las fotos no se pudieron subir: ${leerError(e).mensaje} ` +
            'Revisa las fotos y presiona "Guardar cambios" de nuevo.',
        );
      },
    });
  }

  private construirSolicitud(posicion: L.LatLng): PublicacionRequest {
    const v = this.form.getRawValue();
    const texto = (valor: string) => (valor.trim() ? valor.trim() : null);
    const tipo = this.tipo();
    const habitacion = tipo === 'HABITACION';
    const local = tipo === 'LOCAL';
    const oficina = tipo === 'OFICINA';
    const lote = tipo === 'LOTE';
    // Solo se envían los datos del tipo elegido (la API descarta los demás de todos modos)
    return {
      tipoOperacion: v.categoria === 'VENTA' ? 'VENTA' : 'ARRIENDO',
      tipoInmueble: tipo,
      precio: Math.round(v.precio!),
      contactoNombre: v.contactoNombre.trim(),
      contactoTelefono: normalizarCelular(v.contactoTelefono),
      contactoEmail: texto(v.contactoEmail),
      barrio: v.barrio.trim(),
      direccion: v.direccion.trim(),
      nombreConjunto: texto(v.nombreConjunto),
      piso: lote ? null : v.piso,
      habitaciones: esViviendaCompleta(tipo) ? v.habitaciones : null,
      banos: habitacion || lote ? null : v.banos,
      metrosCuadrados: v.metrosCuadrados,
      serviciosIncluidos: v.categoria !== 'VENTA' && !lote ? v.serviciosIncluidos : null,
      descripcion: texto(v.descripcion),
      banoPrivado: habitacion ? v.banoPrivado : null,
      amoblada: habitacion ? v.amoblada : null,
      internetIncluido: habitacion ? v.internetIncluido : null,
      alimentacionIncluida: habitacion ? v.alimentacionIncluida : null,
      habitacionesDisponibles: habitacion ? v.habitacionesDisponibles : null,
      quienVive: habitacion ? v.quienVive : null,
      parqueaderos: local || oficina ? v.parqueaderos : null,
      divisiones: oficina ? v.divisiones : null,
      frenteMetros: lote ? v.frenteMetros : null,
      fondoMetros: lote ? v.fondoMetros : null,
      latitud: posicion.lat,
      longitud: posicion.lng,
    };
  }

  private enfocarPrimerError(): void {
    const invalido = this.host.nativeElement.querySelector<HTMLElement>(
      'input.ng-invalid, select.ng-invalid, textarea.ng-invalid',
    );
    if (invalido) {
      invalido.focus();
    } else if (!this.ubicacion()) {
      this.contenedorMapa().nativeElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  // ---------- Edición ----------

  private cargarParaEditar(id: number): void {
    this.cargando.set(true);
    this.api.obtenerPublicacion(id).subscribe({
      next: (p) => {
        if (!this.sesion.puedeModificar(p.propietarioId)) {
          this.router.navigate(['/publicaciones', id]);
          return;
        }
        this.llenar(p);
        this.cargando.set(false);
      },
      error: (e) => {
        this.error.set(leerError(e).mensaje);
        this.cargando.set(false);
      },
    });
  }

  private llenar(p: PublicacionDetalle): void {
    this.idEdicion.set(p.id);
    this.form.patchValue({
      categoria: p.categoria,
      // Al pasar una habitación a casa o apartamento se parte de "Apartamento"
      tipoInmueble: p.tipoInmueble === 'HABITACION' ? 'APARTAMENTO' : p.tipoInmueble,
      precio: p.precio,
      barrio: p.barrio,
      direccion: p.direccion,
      nombreConjunto: p.nombreConjunto ?? '',
      piso: p.piso,
      habitaciones: p.habitaciones,
      banos: p.banos,
      metrosCuadrados: p.metrosCuadrados,
      serviciosIncluidos: p.serviciosIncluidos,
      banoPrivado: p.banoPrivado,
      amoblada: p.amoblada,
      internetIncluido: p.internetIncluido,
      alimentacionIncluida: p.alimentacionIncluida,
      habitacionesDisponibles: p.habitacionesDisponibles ?? 1,
      quienVive: p.quienVive,
      parqueaderos: p.parqueaderos,
      divisiones: p.divisiones,
      frenteMetros: p.frenteMetros,
      fondoMetros: p.fondoMetros,
      descripcion: p.descripcion ?? '',
      contactoNombre: p.contactoNombre,
      contactoTelefono: p.contactoTelefono,
      contactoEmail: p.contactoEmail ?? '',
    });
    this.fotosExistentes.set(p.fotos);
    this.ponerPin(L.latLng(p.latitud, p.longitud), true);
  }
}
