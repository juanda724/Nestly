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

/** Figura blanca dentro del pin: una cama en las habitaciones y una casa en lo demás. */
export function simboloCategoria(categoria: keyof typeof COLOR_CATEGORIA): 'casa' | 'cama' {
  return categoria === 'HABITACION' ? 'cama' : 'casa';
}
