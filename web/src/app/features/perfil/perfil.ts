import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { ApiService } from '../../core/api.service';
import { leerError } from '../../core/errores';
import { SesionService } from '../../core/sesion.service';
import { normalizarCelular } from '../../shared/formato';
import { mensajeError, validadorCelular } from '../../shared/validacion';

@Component({
  selector: 'app-perfil',
  imports: [ReactiveFormsModule],
  template: `
    <div class="contenedor contenedor--estrecho">
      <div class="panel">
        <h1>Mi perfil</h1>
        <p class="texto-suave">{{ sesion.usuario()?.email }}</p>

        @if (guardado()) {
          <div class="alerta alerta--exito" role="status">Los cambios se guardaron.</div>
        }
        @if (error(); as mensaje) {
          <div class="alerta alerta--error" role="alert">{{ mensaje }}</div>
        }

        <form class="formulario" [formGroup]="form" (ngSubmit)="guardar()" novalidate>
          <div class="campo" [class.campo--invalido]="errorDe('nombre')">
            <label for="nombre">Nombre completo</label>
            <input id="nombre" formControlName="nombre" autocomplete="name" />
            @if (errorDe('nombre'); as m) {
              <p class="campo__error">{{ m }}</p>
            }
          </div>

          <div class="campo" [class.campo--invalido]="errorDe('telefono')">
            <label for="telefono">Celular con WhatsApp <span class="campo__opcional">(opcional)</span></label>
            <input id="telefono" type="tel" inputmode="numeric" formControlName="telefono" autocomplete="tel" />
            <p class="campo__ayuda">
              Se usa para llenar el contacto de las publicaciones nuevas. Las publicaciones existentes conservan su
              propio contacto.
            </p>
            @if (errorDe('telefono'); as m) {
              <p class="campo__error">{{ m }}</p>
            }
          </div>

          <button type="submit" class="boton boton--primario" [disabled]="enviando()">
            {{ enviando() ? 'Guardando...' : 'Guardar cambios' }}
          </button>
        </form>
      </div>
    </div>
  `,
})
export class Perfil {
  protected readonly sesion = inject(SesionService);
  private readonly api = inject(ApiService);

  protected readonly form = inject(NonNullableFormBuilder).group({
    nombre: [this.sesion.usuario()?.nombre ?? '', [Validators.required, Validators.maxLength(120)]],
    telefono: [this.sesion.usuario()?.telefono ?? '', validadorCelular],
  });
  protected readonly enviando = signal(false);
  protected readonly guardado = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly erroresServidor = signal<Record<string, string>>({});

  protected errorDe(campo: 'nombre' | 'telefono'): string | null {
    return mensajeError(this.form.controls[campo], this.erroresServidor()[campo]);
  }

  protected guardar(): void {
    this.guardado.set(false);
    this.erroresServidor.set({});
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      return;
    }
    const { nombre, telefono } = this.form.getRawValue();
    this.enviando.set(true);
    this.error.set(null);
    this.api.actualizarPerfil({ nombre: nombre.trim(), telefono: normalizarCelular(telefono) || null }).subscribe({
      next: (usuario) => {
        this.sesion.actualizarUsuario(usuario);
        this.form.patchValue({ telefono: usuario.telefono ?? '' });
        this.guardado.set(true);
        this.enviando.set(false);
      },
      error: (e) => {
        const err = leerError(e);
        this.error.set(err.mensaje);
        this.erroresServidor.set(err.campos);
        this.enviando.set(false);
      },
    });
  }
}
