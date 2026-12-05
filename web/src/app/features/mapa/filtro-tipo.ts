import { Component, ElementRef, inject, model, signal, viewChild } from '@angular/core';

import { GrupoInmueble } from '../../core/modelos';
import { ETIQUETA_GRUPO } from '../../shared/formato';
import { IconoTipo } from '../../shared/icono-tipo';
import { SIMBOLO_GRUPO } from '../../shared/mapa-base';

/**
 * Desplegable del mapa para filtrar por tipo de inmueble (vivienda, local, oficina o lote).
 * Se maneja con ratón y con teclado (Enter, flechas, Escape), igual que el menú de usuario.
 */
@Component({
  selector: 'app-filtro-tipo',
  imports: [IconoTipo],
  host: {
    '(document:click)': 'alHacerClicFuera($event)',
  },
  template: `
    <div class="filtro-tipo" (keydown.escape)="cerrar(true)">
      <button
        #boton
        type="button"
        class="chip chip--pequeno"
        [class.chip--activo]="valor() !== null"
        aria-haspopup="menu"
        aria-controls="menu-tipo-inmueble"
        [attr.aria-expanded]="abierto()"
        [attr.aria-label]="'Tipo de inmueble: ' + texto(valor())"
        (click)="alternar()"
        (keydown.arrowdown)="abrirConTeclado($event)"
        (keydown.arrowup)="abrirConTeclado($event)"
      >
        @if (valor(); as v) {
          <app-icono-tipo [simbolo]="simbolo[v]" />
        }
        {{ texto(valor()) }}
        <svg class="flecha" [class.flecha--arriba]="abierto()" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      @if (abierto()) {
        <div
          id="menu-tipo-inmueble"
          class="desplegable"
          role="menu"
          aria-label="Tipo de inmueble"
          (keydown)="alPresionarTecla($event)"
        >
          @for (opcion of opciones; track opcion) {
            <button
              type="button"
              role="menuitemradio"
              class="elemento"
              [class.elemento--elegido]="valor() === opcion"
              [attr.aria-checked]="valor() === opcion"
              (click)="elegir(opcion)"
            >
              <span class="elemento__icono">
                @if (opcion) {
                  <app-icono-tipo [simbolo]="simbolo[opcion]" />
                }
              </span>
              <span class="elemento__texto">{{ texto(opcion) }}</span>
              @if (valor() === opcion) {
                <svg class="elemento__marca" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                  <path d="m5 12.5 4.5 4.5L19 7.5" />
                </svg>
              }
            </button>
          }
        </div>
      }
    </div>
  `,
  styles: `
    .filtro-tipo {
      position: relative;
    }
    .flecha {
      flex-shrink: 0;
      fill: none;
      stroke: currentColor;
      stroke-width: 2.2;
      stroke-linecap: round;
      stroke-linejoin: round;
      transition: transform 0.15s;
    }
    .flecha--arriba {
      transform: rotate(180deg);
    }
    .desplegable {
      position: absolute;
      top: calc(100% + 6px);
      right: 0;
      z-index: 2000;
      width: 220px;
      padding: 0.4rem;
      border: 1px solid var(--borde);
      border-radius: var(--radio);
      background: var(--superficie);
      box-shadow: 0 12px 32px rgb(16 24 40 / 16%);
    }
    .elemento {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      width: 100%;
      min-height: 42px;
      padding: 0 0.6rem;
      border: 0;
      border-radius: var(--radio-pequeno);
      background: none;
      color: var(--texto);
      font: inherit;
      text-align: left;
      cursor: pointer;
    }
    .elemento:hover,
    .elemento:focus-visible {
      background: #eef0f3;
      outline: none;
    }
    .elemento--elegido {
      color: var(--color-primario-oscuro);
      font-weight: 700;
    }
    .elemento__icono {
      display: inline-flex;
      justify-content: center;
      width: 18px;
      flex-shrink: 0;
    }
    .elemento__texto {
      flex: 1;
    }
    .elemento__marca {
      flex-shrink: 0;
      fill: none;
      stroke: currentColor;
      stroke-width: 2.4;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    /* En el celular los filtros se alinean a la izquierda: el menú se abre hacia la derecha */
    @media (max-width: 600px) {
      .desplegable {
        right: auto;
        left: 0;
      }
    }
  `,
})
export class FiltroTipo {
  /** null es "Todos los tipos". */
  readonly valor = model<GrupoInmueble | null>(null);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly boton = viewChild.required<ElementRef<HTMLButtonElement>>('boton');

  protected readonly abierto = signal(false);
  protected readonly simbolo = SIMBOLO_GRUPO;
  protected readonly opciones: (GrupoInmueble | null)[] = [null, ...(Object.keys(ETIQUETA_GRUPO) as GrupoInmueble[])];

  protected texto(opcion: GrupoInmueble | null): string {
    return opcion ? ETIQUETA_GRUPO[opcion] : 'Todos los tipos';
  }

  protected alternar(): void {
    if (this.abierto()) {
      this.cerrar();
    } else {
      this.abrir();
    }
  }

  protected abrirConTeclado(evento: Event): void {
    evento.preventDefault();
    if (!this.abierto()) {
      this.abrir();
    }
  }

  protected elegir(opcion: GrupoInmueble | null): void {
    this.valor.set(opcion);
    this.cerrar(true);
  }

  protected cerrar(devolverFoco = false): void {
    this.abierto.set(false);
    if (devolverFoco) {
      this.boton().nativeElement.focus();
    }
  }

  protected alHacerClicFuera(evento: MouseEvent): void {
    if (this.abierto() && !this.host.nativeElement.contains(evento.target as Node)) {
      this.cerrar();
    }
  }

  /** Flechas para moverse entre opciones; Tab cierra el menú. */
  protected alPresionarTecla(evento: KeyboardEvent): void {
    const opciones = this.botonesOpcion();
    const actual = opciones.indexOf(document.activeElement as HTMLElement);
    let siguiente: number | null = null;
    switch (evento.key) {
      case 'ArrowDown':
        siguiente = (actual + 1) % opciones.length;
        break;
      case 'ArrowUp':
        siguiente = (actual - 1 + opciones.length) % opciones.length;
        break;
      case 'Home':
        siguiente = 0;
        break;
      case 'End':
        siguiente = opciones.length - 1;
        break;
      case 'Tab':
        this.cerrar();
        return;
    }
    if (siguiente !== null) {
      evento.preventDefault();
      opciones[siguiente]?.focus();
    }
  }

  private abrir(): void {
    this.abierto.set(true);
    // Lleva el foco a la opción elegida para poder seguir con el teclado
    setTimeout(() => {
      const opciones = this.botonesOpcion();
      opciones[Math.max(0, this.opciones.indexOf(this.valor()))]?.focus();
    });
  }

  private botonesOpcion(): HTMLElement[] {
    return Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('[role="menuitemradio"]'));
  }
}
