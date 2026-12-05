import * as L from 'leaflet';

import { Categoria, GrupoInmueble, TipoInmueble } from '../core/modelos';

export const CENTRO_ARMENIA: L.LatLngTuple = [4.5339, -75.6811];

/** Mismo rectángulo que valida la API (nestly.zona en application.yml). */
export const LIMITES_ARMENIA = L.latLngBounds([4.47, -75.76], [4.6, -75.62]);

/** Iguales a --color-arriendo, --color-venta y --color-habitacion en styles.scss. */
export const COLOR_CATEGORIA: Record<Categoria, string> = {
  ARRIENDO: '#2563eb',
  VENTA: '#dc2626',
  HABITACION: '#7c3aed',
};

/**
 * Figura blanca dentro del pin según el tipo de inmueble. El color dice la operación y la figura el tipo,
 * así el mapa no depende solo del color (daltonismo).
 */
export type SimboloPin = 'casa' | 'cama' | 'tienda' | 'maletin' | 'lote' | 'punto';

/** Mismos trazos que mobile/src/components/mapa/mapa-html.ts. */
export const SIMBOLOS: Record<SimboloPin, string> = {
  casa: '<path d="M15 7.5 7.5 14H10v6.5h3.6v-4h2.8v4H20V14h2.5z" fill="#ffffff"/>',
  cama:
    '<path d="M8 10.5h2v5h11.2a1.3 1.3 0 0 1 1.3 1.3v4.7h-2v-2h-10.5v2H8z" fill="#ffffff"/>' +
    '<rect x="11" y="12.6" width="4.4" height="2.4" rx="1.1" fill="#ffffff"/>',
  // Toldo y fachada con puerta
  tienda:
    '<path d="M9 7.5h12l2 4.5H7z" fill="#ffffff"/>' +
    '<path d="M8.5 13.2h13V21h-13zM13.3 21v-4.6h3.4V21z" fill="#ffffff" fill-rule="evenodd"/>',
  // Maletín con asa
  maletin:
    '<path d="M12.6 10.2V8.6c0-.6.5-1.1 1.1-1.1h2.6c.6 0 1.1.5 1.1 1.1v1.6" fill="none" stroke="#ffffff" stroke-width="1.5"/>' +
    '<rect x="7.5" y="10.2" width="15" height="10.3" rx="1.6" fill="#ffffff"/>',
  // Bandera sobre el terreno
  lote:
    '<rect x="10.2" y="7.2" width="1.5" height="12" fill="#ffffff"/>' +
    '<path d="M11.7 7.4 19.5 10.4 11.7 13.4z" fill="#ffffff"/>' +
    '<path d="M6.5 21.2c2.5-1.7 5.4-2.5 8.5-2.5s6 .8 8.5 2.5z" fill="#ffffff"/>',
  punto: '<circle cx="15" cy="15" r="5.5" fill="#ffffff"/>',
};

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

/** Figura de cada opción del filtro de tipo del mapa, la misma de sus pines. */
export const SIMBOLO_GRUPO: Record<GrupoInmueble, SimboloPin> = {
  VIVIENDA: 'casa',
  LOCAL: 'tienda',
  OFICINA: 'maletin',
  LOTE: 'lote',
};

/** Crea un mapa de OpenStreetMap centrado en Armenia. */
export function crearMapa(contenedor: HTMLElement, opciones: L.MapOptions = {}): L.Map {
  const mapa = L.map(contenedor, {
    center: CENTRO_ARMENIA,
    zoom: 14,
    minZoom: 12,
    maxBounds: LIMITES_ARMENIA.pad(0.5),
    ...opciones,
  });
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(mapa);
  return mapa;
}

/**
 * Pin en forma de gota: azul para arriendo, rojo para venta, morado para habitaciones
 * y verde azulado para el formulario. Lleva dentro la figura del tipo de inmueble o un punto.
 */
export function iconoPin(color: string, grande = false, simbolo: SimboloPin = 'punto'): L.DivIcon {
  const [ancho, alto] = grande ? [40, 52] : [30, 40];
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 40" width="${ancho}" height="${alto}" aria-hidden="true">
      <path d="M15 1C7.3 1 1 7.2 1 14.9 1 25.3 15 39 15 39s14-13.7 14-24.1C29 7.2 22.7 1 15 1z"
            fill="${color}" stroke="#ffffff" stroke-width="2"/>
      ${SIMBOLOS[simbolo]}
    </svg>`;
  return L.divIcon({
    className: 'pin-mapa',
    html: svg,
    iconSize: [ancho, alto],
    iconAnchor: [ancho / 2, alto],
    popupAnchor: [0, -alto + 4],
  });
}
