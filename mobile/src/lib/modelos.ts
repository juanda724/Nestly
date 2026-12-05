/** Tipos que reflejan las respuestas y solicitudes de la API (iguales a los de la web). */

export type TipoOperacion = 'ARRIENDO' | 'VENTA';
export type TipoInmueble = 'CASA' | 'APARTAMENTO' | 'APARTAESTUDIO' | 'HABITACION' | 'LOCAL' | 'OFICINA' | 'LOTE';
/** Cómo se pinta y se filtra el mapa: las habitaciones van aparte de los demás inmuebles en arriendo. */
export type Categoria = 'ARRIENDO' | 'VENTA' | 'HABITACION';
/** Filtro del mapa por tipo de inmueble; VIVIENDA reúne casas, apartamentos, apartaestudios y habitaciones. */
export type GrupoInmueble = 'VIVIENDA' | 'LOCAL' | 'OFICINA' | 'LOTE';
/** Quién vive en el inmueble donde se arrienda la habitación. */
export type QuienVive = 'PROPIETARIO' | 'FAMILIA' | 'ESTUDIANTES' | 'TRABAJADORES' | 'MIXTO';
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
  categoria: Categoria;
  tipoOperacion: TipoOperacion;
  tipoInmueble: TipoInmueble;
  precio: number;
  barrio: string;
  /** Solo en casas, apartamentos y apartaestudios. */
  habitaciones: number | null;
  /** null en habitaciones y lotes. */
  banos: number | null;
  metrosCuadrados: number | null;
  /** Solo en habitaciones. */
  banoPrivado: boolean | null;
  /** Solo en habitaciones. */
  amoblada: boolean | null;
  habitacionesDisponibles: number | null;
  latitud: number;
  longitud: number;
  fotoPortada: string | null;
  /** Fecha de publicación (ISO); no cambia al editar ni al renovar. */
  creadoEn: string;
  /** Fecha de vencimiento (ISO). Vencida = ya no aparece en el mapa. */
  venceEn: string;
  vencida: boolean;
  porVencer: boolean;
}

export interface PublicacionDetalle {
  id: number;
  propietarioId: number;
  categoria: Categoria;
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
  habitaciones: number | null;
  banos: number | null;
  metrosCuadrados: number | null;
  serviciosIncluidos: boolean | null;
  descripcion: string | null;
  banoPrivado: boolean | null;
  amoblada: boolean | null;
  internetIncluido: boolean | null;
  alimentacionIncluida: boolean | null;
  habitacionesDisponibles: number | null;
  quienVive: QuienVive | null;
  parqueaderos: number | null;
  divisiones: number | null;
  frenteMetros: number | null;
  fondoMetros: number | null;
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
  habitaciones: number | null;
  banos: number | null;
  metrosCuadrados: number | null;
  serviciosIncluidos: boolean | null;
  descripcion: string | null;
  /** Los datos que no aplican al tipo de inmueble van en null. */
  banoPrivado: boolean | null;
  amoblada: boolean | null;
  internetIncluido: boolean | null;
  alimentacionIncluida: boolean | null;
  habitacionesDisponibles: number | null;
  quienVive: QuienVive | null;
  parqueaderos: number | null;
  divisiones: number | null;
  frenteMetros: number | null;
  fondoMetros: number | null;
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
