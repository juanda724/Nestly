import { API_URL } from './config';
import { Categoria, PublicacionDetalle, QuienVive, TipoInmueble, TipoOperacion } from './modelos';

export const ETIQUETA_OPERACION: Record<TipoOperacion, string> = {
  ARRIENDO: 'Arriendo',
  VENTA: 'Venta',
};

export const ETIQUETA_INMUEBLE: Record<TipoInmueble, string> = {
  CASA: 'Casa',
  APARTAMENTO: 'Apartamento',
  APARTAESTUDIO: 'Apartaestudio',
  HABITACION: 'Habitación',
};

/** Etiqueta del filtro y del distintivo de color de cada publicación. */
export const ETIQUETA_CATEGORIA: Record<Categoria, string> = {
  ARRIENDO: 'Arriendo',
  VENTA: 'Venta',
  HABITACION: 'Habitación',
};

export const ETIQUETA_QUIEN_VIVE: Record<QuienVive, string> = {
  PROPIETARIO: 'El propietario',
  FAMILIA: 'Una familia',
  ESTUDIANTES: 'Estudiantes',
  TRABAJADORES: 'Trabajadores o profesionales',
  MIXTO: 'Estudiantes y trabajadores',
};

/** "la habitación", "el apartamento": para armar frases como "vi en Nestly la casa en arriendo". */
function inmuebleConArticulo(tipo: TipoInmueble): string {
  const nombre = ETIQUETA_INMUEBLE[tipo].toLowerCase();
  return tipo === 'CASA' || tipo === 'HABITACION' ? `la ${nombre}` : `el ${nombre}`;
}

/**
 * "$ 1.200.000". Se arma a mano porque el soporte de Intl para es-CO
 * no es igual en todos los celulares.
 */
export function pesos(valor: number): string {
  const entero = Math.round(valor).toString();
  return `$ ${entero.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
}

/** "$ 1.200.000 / mes" en arriendo, "$ 350.000.000" en venta. */
export function precio(valor: number, tipo: TipoOperacion): string {
  return tipo === 'ARRIENDO' ? `${pesos(valor)} / mes` : pesos(valor);
}

/** Las fotos llegan como ruta relativa ("/api/fotos/..."). */
export function urlFoto(ruta: string): string {
  return API_URL + ruta;
}

/**
 * "3 habitaciones · 2 baños · 75 m²" para casas y apartamentos;
 * "Baño privado · Amoblada · 2 disponibles" para habitaciones.
 */
export function caracteristicas(p: {
  tipoInmueble?: TipoInmueble;
  habitaciones: number | null;
  banos: number | null;
  metrosCuadrados: number | null;
  banoPrivado?: boolean | null;
  amoblada?: boolean | null;
  habitacionesDisponibles?: number | null;
}): string {
  const partes: string[] = [];
  if (p.tipoInmueble === 'HABITACION') {
    if (p.banoPrivado != null) partes.push(p.banoPrivado ? 'Baño privado' : 'Baño compartido');
    if (p.amoblada != null) partes.push(p.amoblada ? 'Amoblada' : 'Sin amoblar');
    if (p.habitacionesDisponibles != null && p.habitacionesDisponibles > 1) {
      partes.push(`${p.habitacionesDisponibles} disponibles`);
    }
  } else {
    if (p.habitaciones != null) {
      partes.push(`${p.habitaciones} ${p.habitaciones === 1 ? 'habitación' : 'habitaciones'}`);
    }
    if (p.banos != null) partes.push(`${p.banos} ${p.banos === 1 ? 'baño' : 'baños'}`);
  }
  if (p.metrosCuadrados) {
    partes.push(`${p.metrosCuadrados} m²`);
  }
  return partes.join(' · ');
}

/** Enlace que abre WhatsApp con un mensaje ya escrito para el dueño. */
export function enlaceWhatsapp(p: PublicacionDetalle): string {
  const operacion = p.tipoOperacion === 'ARRIENDO' ? 'en arriendo' : 'en venta';
  const texto =
    `Hola ${p.contactoNombre}, vi en Nestly ${inmuebleConArticulo(p.tipoInmueble)} ${operacion} ` +
    `del barrio ${p.barrio} (${precio(p.precio, p.tipoOperacion)}). ¿Sigue disponible?`;
  return `https://wa.me/57${p.contactoTelefono}?text=${encodeURIComponent(texto)}`;
}

/** Enlace "mailto:" con el asunto ya escrito, o null si el dueño no compartió su correo. */
export function enlaceCorreo(p: PublicacionDetalle): string | null {
  if (!p.contactoEmail) {
    return null;
  }
  const inmueble = ETIQUETA_INMUEBLE[p.tipoInmueble].toLowerCase();
  const operacion = p.tipoOperacion === 'ARRIENDO' ? 'en arriendo' : 'en venta';
  const asunto = `Nestly: ${inmueble} ${operacion} en ${p.barrio}`;
  const cuerpo =
    `Hola ${p.contactoNombre}, vi en Nestly ${inmuebleConArticulo(p.tipoInmueble)} ${operacion} ` +
    `del barrio ${p.barrio} (${precio(p.precio, p.tipoOperacion)}). ¿Sigue disponible?`;
  return `mailto:${p.contactoEmail}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`;
}

/** Validación sencilla de formato de correo. */
export function correoValido(valor: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor.trim());
}

/** "Laura Restrepo" → "LR"; "Ana" → "A". */
export function iniciales(nombre: string): string {
  const palabras = nombre.trim().split(/\s+/).filter(Boolean);
  if (palabras.length === 0) {
    return '?';
  }
  const primera = palabras[0][0];
  const ultima = palabras.length > 1 ? palabras[palabras.length - 1][0] : '';
  return (primera + ultima).toUpperCase();
}

/** Deja solo los dígitos de un celular y quita el indicativo 57 si lo escribieron. */
export function normalizarCelular(valor: string | null | undefined): string {
  const digitos = (valor ?? '').replace(/\D/g, '');
  return digitos.length === 12 && digitos.startsWith('57') ? digitos.slice(2) : digitos;
}

export function celularValido(valor: string): boolean {
  return /^3\d{9}$/.test(normalizarCelular(valor));
}

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre',
  'octubre', 'noviembre', 'diciembre'];

export type EstadoVigencia = 'vigente' | 'por-vencer' | 'vencida';

/** Estado y texto del vencimiento, por ejemplo "Vence en 3 días" o "Venció: no aparece en el mapa". */
export function vigencia(p: { venceEn: string; vencida: boolean; porVencer: boolean }): {
  estado: EstadoVigencia;
  texto: string;
} {
  const fecha = fechaLarga(p.venceEn);
  if (p.vencida) {
    return { estado: 'vencida', texto: `Venció el ${fecha}: no aparece en el mapa` };
  }
  if (p.porVencer) {
    const dias = Math.ceil((new Date(p.venceEn).getTime() - Date.now()) / 86_400_000);
    const cuando = dias <= 1 ? 'Vence mañana' : `Vence en ${dias} días`;
    return { estado: 'por-vencer', texto: `${cuando} (${fecha})` };
  }
  return { estado: 'vigente', texto: `Vigente hasta el ${fecha}` };
}

/** "27 de noviembre de 2026" */
export function fechaLarga(iso: string): string {
  const f = new Date(iso);
  return `${f.getDate()} de ${MESES[f.getMonth()]} de ${f.getFullYear()}`;
}
