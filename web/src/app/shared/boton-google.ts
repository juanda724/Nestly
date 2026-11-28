import { Component, ElementRef, afterNextRender, output, signal, viewChild } from '@angular/core';

import { GOOGLE_CLIENT_ID } from '../core/config';

/** Parte de la librería Google Identity Services que se usa aquí. */
interface GoogleIdentity {
  accounts: {
    id: {
      initialize(config: {
        client_id: string;
        callback(respuesta: { credential: string }): void;
        ux_mode?: 'popup' | 'redirect';
        cancel_on_tap_outside?: boolean;
      }): void;
      renderButton(
        contenedor: HTMLElement,
        opciones: { theme?: string; size?: string; text?: string; shape?: string; locale?: string; width?: number },
      ): void;
    };
  };
}

declare global {
  interface Window {
    google?: GoogleIdentity;
  }
}

const URL_SCRIPT = 'https://accounts.google.com/gsi/client';
let cargaScript: Promise<void> | null = null;

/** Carga una sola vez el script de Google, aunque haya varios botones. */
function cargarScript(): Promise<void> {
  cargaScript ??= new Promise<void>((resolver, rechazar) => {
    const script = document.createElement('script');
    script.src = URL_SCRIPT;
    script.async = true;
    script.onload = () => resolver();
    script.onerror = () => {
      cargaScript = null;
      rechazar(new Error('No se pudo cargar Google'));
    };
    document.head.appendChild(script);
  });
  return cargaScript;
}

/**
 * Botón oficial "Continuar con Google". Emite el ID token que la API verifica.
 * No se muestra si no hay un Client ID configurado.
 */
@Component({
  selector: 'app-boton-google',
  template: `
    @if (disponible) {
      <div class="separador" role="presentation"><span>o</span></div>
      <div #contenedor class="contenedor-google"></div>
      @if (error()) {
        <p class="campo__error">No se pudo cargar el inicio de sesión con Google. Revisa tu conexión.</p>
      }
    }
  `,
  styles: `
    .separador {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      margin: 1.25rem 0;
      color: var(--texto-suave);
    }
    .separador::before,
    .separador::after {
      content: '';
      flex: 1;
      border-top: 1px solid var(--borde);
    }
    .contenedor-google {
      display: flex;
      justify-content: center;
      min-height: 44px;
    }
  `,
})
export class BotonGoogle {
  /** ID token ("credential") de Google. */
  readonly credencial = output<string>();

  protected readonly disponible = GOOGLE_CLIENT_ID !== '';
  protected readonly error = signal(false);
  private readonly contenedor = viewChild<ElementRef<HTMLDivElement>>('contenedor');

  constructor() {
    if (!this.disponible) {
      return;
    }
    afterNextRender(async () => {
      try {
        await cargarScript();
      } catch {
        this.error.set(true);
        return;
      }
      const elemento = this.contenedor()?.nativeElement;
      const google = window.google;
      if (!elemento || !google) {
        return;
      }
      google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (respuesta) => this.credencial.emit(respuesta.credential),
        ux_mode: 'popup',
      });
      google.accounts.id.renderButton(elemento, {
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'rectangular',
        locale: 'es',
        width: Math.min(Math.max(elemento.clientWidth, 200), 400),
      });
    });
  }
}
