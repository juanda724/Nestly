import { Component, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { leerError } from '../../core/errores';
import { SesionService } from '../../core/sesion.service';
import { normalizarCelular } from '../../shared/formato';
import { mensajeError, validadorCelular } from '../../shared/validacion';
import { BotonGoogle } from '../../shared/boton-google';
import { destinoSeguro, ingresarConGoogle } from './ingresar';

type Campo = 'nombre' | 'email' | 'telefono' | 'password';

@Component({
  selector: 'app-registro',
  imports: [ReactiveFormsModule, RouterLink, BotonGoogle],
  template: `
    <div class="contenedor contenedor--estrecho">
      <div class="panel">
        <h1>Crear cuenta</h1>
        <p class="texto-suave">Con una cuenta puedes publicar tus inmuebles. Para buscar no la necesitas.</p>

        @if (error(); as mensaje) {
          <div class="alerta alerta--error" role="alert">{{ mensaje }}</div>
        }

        <form class="formulario" [formGroup]="form" (ngSubmit)="enviar()" novalidate>
          <div class="campo" [class.campo--invalido]="errorDe('nombre')">
            <label for="nombre">Nombre completo</label>
            <input id="nombre" formControlName="nombre" autocomplete="name" />
            @if (errorDe('nombre'); as m) {
              <p class="campo__error">{{ m }}</p>
            }
          </div>

          <div class="campo" [class.campo--invalido]="errorDe('email')">
            <label for="email">Correo electrónico</label>
            <input id="email" type="email" formControlName="email" autocomplete="email" />
            @if (errorDe('email'); as m) {
              <p class="campo__error">{{ m }}</p>
            }
          </div>

          <div class="campo" [class.campo--invalido]="errorDe('telefono')">
            <label for="telefono">Celular con WhatsApp <span class="campo__opcional">(opcional)</span></label>
            <input id="telefono" type="tel" inputmode="numeric" formControlName="telefono" autocomplete="tel" />
            <p class="campo__ayuda">Se usará para llenar automáticamente el contacto de tus publicaciones.</p>
            @if (errorDe('telefono'); as m) {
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
                autocomplete="new-password"
              />
              <button type="button" class="boton boton--secundario" (click)="verClave.set(!verClave())">
                {{ verClave() ? 'Ocultar' : 'Mostrar' }}
              </button>
            </div>
            <p class="campo__ayuda">Mínimo 8 caracteres.</p>
            @if (errorDe('password'); as m) {
              <p class="campo__error">{{ m }}</p>
            }
          </div>

          <button type="submit" class="boton boton--primario boton--bloque" [disabled]="enviando()">
            {{ enviando() ? 'Creando cuenta...' : 'Crear cuenta' }}
          </button>
        </form>

        <app-boton-google (credencial)="conGoogle($event)" />

        <p class="pie-formulario">
          ¿Ya tienes cuenta?
          <a routerLink="/ingresar" [queryParams]="volver() ? { volver: volver() } : {}">Ingresa</a>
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
export class Registro {
  readonly volver = input<string>();

  private readonly sesion = inject(SesionService);
  private readonly router = inject(Router);

  protected readonly form = inject(NonNullableFormBuilder).group({
    nombre: ['', [Validators.required, Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(160)]],
    telefono: ['', validadorCelular],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
  });
  protected readonly enviando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly erroresServidor = signal<Record<string, string>>({});
  protected readonly verClave = signal(false);

  protected errorDe(campo: Campo): string | null {
    return mensajeError(this.form.controls[campo], this.erroresServidor()[campo]);
  }

  protected conGoogle(idToken: string): void {
    ingresarConGoogle(this.sesion, this.router, idToken, this.volver(), {
      enviando: (v) => this.enviando.set(v),
      error: (m) => this.error.set(m),
    });
  }

  protected enviar(): void {
    this.erroresServidor.set({});
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      return;
    }
    const datos = this.form.getRawValue();
    const telefono = normalizarCelular(datos.telefono);
    this.enviando.set(true);
    this.error.set(null);
    this.sesion
      .registrar({
        nombre: datos.nombre.trim(),
        email: datos.email.trim(),
        password: datos.password,
        telefono: telefono || null,
      })
      .subscribe({
        next: () => this.router.navigateByUrl(destinoSeguro(this.volver())),
        error: (e) => {
          const err = leerError(e);
          this.error.set(err.mensaje);
          this.erroresServidor.set(err.campos);
          this.enviando.set(false);
        },
      });
  }
}
