import { TipoInmueble } from './modelos';

/** Colores y medidas compartidos (los mismos de la web). */
export const colores = {
  primario: '#0f766e',
  primarioOscuro: '#115e59',
  primarioSuave: '#ccfbf1',
  arriendo: '#2563eb',
  arriendoSuave: '#dbeafe',
  arriendoTexto: '#1e40af',
  venta: '#dc2626',
  ventaSuave: '#fee2e2',
  ventaTexto: '#991b1b',
  habitacion: '#7c3aed',
  habitacionSuave: '#ede9fe',
  habitacionTexto: '#5b21b6',
  whatsapp: '#15803d',
  error: '#b91c1c',
  errorSuave: '#fef2f2',
  exito: '#15803d',
  exitoSuave: '#f0fdf4',
  avisoSuave: '#fffbeb',
  avisoTexto: '#92400e',
  texto: '#1f2937',
  textoSuave: '#5b6472',
  borde: '#d9dee5',
  bordeCampo: '#b8c0cc',
  fondo: '#f6f7f9',
  superficie: '#ffffff',
} as const;

export const radio = 12;
export const radioPequeno = 8;

/** Color del pin, del punto del filtro y de la etiqueta de cada categoría. */
export const COLOR_CATEGORIA = {
  ARRIENDO: colores.arriendo,
  VENTA: colores.venta,
  HABITACION: colores.habitacion,
} as const;

export const ESTILO_ETIQUETA = {
  ARRIENDO: { fondo: colores.arriendoSuave, texto: colores.arriendoTexto },
  VENTA: { fondo: colores.ventaSuave, texto: colores.ventaTexto },
  HABITACION: { fondo: colores.habitacionSuave, texto: colores.habitacionTexto },
} as const;

/** Figura blanca dentro del pin (trazos en components/mapa/mapa-html.ts, iguales a los de la web). */
export type SimboloPin = 'casa' | 'cama' | 'tienda' | 'maletin' | 'lote' | 'punto';

/** El color del pin dice la operación y la figura el tipo de inmueble. */
export function simboloInmueble(tipo: TipoInmueble): SimboloPin {
  switch (tipo) {
    case 'HABITACION':
      return 'cama';
    case 'LOCAL':
      return 'tienda';
    case 'OFICINA':
      return 'maletin';
    case 'LOTE':
      return 'lote';
    default:
      return 'casa';
  }
}
