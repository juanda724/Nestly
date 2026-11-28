import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { API_URL } from './config';
import { SesionService } from './sesion.service';

/**
 * Añade el token a las peticiones hacia la API. Si la API responde 401 a una petición
 * que llevaba token, la sesión venció: se cierra y se envía al usuario a iniciar sesión.
 */
export const sesionInterceptor: HttpInterceptorFn = (req, next) => {
  const sesion = inject(SesionService);
  const router = inject(Router);
  const token = sesion.token();

  if (!token || !req.url.startsWith(API_URL)) {
    return next(req);
  }

  const conToken = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  return next(conToken).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401) {
        sesion.cerrarSesion();
        router.navigate(['/ingresar'], {
          queryParams: { expirada: 1, volver: router.url },
        });
      }
      return throwError(() => error);
    }),
  );
};
