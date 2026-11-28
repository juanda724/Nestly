import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { SesionService } from '../core/sesion.service';
import { iniciales } from './formato';

/**
 * Círculo con las iniciales del usuario (o un ícono de persona sin sesión) que abre
 * un menú desplegable. Se maneja con ratón y con teclado (Enter, flechas, Escape).
 */
@Component({
  selector: 'app-menu-usuario',
  imports: [RouterLink],
  host: {
    '(document:click)': 'alHacerClicFuera($event)',
  },
  template: `
    <div class="menu" (keydown.escape)="cerrar(true)">
      <button
        #boton
        type="button"
        class="avatar"
        [class.avatar--invitado]="!sesion.usuario()"
        aria-haspopup="menu"
        aria-controls="menu-usuario"
        [attr.aria-expanded]="abierto()"
        [attr.aria-label]="sesion.usuario() ? 'Menú de ' + sesion.usuario()!.nombre : 'Menú de cuenta'"
        (click)="alternar()"
      >
        @if (sesion.usuario(); as u) {
          {{ iniciales(u.nombre) }}
        } @else {
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <circle cx="12" cy="8" r="4" fill="currentColor" />
            <path d="M4 20c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" fill="currentColor" />
          </svg>
        }
      </button>

      @if (abierto()) {
        <div id="menu-usuario" class="desplegable" role="menu" (keydown)="alPresionarTecla($event)">
          @if (sesion.usuario(); as u) {
            <div class="cabecera">
              <span class="avatar avatar--pequeno" aria-hidden="true">{{ iniciales(u.nombre) }}</span>
              <span class="cabecera__textos">
                <strong>{{ u.nombre }}</strong>
                <span>{{ u.email }}</span>
              </span>
            </div>
            <div class="separador" role="separator"></div>
            <a role="menuitem" class="opcion" routerLink="/perfil" (click)="cerrar()">
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5" /><path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6" /></svg>
              Mi perfil
            </a>
            <a role="menuitem" class="opcion" routerLink="/mis-publicaciones" (click)="cerrar()">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11.5 12 5l8 6.5V20H4z" /><path d="M10 20v-5h4v5" /></svg>
              Mis publicaciones
            </a>
            <a role="menuitem" class="opcion" routerLink="/publicar" (click)="cerrar()">
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" /><path d="M12 8v8M8 12h8" /></svg>
              Publicar inmueble
            </a>
            <div class="separador" role="separator"></div>
            <button type="button" role="menuitem" class="opcion" (click)="salir()">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 5H5v14h5" /><path d="M14 8l4 4-4 4M18 12H9" /></svg>
              Cerrar sesión
            </button>
          } @else {
            <a role="menuitem" class="opcion" routerLink="/ingresar" (click)="cerrar()">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5h5v14h-5" /><path d="M10 8l4 4-4 4M14 12H5" /></svg>
              Iniciar sesión
            </a>
            <a role="menuitem" class="opcion" routerLink="/registro" (click)="cerrar()">
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="8" r="3.5" /><path d="M3.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" /><path d="M19 8v6M16 11h6" /></svg>
              Registrarse
            </a>
          }
        </div>
      }
    </div>
  `,
  styles: `
    .menu {
      position: relative;
    }
    .avatar {
      display: inline-grid;
      place-items: center;
      width: 44px;
      height: 44px;
      border-radius: 50%;
      border: 2px solid transparent;
      background: var(--color-primario);
      color: #fff;
      font: inherit;
      font-weight: 700;
      letter-spacing: 0.02em;
      cursor: pointer;
    }
    .avatar:hover {
      border-color: var(--color-primario-suave);
      box-shadow: 0 0 0 2px var(--color-primario);
    }
    .avatar--invitado {
      background: #e5e8ec;
      color: var(--texto-suave);
    }
    .avatar--pequeno {
      width: 36px;
      height: 36px;
      flex-shrink: 0;
      font-size: 0.85rem;
      cursor: default;
    }
    .desplegable {
      position: absolute;
      top: calc(100% + 8px);
      right: 0;
      z-index: 2000;
      width: 260px;
      padding: 0.4rem;
      border: 1px solid var(--borde);
      border-radius: var(--radio);
      background: var(--superficie);
      box-shadow: 0 12px 32px rgb(16 24 40 / 16%);
    }
    .cabecera {
      display: flex;
      align-items: center;
      gap: 0.65rem;
      padding: 0.5rem 0.6rem;
    }
    .cabecera__textos {
      display: grid;
      min-width: 0;
      line-height: 1.3;
    }
    .cabecera__textos strong,
    .cabecera__textos span {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .cabecera__textos span {
      font-size: 0.85rem;
      color: var(--texto-suave);
    }
    .separador {
      height: 1px;
      margin: 0.35rem 0;
      background: var(--borde);
    }
    .opcion {
      display: flex;
      align-items: center;
      gap: 0.65rem;
      width: 100%;
      min-height: 42px;
      padding: 0 0.6rem;
      border: 0;
      border-radius: var(--radio-pequeno);
      background: none;
      color: var(--texto);
      font: inherit;
      text-align: left;
      text-decoration: none;
      cursor: pointer;
    }
    .opcion:hover,
    .opcion:focus-visible {
      background: #eef0f3;
      outline: none;
    }
    .opcion svg {
      width: 20px;
      height: 20px;
      flex-shrink: 0;
      fill: none;
      stroke: var(--texto-suave);
      stroke-width: 1.8;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
  `,
})
export class MenuUsuario {
  protected readonly sesion = inject(SesionService);
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly boton = viewChild.required<ElementRef<HTMLButtonElement>>('boton');

  protected readonly abierto = signal(false);
  protected readonly iniciales = iniciales;

  protected alternar(): void {
    if (this.abierto()) {
      this.cerrar();
      return;
    }
    this.abierto.set(true);
    // Lleva el foco a la primera opción para poder seguir con el teclado
    setTimeout(() => this.opciones()[0]?.focus());
  }

  protected cerrar(devolverFoco = false): void {
    this.abierto.set(false);
    if (devolverFoco) {
      this.boton().nativeElement.focus();
    }
  }

  protected salir(): void {
    this.cerrar();
    this.sesion.cerrarSesion();
    this.router.navigate(['/']);
  }

  protected alHacerClicFuera(evento: MouseEvent): void {
    if (this.abierto() && !this.host.nativeElement.contains(evento.target as Node)) {
      this.cerrar();
    }
  }

  /** Flechas para moverse entre opciones; Tab cierra el menú. */
  protected alPresionarTecla(evento: KeyboardEvent): void {
    const opciones = this.opciones();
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

  private opciones(): HTMLElement[] {
    return Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('[role="menuitem"]'));
  }
}
