import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from './config';
import {
  Categoria,
  DireccionSugerida,
  Foto,
  GrupoInmueble,
  PerfilRequest,
  PublicacionDetalle,
  PublicacionRequest,
  PublicacionResumen,
  ResultadoGeocodificacion,
  Usuario,
} from './modelos';

/** Acceso a los endpoints de publicaciones, fotos, perfil y geocodificación. */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  listarPublicaciones(categoria: Categoria | null, grupo: GrupoInmueble | null = null): Observable<PublicacionResumen[]> {
    let params = new HttpParams();
    if (categoria) {
      params = params.set('categoria', categoria);
    }
    if (grupo) {
      params = params.set('grupo', grupo);
    }
    return this.http.get<PublicacionResumen[]>(`${API_URL}/api/publicaciones`, { params });
  }

  obtenerPublicacion(id: number): Observable<PublicacionDetalle> {
    return this.http.get<PublicacionDetalle>(`${API_URL}/api/publicaciones/${id}`);
  }

  misPublicaciones(): Observable<PublicacionResumen[]> {
    return this.http.get<PublicacionResumen[]>(`${API_URL}/api/publicaciones/mias`);
  }

  crearPublicacion(datos: PublicacionRequest): Observable<PublicacionDetalle> {
    return this.http.post<PublicacionDetalle>(`${API_URL}/api/publicaciones`, datos);
  }

  actualizarPublicacion(id: number, datos: PublicacionRequest): Observable<PublicacionDetalle> {
    return this.http.put<PublicacionDetalle>(`${API_URL}/api/publicaciones/${id}`, datos);
  }

  /** Deja la publicación vigente otros 60 días desde hoy. */
  renovarPublicacion(id: number): Observable<PublicacionDetalle> {
    return this.http.post<PublicacionDetalle>(`${API_URL}/api/publicaciones/${id}/renovar`, {});
  }

  eliminarPublicacion(id: number): Observable<void> {
    return this.http.delete<void>(`${API_URL}/api/publicaciones/${id}`);
  }

  subirFotos(id: number, archivos: File[]): Observable<Foto[]> {
    const formulario = new FormData();
    archivos.forEach((archivo) => formulario.append('fotos', archivo));
    return this.http.post<Foto[]>(`${API_URL}/api/publicaciones/${id}/fotos`, formulario);
  }

  eliminarFoto(id: number, fotoId: number): Observable<void> {
    return this.http.delete<void>(`${API_URL}/api/publicaciones/${id}/fotos/${fotoId}`);
  }

  geocodificar(direccion: string): Observable<ResultadoGeocodificacion[]> {
    const params = new HttpParams().set('direccion', direccion);
    return this.http.get<ResultadoGeocodificacion[]>(`${API_URL}/api/geocodificacion`, { params });
  }

  geocodificarInversa(latitud: number, longitud: number): Observable<DireccionSugerida> {
    const params = new HttpParams().set('latitud', latitud).set('longitud', longitud);
    return this.http.get<DireccionSugerida>(`${API_URL}/api/geocodificacion/inversa`, { params });
  }

  actualizarPerfil(datos: PerfilRequest): Observable<Usuario> {
    return this.http.put<Usuario>(`${API_URL}/api/usuarios/me`, datos);
  }
}
