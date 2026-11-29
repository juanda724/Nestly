import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ApiService } from '../../core/api.service';
import { leerError } from '../../core/errores';
import { PublicacionResumen } from '../../core/modelos';
import {
  ETIQUETA_INMUEBLE,
  ETIQUETA_OPERACION,
  caracteristicas,
  precio,
  urlFoto,
  vigencia,
} from '../../shared/formato';

function prioridad(p: PublicacionResumen): number {
  return p.vencida ? 0 : p.porVencer ? 1 : 2;
}

@Component({
  selector: 'app-mis-publicaciones',
  imports: [RouterLink],
  template: `
    <div class="contenedor contenedor--medio">
      <div class="encabezado">
        <h1>Mis publicaciones</h1>
        <a routerLink="/publicar" class="boton boton--primario">Publicar inmueble</a>
      </div>

      @if (error(); as mensaje) {
        <div class="alerta alerta--error" role="alert">{{ mensaje }}</div>
      }

      @if (requierenAtencion(); as n) {
        <div class="alerta alerta--aviso" role="status">
          {{ n === 1 ? 'Una publicación venció o está por vencer.' : n + ' publicaciones vencieron o están por vencer.' }}
          Las publicaciones duran 60 días; renuévalas si el inmueble sigue disponible.
        </div>
      }

      @if (cargando()) {
        <p class="estado">Cargando publicaciones...</p>
      } @else {
        <div class="lista">
          @for (p of ordenadas(); track p.id) {
            <article class="tarjeta" [class.tarjeta--vencida]="p.vencida">
              <a class="tarjeta__foto" [routerLink]="['/publicaciones', p.id]">
                @if (p.fotoPortada) {
                  <img [src]="urlFoto(p.fotoPortada)" alt="" loading="lazy" />
                } @else {
                  <span class="sin-foto">Sin foto</span>
                }
                <span class="oculto-visual">Ver publicación</span>
              </a>
              <div class="tarjeta__cuerpo">
                <span>
                  <span
                    class="etiqueta"
                    [class.etiqueta--arriendo]="p.tipoOperacion === 'ARRIENDO'"
                    [class.etiqueta--venta]="p.tipoOperacion === 'VENTA'"
                    >{{ etiquetaOperacion[p.tipoOperacion] }}</span
                  >
                </span>
                <strong class="tarjeta__precio">{{ precio(p.precio, p.tipoOperacion) }}</strong>
                <span>{{ etiquetaInmueble[p.tipoInmueble] }} en {{ p.barrio }}</span>
                <span class="texto-suave">{{ caracteristicas(p) }}</span>
                @let v = vigencia(p);
                <span class="vigencia vigencia--{{ v.estado }}">{{ v.texto }}</span>
                <div class="tarjeta__acciones">
                  @if (p.vencida || p.porVencer) {
                    <button
                      type="button"
                      class="boton boton--primario boton--pequeno"
                      [disabled]="renovando() === p.id"
                      (click)="renovar(p)"
                    >
                      {{ renovando() === p.id ? 'Renovando...' : 'Renovar 60 días' }}
                    </button>
                  }
                  <a [routerLink]="['/publicaciones', p.id]" class="boton boton--secundario boton--pequeno">Ver</a>
                  <a [routerLink]="['/publicaciones', p.id, 'editar']" class="boton boton--secundario boton--pequeno"
                    >Editar</a
                  >
                  <button
                    type="button"
                    class="boton boton--peligro boton--pequeno"
                    [disabled]="retirando() === p.id"
                    (click)="retirar(p)"
                  >
                    Ya se {{ p.tipoOperacion === 'ARRIENDO' ? 'arrendó' : 'vendió' }}: retirar
                  </button>
                </div>
              </div>
            </article>
          } @empty {
            <div class="vacio panel">
              <p>Todavía no has publicado ningún inmueble.</p>
              <a routerLink="/publicar" class="boton boton--primario">Publicar el primero</a>
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: `
    .encabezado {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      margin-bottom: 1.25rem;
    }
    .encabezado h1 {
      margin: 0;
    }
    .lista {
      display: grid;
      gap: 0.75rem;
    }
    .tarjeta {
      grid-template-columns: 160px 1fr;
    }
    .tarjeta__foto {
      width: 160px;
      height: 120px;
      display: block;
    }
    .tarjeta--vencida {
      border-color: #fecaca;
      background: #fffafa;
    }
    .tarjeta--vencida .tarjeta__foto img {
      filter: grayscale(0.7);
      opacity: 0.75;
    }
    @media (max-width: 520px) {
      .tarjeta {
        grid-template-columns: 1fr;
      }
      .tarjeta__foto {
        width: 100%;
        height: 180px;
      }
    }
  `,
})
export class MisPublicaciones {
  private readonly api = inject(ApiService);

  protected readonly publicaciones = signal<PublicacionResumen[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly retirando = signal<number | null>(null);
  protected readonly renovando = signal<number | null>(null);
  /** Primero las vencidas, luego las que están por vencer y después el resto (sort es estable). */
  protected readonly ordenadas = computed(() =>
    [...this.publicaciones()].sort((a, b) => prioridad(a) - prioridad(b)),
  );
  protected readonly requierenAtencion = computed(
    () => this.publicaciones().filter((p) => p.vencida || p.porVencer).length,
  );

  protected readonly vigencia = vigencia;
  protected readonly etiquetaOperacion = ETIQUETA_OPERACION;
  protected readonly etiquetaInmueble = ETIQUETA_INMUEBLE;
  protected readonly precio = precio;
  protected readonly caracteristicas = caracteristicas;
  protected readonly urlFoto = urlFoto;

  constructor() {
    this.api.misPublicaciones().subscribe({
      next: (lista) => {
        this.publicaciones.set(lista);
        this.cargando.set(false);
      },
      error: (e) => {
        this.error.set(leerError(e).mensaje);
        this.cargando.set(false);
      },
    });
  }

  protected renovar(p: PublicacionResumen): void {
    this.renovando.set(p.id);
    this.error.set(null);
    this.api.renovarPublicacion(p.id).subscribe({
      next: (d) => {
        this.publicaciones.update((lista) =>
          lista.map((x) =>
            x.id === p.id ? { ...x, venceEn: d.venceEn, vencida: d.vencida, porVencer: d.porVencer } : x,
          ),
        );
        this.renovando.set(null);
      },
      error: (e) => {
        this.error.set(leerError(e).mensaje);
        this.renovando.set(null);
      },
    });
  }

  protected retirar(p: PublicacionResumen): void {
    const verbo = p.tipoOperacion === 'ARRIENDO' ? 'arrendó' : 'vendió';
    const pregunta =
      `¿Ya se ${verbo} el ${ETIQUETA_INMUEBLE[p.tipoInmueble].toLowerCase()} de ${p.barrio}? ` +
      'La publicación se eliminará del mapa y no se podrá recuperar.';
    if (!confirm(pregunta)) {
      return;
    }
    this.retirando.set(p.id);
    this.error.set(null);
    this.api.eliminarPublicacion(p.id).subscribe({
      next: () => {
        this.publicaciones.update((lista) => lista.filter((x) => x.id !== p.id));
        this.retirando.set(null);
      },
      error: (e) => {
        this.error.set(leerError(e).mensaje);
        this.retirando.set(null);
      },
    });
  }
}
