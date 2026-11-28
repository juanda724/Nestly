import { Component, inject, signal } from '@angular/core';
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
} from '../../shared/formato';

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

      @if (cargando()) {
        <p class="estado">Cargando publicaciones...</p>
      } @else {
        <div class="lista">
          @for (p of publicaciones(); track p.id) {
            <article class="tarjeta">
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
                <div class="tarjeta__acciones">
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
