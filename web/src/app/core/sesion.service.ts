import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, map, tap } from 'rxjs';

import { API_URL } from './config';
import { AuthResponse, RegistroRequest, Usuario } from './modelos';

const CLAVE_TOKEN = 'nestly.token';
const CLAVE_USUARIO = 'nestly.usuario';

/** Guarda la sesión (token y usuario) en el navegador y la expone como señales. */
@Injectable({ providedIn: 'root' })
export class SesionService {
  private readonly http = inject(HttpClient);

  private readonly _token = signal<string | null>(null);
  private readonly _usuario = signal<Usuario | null>(null);

  readonly token = this._token.asReadonly();
  readonly usuario = this._usuario.asReadonly();
  readonly autenticado = computed(() => this._token() !== null);
  readonly esAdmin = computed(() => this._usuario()?.rol === 'ADMIN');

  constructor() {
    const token = localStorage.getItem(CLAVE_TOKEN);
    const usuario = localStorage.getItem(CLAVE_USUARIO);
    if (token && usuario && !tokenVencido(token)) {
      this._token.set(token);
      this._usuario.set(JSON.parse(usuario) as Usuario);
    } else {
      this.cerrarSesion();
    }
  }

  ingresar(email: string, password: string): Observable<Usuario> {
    return this.http
      .post<AuthResponse>(`${API_URL}/api/auth/login`, { email, password })
      .pipe(tap((r) => this.guardar(r)), map((r) => r.usuario));
  }

  /** Ingresa (o crea la cuenta) con el ID token que entregó Google. */
  ingresarConGoogle(idToken: string): Observable<Usuario> {
    return this.http
      .post<AuthResponse>(`${API_URL}/api/auth/google`, { idToken })
      .pipe(tap((r) => this.guardar(r)), map((r) => r.usuario));
  }

  registrar(datos: RegistroRequest): Observable<Usuario> {
    return this.http
      .post<AuthResponse>(`${API_URL}/api/auth/registro`, datos)
      .pipe(tap((r) => this.guardar(r)), map((r) => r.usuario));
  }

  actualizarUsuario(usuario: Usuario): void {
    this._usuario.set(usuario);
    localStorage.setItem(CLAVE_USUARIO, JSON.stringify(usuario));
  }

  /** Dueño de la publicación o administrador. */
  puedeModificar(propietarioId: number): boolean {
    const usuario = this._usuario();
    return usuario !== null && (usuario.id === propietarioId || usuario.rol === 'ADMIN');
  }

  cerrarSesion(): void {
    this._token.set(null);
    this._usuario.set(null);
    localStorage.removeItem(CLAVE_TOKEN);
    localStorage.removeItem(CLAVE_USUARIO);
  }

  private guardar(respuesta: AuthResponse): void {
    this._token.set(respuesta.token);
    localStorage.setItem(CLAVE_TOKEN, respuesta.token);
    this.actualizarUsuario(respuesta.usuario);
  }
}

/** Lee la fecha de vencimiento ("exp") del token sin validarlo; la validación real la hace la API. */
function tokenVencido(token: string): boolean {
  try {
    const carga = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const { exp } = JSON.parse(atob(carga)) as { exp?: number };
    return exp !== undefined && exp * 1000 < Date.now();
  } catch {
    return true;
  }
}
