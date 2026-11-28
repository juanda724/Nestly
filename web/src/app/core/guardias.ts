import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { SesionService } from './sesion.service';

/** Exige sesión iniciada; si no la hay, envía a "Ingresar" y luego regresa a la página pedida. */
export const requiereSesion: CanActivateFn = (_ruta, estado) => {
  if (inject(SesionService).autenticado()) {
    return true;
  }
  return inject(Router).createUrlTree(['/ingresar'], { queryParams: { volver: estado.url } });
};

/** Las páginas de ingreso y registro no tienen sentido con la sesión ya iniciada. */
export const soloSinSesion: CanActivateFn = () => {
  if (!inject(SesionService).autenticado()) {
    return true;
  }
  return inject(Router).createUrlTree(['/']);
};
