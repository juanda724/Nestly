import { API_URL } from './config';
import {
  Categoria,
  GrupoInmueble,
  PublicacionDetalle,
  QuienVive,
  TipoInmueble,
  TipoOperacion,
} from './modelos';

export const ETIQUETA_OPERACION: Record<TipoOperacion, string> = {
  ARRIENDO: 'Arriendo',
  VENTA: 'Venta',
};

export const ETIQUETA_INMUEBLE: Record<TipoInmueble, string> = {
  CASA: 'Casa',
  APARTAMENTO: 'Apartamento',
  APARTAESTUDIO: 'Apartaestudio',
  HABITACION: 'Habitación',
  LOCAL: 'Local',
  OFICINA: 'Oficina',
  LOTE: 'Lote',
};

/** Casa, apartamento o apartaestudio: se describen con habitaciones y baños. */
export function esViviendaCompleta(tipo: TipoInmueble): boolean {
  return tipo === 'CASA' || tipo === 'APARTAMENTO' || tipo === 'APARTAESTUDIO';
}

/** Etiqueta del filtro y del distintivo de color de cada publicación. */
export const ETIQUETA_CATEGORIA: Record<Categoria, string> = {
  ARRIENDO: 'Arriendo',
  VENTA: 'Venta',
  HABITACION: 'Habitación',
};

/** Opciones del desplegable de tipo de inmueble del mapa. */
export const ETIQUETA_GRUPO: Record<GrupoInmueble, string> = {
  VIVIENDA: 'Vivienda',
  LOCAL: 'Local',
  OFICINA: 'Oficina',
  LOTE: 'Lote',
};

/** Nombre del campo "conjunto" según el tipo: un local suele estar en un centro comercial. */
export function etiquetaConjunto(tipo: TipoInmueble): string {
  switch (tipo) {
    case 'LOCAL':
      return 'Centro comercial o edificio';
    case 'OFICINA':
      return 'Edificio';
    case 'LOTE':
      return 'Conjunto o condominio';
    default:
      return 'Conjunto o edificio';
  }
}

/**
 * Ejemplo de descripción según el tipo. En locales, oficinas y lotes sugiere los datos que no tienen
 * campo propio (a la calle o en centro comercial, amoblada, uso de suelo, terreno, servicios).
 */
export function ejemploDescripcion(tipo: TipoInmueble): string {
  switch (tipo) {
    case 'LOCAL':
      return 'Ejemplo: local a la calle, esquinero, con mezanine y alto flujo peatonal.';
    case 'OFICINA':
      return 'Ejemplo: oficina amoblada, con recepción, sala de juntas y vista a la avenida.';
    case 'LOTE':
      return 'Ejemplo: lote plano de uso residencial, con agua, luz y alcantarillado.';
    case 'HABITACION':
      return 'Ejemplo: habitación iluminada, cerca a la universidad, en casa tranquila.';
    default:
      return 'Ejemplo: apartamento iluminado, con balcón, cerca al parque y a rutas de bus.';
  }
}

/** "8,5 m". Se arma a mano, como pesos(), por el soporte desigual de Intl en los celulares. */
export function metros(valor: number): string {
  const redondeado = Math.round(valor * 100) / 100;
  return `${String(redondeado).replace('.', ',')} m`;
}

export const ETIQUETA_QUIEN_VIVE: Record<QuienVive, string> = {
  PROPIETARIO: 'El propietario',
  FAMILIA: 'Una familia',
  ESTUDIANTES: 'Estudiantes',
  TRABAJADORES: 'Trabajadores o profesionales',
  MIXTO: 'Estudiantes y trabajadores',
};

/** "la habitación", "el apartamento": para armar frases como "vi en Nestly la casa en arriendo". */
export function inmuebleConArticulo(tipo: TipoInmueble): string {
  const nombre = ETIQUETA_INMUEBLE[tipo].toLowerCase();
  const femenino = tipo === 'CASA' || tipo === 'HABITACION' || tipo === 'OFICINA';
  return femenino ? `la ${nombre}` : `el ${nombre}`;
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
 * Resumen corto según el tipo de inmueble (igual que en la web):
 * "3 habitaciones · 2 baños · 75 m²" (casas y apartamentos),
 * "Baño privado · Amoblada · 2 disponibles" (habitaciones),
 * "1 baño · 45 m²" (locales y oficinas) y "300 m²" (lotes).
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
  const banos = () => {
    if (p.banos != null) partes.push(`${p.banos} ${p.banos === 1 ? 'baño' : 'baños'}`);
  };
  switch (p.tipoInmueble) {
    case 'HABITACION':
      if (p.banoPrivado != null) partes.push(p.banoPrivado ? 'Baño privado' : 'Baño compartido');
      if (p.amoblada != null) partes.push(p.amoblada ? 'Amoblada' : 'Sin amoblar');
      if (p.habitacionesDisponibles != null && p.habitacionesDisponibles > 1) {
        partes.push(`${p.habitacionesDisponibles} disponibles`);
      }
      break;
    case 'LOCAL':
    case 'OFICINA':
      banos();
      break;
    case 'LOTE':
      break; // solo el área
    default:
      if (p.habitaciones != null) {
        partes.push(`${p.habitaciones} ${p.habitaciones === 1 ? 'habitación' : 'habitaciones'}`);
      }
      banos();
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

const DIA_MS = 86_400_000;
/** Colombia está en UTC-5 todo el año (no tiene horario de verano). */
const DESFASE_COLOMBIA_MS = 5 * 3_600_000;

/** Día de calendario en Colombia, para contar días sin depender de la zona horaria del dispositivo. */
function diaEnColombia(ms: number): number {
  return Math.floor((ms - DESFASE_COLOMBIA_MS) / DIA_MS);
}

/**
 * Texto de las tarjetas: "Publicado hoy", "Publicado ayer", "Publicado hace 9 días" y, desde los 31 días,
 * "Publicado hace 1 mes" o "hace 2 meses". Cuenta días de calendario: lo de anoche es "ayer".
 */
export function publicadoHace(iso: string, ahora: number = Date.now()): string {
  const dias = diaEnColombia(ahora) - diaEnColombia(new Date(iso).getTime());
  if (dias <= 0) return 'Publicado hoy';
  if (dias === 1) return 'Publicado ayer';
  if (dias <= 30) return `Publicado hace ${dias} días`;
  const meses = Math.floor(dias / 30);
  return meses === 1 ? 'Publicado hace 1 mes' : `Publicado hace ${meses} meses`;
}

/** Texto del detalle: "Publicado el 25 de noviembre de 2026", con la fecha de Colombia. */
export function fechaPublicacion(iso: string): string {
  // Se corre la hora a UTC-5 y se leen los campos en UTC: no depende del Intl del dispositivo
  const f = new Date(new Date(iso).getTime() - DESFASE_COLOMBIA_MS);
  return `Publicado el ${f.getUTCDate()} de ${MESES[f.getUTCMonth()]} de ${f.getUTCFullYear()}`;
}

/** "27 de noviembre de 2026" */
export function fechaLarga(iso: string): string {
  const f = new Date(iso);
  return `${f.getDate()} de ${MESES[f.getMonth()]} de ${f.getFullYear()}`;
}
