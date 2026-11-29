/** Tipos que reflejan las respuestas y solicitudes de la API (iguales a los de la web). */

export type TipoOperacion = 'ARRIENDO' | 'VENTA';
export type TipoInmueble = 'CASA' | 'APARTAMENTO' | 'APARTAESTUDIO';
export type Rol = 'USUARIO' | 'ADMIN';

export interface Usuario {
  id: number;
  nombre: string;
  email: string;
  telefono: string | null;
  rol: Rol;
}

export interface AuthResponse {
  token: string;
  usuario: Usuario;
}

export interface RegistroRequest {
  nombre: string;
  email: string;
  password: string;
  telefono: string | null;
}

export interface Foto {
  id: number;
  url: string;
}

export interface PublicacionResumen {
  id: number;
  tipoOperacion: TipoOperacion;
  tipoInmueble: TipoInmueble;
  precio: number;
  barrio: string;
  habitaciones: number;
  banos: number;
  metrosCuadrados: number | null;
  latitud: number;
  longitud: number;
  fotoPortada: string | null;
  /** Fecha de vencimiento (ISO). Vencida = ya no aparece en el mapa. */
  venceEn: string;
  vencida: boolean;
  porVencer: boolean;
}

export interface PublicacionDetalle {
  id: number;
  propietarioId: number;
  tipoOperacion: TipoOperacion;
  tipoInmueble: TipoInmueble;
  precio: number;
  contactoNombre: string;
  contactoTelefono: string;
  contactoEmail: string | null;
  barrio: string;
  direccion: string;
  nombreConjunto: string | null;
  piso: number | null;
  habitaciones: number;
  banos: number;
  metrosCuadrados: number | null;
  serviciosIncluidos: boolean | null;
  descripcion: string | null;
  latitud: number;
  longitud: number;
  fotos: Foto[];
  creadoEn: string;
  actualizadoEn: string;
  venceEn: string;
  vencida: boolean;
  porVencer: boolean;
}

export interface PublicacionRequest {
  tipoOperacion: TipoOperacion;
  tipoInmueble: TipoInmueble;
  precio: number;
  contactoNombre: string;
  contactoTelefono: string;
  contactoEmail: string | null;
  barrio: string;
  direccion: string;
  nombreConjunto: string | null;
  piso: number | null;
  habitaciones: number;
  banos: number;
  metrosCuadrados: number | null;
  serviciosIncluidos: boolean | null;
  descripcion: string | null;
  latitud: number;
  longitud: number;
}

/** Dirección y barrio aproximados de un punto del mapa (pueden venir vacíos). */
export interface DireccionSugerida {
  direccion: string | null;
  barrio: string | null;
  incluyeNumero: boolean;
}

export interface ResultadoGeocodificacion {
  latitud: number;
  longitud: number;
  descripcion: string;
}

/** Foto elegida en el celular, pendiente de subir. */
export interface FotoLocal {
  uri: string;
  nombre: string;
  tipo: string;
  /** Solo en la versión web: el archivo del navegador. */
  archivo?: File;
}
