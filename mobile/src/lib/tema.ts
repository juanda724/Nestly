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

export const COLOR_OPERACION = {
  ARRIENDO: colores.arriendo,
  VENTA: colores.venta,
} as const;
