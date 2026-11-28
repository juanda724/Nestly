import { HttpErrorResponse } from '@angular/common/http';

export interface ErrorApi {
  /** Mensaje general para mostrar al usuario. */
  mensaje: string;
  /** Errores por campo del formulario, si la API los envió. */
  campos: Record<string, string>;
}

/** Convierte cualquier error de una petición en un mensaje en español. */
export function leerError(error: unknown): ErrorApi {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) {
      return {
        mensaje: 'No fue posible conectar con el servidor. Revisa tu conexión e intenta de nuevo.',
        campos: {},
      };
    }
    const cuerpo = error.error as { detail?: string; errores?: Record<string, string> } | null;
    return {
      mensaje: cuerpo?.detail ?? 'Ocurrió un error inesperado. Intenta de nuevo.',
      campos: cuerpo?.errores ?? {},
    };
  }
  return { mensaje: 'Ocurrió un error inesperado. Intenta de nuevo.', campos: {} };
}
