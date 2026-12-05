import { API_URL } from './config';
import {
  Categoria,
  GrupoInmueble,
  AuthResponse,
  DireccionSugerida,
  Foto,
  FotoLocal,
  PublicacionDetalle,
  PublicacionRequest,
  PublicacionResumen,
  RegistroRequest,
  ResultadoGeocodificacion,
  Usuario,
} from './modelos';

/** Error de la API con un mensaje listo para mostrar y, si aplica, errores por campo. */
export class ErrorApi extends Error {
  constructor(
    mensaje: string,
    readonly estado: number,
    readonly campos: Record<string, string> = {},
  ) {
    super(mensaje);
  }
}

let tokenActual: string | null = null;
let alVencerSesion: (() => void) | null = null;

/** Lo usa el proveedor de sesión para que todas las peticiones lleven el token. */
export function configurarSesionApi(token: string | null, vencida: (() => void) | null): void {
  tokenActual = token;
  alVencerSesion = vencida;
}

interface Opciones {
  metodo?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  cuerpo?: unknown;
  formulario?: FormData;
}

async function solicitud<T>(ruta: string, { metodo = 'GET', cuerpo, formulario }: Opciones = {}): Promise<T> {
  const cabeceras: Record<string, string> = { Accept: 'application/json' };
  if (tokenActual) {
    cabeceras.Authorization = `Bearer ${tokenActual}`;
  }
  if (cuerpo !== undefined) {
    cabeceras['Content-Type'] = 'application/json';
  }

  let respuesta: Response;
  try {
    respuesta = await fetch(API_URL + ruta, {
      method: metodo,
      headers: cabeceras,
      body: formulario ?? (cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined),
    });
  } catch {
    throw new ErrorApi(
      'No fue posible conectar con el servidor. Revisa tu conexión e intenta de nuevo.',
      0,
    );
  }

  if (respuesta.status === 401 && tokenActual) {
    alVencerSesion?.();
  }
  if (!respuesta.ok) {
    let detalle: { detail?: string; errores?: Record<string, string> } = {};
    try {
      detalle = await respuesta.json();
    } catch {
      // respuesta sin cuerpo JSON
    }
    throw new ErrorApi(
      detalle.detail ?? 'Ocurrió un error inesperado. Intenta de nuevo.',
      respuesta.status,
      detalle.errores ?? {},
    );
  }
  if (respuesta.status === 204) {
    return undefined as T;
  }
  return (await respuesta.json()) as T;
}

/** Mensaje en español para cualquier error. */
export function mensajeDe(error: unknown): string {
  return error instanceof ErrorApi ? error.message : 'Ocurrió un error inesperado. Intenta de nuevo.';
}

export const api = {
  ingresar: (email: string, password: string) =>
    solicitud<AuthResponse>('/api/auth/login', { metodo: 'POST', cuerpo: { email, password } }),

  registrar: (datos: RegistroRequest) =>
    solicitud<AuthResponse>('/api/auth/registro', { metodo: 'POST', cuerpo: datos }),

  actualizarPerfil: (datos: { nombre: string; telefono: string | null }) =>
    solicitud<Usuario>('/api/usuarios/me', { metodo: 'PUT', cuerpo: datos }),

  listarPublicaciones: (categoria: Categoria | null, grupo: GrupoInmueble | null = null) => {
    const filtros = [categoria && `categoria=${categoria}`, grupo && `grupo=${grupo}`].filter(Boolean);
    return solicitud<PublicacionResumen[]>(`/api/publicaciones${filtros.length ? `?${filtros.join('&')}` : ''}`);
  },

  obtenerPublicacion: (id: number) => solicitud<PublicacionDetalle>(`/api/publicaciones/${id}`),

  misPublicaciones: () => solicitud<PublicacionResumen[]>('/api/publicaciones/mias'),

  crearPublicacion: (datos: PublicacionRequest) =>
    solicitud<PublicacionDetalle>('/api/publicaciones', { metodo: 'POST', cuerpo: datos }),

  actualizarPublicacion: (id: number, datos: PublicacionRequest) =>
    solicitud<PublicacionDetalle>(`/api/publicaciones/${id}`, { metodo: 'PUT', cuerpo: datos }),

  /** Deja la publicación vigente otros 60 días desde hoy. */
  renovarPublicacion: (id: number) =>
    solicitud<PublicacionDetalle>(`/api/publicaciones/${id}/renovar`, { metodo: 'POST' }),

  eliminarPublicacion: (id: number) => solicitud<void>(`/api/publicaciones/${id}`, { metodo: 'DELETE' }),

  subirFotos: (id: number, fotos: FotoLocal[]) => {
    const formulario = new FormData();
    for (const foto of fotos) {
      if (foto.archivo) {
        formulario.append('fotos', foto.archivo); // navegador
      } else {
        // En React Native, FormData acepta un objeto con uri, name y type
        formulario.append('fotos', { uri: foto.uri, name: foto.nombre, type: foto.tipo } as unknown as Blob);
      }
    }
    return solicitud<Foto[]>(`/api/publicaciones/${id}/fotos`, { metodo: 'POST', formulario });
  },

  eliminarFoto: (id: number, fotoId: number) =>
    solicitud<void>(`/api/publicaciones/${id}/fotos/${fotoId}`, { metodo: 'DELETE' }),

  geocodificarInversa: (latitud: number, longitud: number) =>
    solicitud<DireccionSugerida>(`/api/geocodificacion/inversa?latitud=${latitud}&longitud=${longitud}`),

  geocodificar: (direccion: string) =>
    solicitud<ResultadoGeocodificacion[]>(`/api/geocodificacion?direccion=${encodeURIComponent(direccion)}`),
};
