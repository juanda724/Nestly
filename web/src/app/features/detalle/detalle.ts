import {
  Component,
  DestroyRef,
  ElementRef,
  afterRenderEffect,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import * as L from 'leaflet';

import { ApiService } from '../../core/api.service';
import { leerError } from '../../core/errores';
import { PublicacionDetalle } from '../../core/modelos';
import { SesionService } from '../../core/sesion.service';
import {
  ETIQUETA_CATEGORIA,
  ETIQUETA_INMUEBLE,
  ETIQUETA_QUIEN_VIVE,
  enlaceCorreo,
  enlaceWhatsapp,
  esViviendaCompleta,
  etiquetaConjunto,
  fechaPublicacion,
  metros,
  precio,
  urlFoto,
  vigencia,
} from '../../shared/formato';
import { COLOR_CATEGORIA, crearMapa, iconoPin, simboloInmueble } from '../../shared/mapa-base';

@Component({
  selector: 'app-detalle',
  imports: [RouterLink],
  templateUrl: './detalle.html',
  styleUrl: './detalle.scss',
})
export class Detalle {
  /** Parámetro :id de la ruta. */
  readonly id = input.required<string>();

  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly sesion = inject(SesionService);
  private readonly contenedorMapa = viewChild<ElementRef<HTMLDivElement>>('mapa');

  protected readonly publicacion = signal<PublicacionDetalle | null>(null);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly fotoActual = signal(0);
  protected readonly retirando = signal(false);
  protected readonly renovando = signal(false);
  protected readonly vigencia = vigencia;
  protected readonly fechaPublicacion = fechaPublicacion;

  protected readonly puedeModificar = computed(() => {
    const p = this.publicacion();
    return p !== null && this.sesion.puedeModificar(p.propietarioId);
  });
  protected readonly esPropia = computed(() => this.publicacion()?.propietarioId === this.sesion.usuario()?.id);

  protected readonly etiquetaCategoria = ETIQUETA_CATEGORIA;
  protected readonly etiquetaInmueble = ETIQUETA_INMUEBLE;
  protected readonly etiquetaQuienVive = ETIQUETA_QUIEN_VIVE;
  protected readonly esViviendaCompleta = esViviendaCompleta;
  protected readonly etiquetaConjunto = etiquetaConjunto;
  protected readonly metros = metros;
  protected readonly precio = precio;
  protected readonly urlFoto = urlFoto;
  protected readonly enlaceWhatsapp = enlaceWhatsapp;
  protected readonly enlaceCorreo = enlaceCorreo;

  private mapa?: L.Map;

  constructor() {
    effect(() => {
      const id = Number(this.id());
      untracked(() => this.cargar(id));
    });

    // El mapa se crea cuando ya existe su contenedor en pantalla
    afterRenderEffect(() => {
      const contenedor = this.contenedorMapa();
      const p = this.publicacion();
      if (contenedor && p && !this.mapa) {
        this.mapa = crearMapa(contenedor.nativeElement, {
          center: [p.latitud, p.longitud],
          zoom: 16,
          scrollWheelZoom: false,
        });
        L.marker([p.latitud, p.longitud], {
          icon: iconoPin(COLOR_CATEGORIA[p.categoria], true, simboloInmueble(p.tipoInmueble)),
        }).addTo(this.mapa);
      }
    });

    inject(DestroyRef).onDestroy(() => this.mapa?.remove());
  }

  protected cambiarFoto(paso: number): void {
    const total = this.publicacion()?.fotos.length ?? 0;
    if (total > 0) {
      this.fotoActual.update((i) => (i + paso + total) % total);
    }
  }

  protected renovar(): void {
    const p = this.publicacion();
    if (!p) {
      return;
    }
    this.renovando.set(true);
    this.error.set(null);
    this.api.renovarPublicacion(p.id).subscribe({
      next: (actualizada) => {
        this.publicacion.set(actualizada);
        this.renovando.set(false);
      },
      error: (e) => {
        this.error.set(leerError(e).mensaje);
        this.renovando.set(false);
      },
    });
  }

  protected retirar(): void {
    const p = this.publicacion();
    if (!p) {
      return;
    }
    const pregunta = this.esPropia()
      ? `¿Ya se ${p.tipoOperacion === 'ARRIENDO' ? 'arrendó' : 'vendió'} este inmueble? ` +
        'La publicación se eliminará del mapa y no se podrá recuperar.'
      : 'Se eliminará esta publicación de otro usuario. Esta acción no se puede deshacer. ¿Continuar?';
    if (!confirm(pregunta)) {
      return;
    }
    this.retirando.set(true);
    this.api.eliminarPublicacion(p.id).subscribe({
      next: () => this.router.navigate([this.esPropia() ? '/mis-publicaciones' : '/']),
      error: (e) => {
        this.retirando.set(false);
        this.error.set(leerError(e).mensaje);
      },
    });
  }

  private cargar(id: number): void {
    this.cargando.set(true);
    this.error.set(null);
    this.api.obtenerPublicacion(id).subscribe({
      next: (p) => {
        this.publicacion.set(p);
        this.fotoActual.set(0);
        this.cargando.set(false);
      },
      error: (e) => {
        this.error.set(leerError(e).mensaje);
        this.cargando.set(false);
      },
    });
  }
}
