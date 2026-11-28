import { Routes } from '@angular/router';

import { requiereSesion, soloSinSesion } from './core/guardias';

export const routes: Routes = [
  {
    path: '',
    title: 'Nestly | Inmuebles en Armenia',
    loadComponent: () => import('./features/mapa/mapa').then((m) => m.Mapa),
  },
  {
    path: 'publicaciones/:id',
    title: 'Detalle del inmueble | Nestly',
    loadComponent: () => import('./features/detalle/detalle').then((m) => m.Detalle),
  },
  {
    path: 'publicar',
    title: 'Publicar inmueble | Nestly',
    canActivate: [requiereSesion],
    loadComponent: () =>
      import('./features/publicar/formulario-publicacion').then((m) => m.FormularioPublicacion),
  },
  {
    path: 'publicaciones/:id/editar',
    title: 'Editar publicación | Nestly',
    canActivate: [requiereSesion],
    loadComponent: () =>
      import('./features/publicar/formulario-publicacion').then((m) => m.FormularioPublicacion),
  },
  {
    path: 'mis-publicaciones',
    title: 'Mis publicaciones | Nestly',
    canActivate: [requiereSesion],
    loadComponent: () =>
      import('./features/mis-publicaciones/mis-publicaciones').then((m) => m.MisPublicaciones),
  },
  {
    path: 'perfil',
    title: 'Mi perfil | Nestly',
    canActivate: [requiereSesion],
    loadComponent: () => import('./features/perfil/perfil').then((m) => m.Perfil),
  },
  {
    path: 'ingresar',
    title: 'Ingresar | Nestly',
    canActivate: [soloSinSesion],
    loadComponent: () => import('./features/auth/ingresar').then((m) => m.Ingresar),
  },
  {
    path: 'registro',
    title: 'Crear cuenta | Nestly',
    canActivate: [soloSinSesion],
    loadComponent: () => import('./features/auth/registro').then((m) => m.Registro),
  },
  { path: '**', redirectTo: '' },
];
