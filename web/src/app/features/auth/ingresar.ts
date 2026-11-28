import { Component, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { leerError } from '../../core/errores';
import { SesionService } from '../../core/sesion.service';
import { BotonGoogle } from '../../shared/boton-google';
import { mensajeError } from '../../shared/validacion';

@Component({
  selector: 'app-ingresar',
  imports: [ReactiveFormsModule, RouterLink, BotonGoogle],
  template: `
    <div class="contenedor contenedor--estrecho">
      <div class="panel">
        <h1>Ingresar</h1>
        <p class="texto-suave">Inicia sesión para publicar y administrar tus inmuebles.</p>

        @if (expirada()) {
          <div class="alerta alerta--aviso">Tu sesión venció. Ingresa de nuevo para continuar.</div>
        }
        @if (error(); as mensaje) {
          <div class="alerta alerta--error" role="alert">{{ mensaje }}</div>
        }

        <form class="formulario" [formGroup]="form" (ngSubmit)="enviar()" novalidate>
          <div class="campo" [class.campo--invalido]="errorDe('email')">
            <label for="email">Correo electrónico</label>
            <input id="email" type="email" formControlName="email" autocomplete="email" />
            @if (errorDe('email'); as m) {
              <p class="campo__error">{{ m }}</p>
            }
          </div>

          <div class="campo" [class.campo--invalido]="errorDe('password')">
            <label for="password">Contraseña</label>
            <div class="campo__con-boton">
              <input
                id="password"
                [type]="verClave() ? 'text' : 'password'"
                formControlName="password"
                autocomplete="current-password"
              />
              <button type="button" class="boton boton--secundario" (click)="verClave.set(!verClave())">
                {{ verClave() ? 'Ocultar' : 'Mostrar' }}
              </button>
            </div>
            @if (errorDe('password'); as m) {
              <p class="campo__error">{{ m }}</p>
            }
          </div>

          <button type="submit" class="boton boton--primario boton--bloque" [disabled]="enviando()">
            {{ enviando() ? 'Ingresando...' : 'Ingresar' }}
          </button>
        </form>

        <app-boton-google (credencial)="conGoogle($event)" />

        <p class="pie-formulario">
          ¿No tienes cuenta?
          <a routerLink="/registro" [queryParams]="volver() ? { volver: volver() } : {}">Crea una gratis</a>
        </p>
      </div>
    </div>
  `,
  styles: `
    .pie-formulario {
      margin: 1.25rem 0 0;
      text-align: center;
    }
  `,
})
export class Ingresar {
  /** Página a la que se regresa después de ingresar (?volver=...). */
  readonly volver = input<string>();
  /** ?expirada=1 cuando la sesión venció. */
  readonly expirada = input<string>();

  private readonly sesion = inject(SesionService);
  private readonly router = inject(Router);

  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });
  protected readonly enviando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly verClave = signal(false);

  protected errorDe(campo: 'email' | 'password'): string | null {
    return mensajeError(this.form.controls[campo]);
  }

  protected conGoogle(idToken: string): void {
    ingresarConGoogle(this.sesion, this.router, idToken, this.volver(), {
      enviando: (v) => this.enviando.set(v),
      error: (m) => this.error.set(m),
    });
  }

  protected enviar(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      return;
    }
    const { email, password } = this.form.getRawValue();
    this.enviando.set(true);
    this.error.set(null);
    this.sesion.ingresar(email, password).subscribe({
      next: () => this.router.navigateByUrl(destinoSeguro(this.volver())),
      error: (e) => {
        this.error.set(leerError(e).mensaje);
        this.enviando.set(false);
      },
    });
  }
}

/** Maneja la respuesta de Google en las pantallas de ingreso y registro. */
export function ingresarConGoogle(
  sesion: SesionService,
  router: Router,
  idToken: string,
  volver: string | undefined,
  estado: { enviando: (v: boolean) => void; error: (m: string | null) => void },
): void {
  estado.enviando(true);
  estado.error(null);
  sesion.ingresarConGoogle(idToken).subscribe({
    next: () => router.navigateByUrl(destinoSeguro(volver)),
    error: (e) => {
      estado.error(leerError(e).mensaje);
      estado.enviando(false);
    },
  });
}

/** Solo se permite regresar a rutas internas de la aplicación. */
export function destinoSeguro(volver: string | undefined): string {
  return volver && volver.startsWith('/') && !volver.startsWith('//') ? volver : '/';
}
