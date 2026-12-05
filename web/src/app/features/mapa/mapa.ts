import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import * as L from 'leaflet';
import { Subject, catchError, of, switchMap, tap } from 'rxjs';

import { ApiService } from '../../core/api.service';
import { leerError } from '../../core/errores';
import { Categoria, GrupoInmueble, PublicacionResumen } from '../../core/modelos';
import {
  ETIQUETA_CATEGORIA,
  ETIQUETA_INMUEBLE,
  caracteristicas,
  precio,
  publicadoHace,
  urlFoto,
} from '../../shared/formato';
import { COLOR_CATEGORIA, crearMapa, iconoPin, simboloInmueble } from '../../shared/mapa-base';
import { FiltroTipo } from './filtro-tipo';

interface Filtros {
  categoria: Categoria | null;
  grupo: GrupoInmueble | null;
}

@Component({
  selector: 'app-mapa',
  imports: [RouterLink, FiltroTipo],
  templateUrl: './mapa.html',
  styleUrl: './mapa.scss',
})
export class Mapa {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly contenedor = viewChild.required<ElementRef<HTMLDivElement>>('mapa');

  protected readonly filtro = signal<Categoria | null>(null);
  /** Segundo filtro; no aplica a las habitaciones, que ya son un solo tipo. */
  protected readonly grupo = signal<GrupoInmueble | null>(null);
  protected readonly publicaciones = signal<PublicacionResumen[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly seleccionada = signal<number | null>(null);

  protected readonly etiquetaCategoria = ETIQUETA_CATEGORIA;
  protected readonly categorias = Object.keys(ETIQUETA_CATEGORIA) as Categoria[];
  protected readonly etiquetaInmueble = ETIQUETA_INMUEBLE;
  protected readonly precio = precio;
  protected readonly caracteristicas = caracteristicas;
  protected readonly publicadoHace = publicadoHace;
  protected readonly urlFoto = urlFoto;

  private mapa?: L.Map;
  private readonly capa = L.layerGroup();
  private readonly marcadores = new Map<number, L.Marker>();
  private readonly solicitudes = new Subject<Filtros>();

  constructor() {
    // switchMap descarta respuestas viejas si el filtro cambia rápido
    this.solicitudes
      .pipe(
        tap(() => {
          this.cargando.set(true);
          this.error.set(null);
        }),
        switchMap(({ categoria, grupo }) =>
          this.api.listarPublicaciones(categoria, grupo).pipe(
            catchError((e) => {
              this.error.set(leerError(e).mensaje);
              return of(null);
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((lista) => {
        this.cargando.set(false);
        if (lista) {
          this.publicaciones.set(lista);
          this.pintar(true);
        }
      });

    afterNextRender(() => {
      // La rueda del ratón baja por la página; solo hace zoom después de hacer clic en el mapa
      const mapa = crearMapa(this.contenedor().nativeElement, { scrollWheelZoom: false });
      mapa.on('click', () => mapa.scrollWheelZoom.enable());
      mapa.on('mouseout', () => mapa.scrollWheelZoom.disable());
      this.mapa = mapa;
      this.capa.addTo(mapa);
      this.pintar(true);
    });

    inject(DestroyRef).onDestroy(() => this.mapa?.remove());
    this.cargar();
  }

  protected cambiarFiltro(categoria: Categoria | null): void {
    if (this.filtro() !== categoria) {
      this.filtro.set(categoria);
      if (categoria === 'HABITACION') {
        this.grupo.set(null); // el desplegable de tipos se oculta con las habitaciones
      }
      this.cargar();
    }
  }

  protected cambiarGrupo(grupo: GrupoInmueble | null): void {
    if (this.grupo() !== grupo) {
      this.grupo.set(grupo);
      this.cargar();
    }
  }

  protected cargar(): void {
    this.solicitudes.next({ categoria: this.filtro(), grupo: this.grupo() });
  }

  /** Centra el mapa en la publicación y abre su ventana. */
  protected enfocar(p: PublicacionResumen): void {
    this.seleccionada.set(p.id);
    if (!this.mapa) {
      return;
    }
    // La lista está debajo del mapa: se sube hasta él para que se vea el inmueble elegido
    this.contenedor().nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
    this.mapa.closePopup();
    // La ventana se abre al terminar el movimiento para que Leaflet la acomode dentro del mapa
    this.mapa.once('moveend', () => this.marcadores.get(p.id)?.openPopup());
    this.mapa.flyTo([p.latitud, p.longitud], Math.max(this.mapa.getZoom(), 16), { duration: 0.6 });
  }

  private pintar(ajustarVista: boolean): void {
    if (!this.mapa) {
      return;
    }
    this.capa.clearLayers();
    this.marcadores.clear();

    for (const p of this.publicaciones()) {
      const marcador = L.marker([p.latitud, p.longitud], {
        icon: iconoPin(COLOR_CATEGORIA[p.categoria], false, simboloInmueble(p.tipoInmueble)),
        title: titulo(p),
        keyboard: true,
      })
        .bindPopup(() => this.contenidoPopup(p))
        .on('click', () => this.seleccionada.set(p.id));
      this.marcadores.set(p.id, marcador);
      this.capa.addLayer(marcador);
    }

    if (ajustarVista && this.marcadores.size > 0) {
      const limites = L.latLngBounds(this.publicaciones().map((p) => [p.latitud, p.longitud]));
      this.mapa.fitBounds(limites, { padding: [40, 40], maxZoom: 16 });
    }
  }

  /** Se arma con nodos del DOM (no con HTML en texto) para que los datos del usuario no se interpreten como código. */
  private contenidoPopup(p: PublicacionResumen): HTMLElement {
    const caja = document.createElement('div');
    caja.className = 'popup';

    if (p.fotoPortada) {
      const img = document.createElement('img');
      img.src = urlFoto(p.fotoPortada);
      img.alt = '';
      caja.append(img);
    }

    const fecha = document.createElement('span');
    fecha.className = 'tarjeta__fecha';
    fecha.textContent = publicadoHace(p.creadoEn);

    const etiqueta = document.createElement('span');
    etiqueta.className = `etiqueta etiqueta--${p.categoria.toLowerCase()}`;
    etiqueta.textContent = ETIQUETA_CATEGORIA[p.categoria];

    const valor = document.createElement('strong');
    valor.className = 'popup__precio';
    valor.textContent = precio(p.precio, p.tipoOperacion);

    const tipo = document.createElement('span');
    tipo.textContent = `${ETIQUETA_INMUEBLE[p.tipoInmueble]} en ${p.barrio}`;

    const detalle = document.createElement('span');
    detalle.className = 'texto-suave';
    detalle.textContent = caracteristicas(p);

    const enlace = document.createElement('a');
    enlace.href = `/publicaciones/${p.id}`;
    enlace.className = 'boton boton--primario boton--pequeno';
    enlace.textContent = 'Ver detalle';
    enlace.addEventListener('click', (evento) => {
      evento.preventDefault();
      this.router.navigate(['/publicaciones', p.id]);
    });

    caja.append(fecha, etiqueta, valor, tipo, detalle, enlace);
    return caja;
  }
}

/** Texto del pin para lectores de pantalla: "Apartamento en arriendo, Centro" o "Lote en venta, Centro". */
function titulo(p: PublicacionResumen): string {
  const operacion = p.tipoOperacion === 'ARRIENDO' ? 'en arriendo' : 'en venta';
  return `${ETIQUETA_INMUEBLE[p.tipoInmueble]} ${operacion}, ${p.barrio}`;
}
