import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

import { normalizarCelular } from './formato';

/** Celular colombiano: 10 dígitos que empiezan por 3. Acepta espacios, guiones o el indicativo 57. */
export const validadorCelular: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const valor = control.value as string | null;
  if (!valor) {
    return null; // la obligatoriedad la decide Validators.required
  }
  return /^3\d{9}$/.test(normalizarCelular(valor)) ? null : { celular: true };
};

/**
 * Mensaje en español para el primer error de un campo, o null si no hay que mostrar nada.
 * Los errores que devolvió la API tienen prioridad.
 */
export function mensajeError(control: AbstractControl, errorServidor?: string): string | null {
  if (errorServidor) {
    return errorServidor;
  }
  if (!control.errors || !control.touched) {
    return null;
  }
  const e = control.errors;
  if (e['required']) return 'Este campo es obligatorio.';
  if (e['email']) return 'Escribe un correo válido, por ejemplo nombre@correo.com.';
  if (e['celular']) return 'Escribe un celular de 10 dígitos que empiece por 3, por ejemplo 3001234567.';
  if (e['minlength']) return `Debe tener al menos ${e['minlength'].requiredLength} caracteres.`;
  if (e['maxlength']) return `Máximo ${e['maxlength'].requiredLength} caracteres.`;
  if (e['min']) return `El valor mínimo es ${e['min'].min}.`;
  if (e['max']) return `El valor máximo es ${e['max'].max}.`;
  return 'Revisa este campo.';
}
