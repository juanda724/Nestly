import * as L from 'leaflet';

import { Categoria } from '../core/modelos';

export const CENTRO_ARMENIA: L.LatLngTuple = [4.5339, -75.6811];

/** Mismo rectángulo que valida la API (nestly.zona en application.yml). */
export const LIMITES_ARMENIA = L.latLngBounds([4.47, -75.76], [4.6, -75.62]);

/** Iguales a --color-arriendo, --color-venta y --color-habitacion en styles.scss. */
export const COLOR_CATEGORIA: Record<Categoria, string> = {
  ARRIENDO: '#2563eb',
  VENTA: '#dc2626',
  HABITACION: '#7c3aed',
};

/** Figura blanca dentro del pin, para no depender solo del color (daltonismo). */
export type SimboloPin = 'casa' | 'cama' | 'punto';

const SIMBOLOS: Record<SimboloPin, string> = {
  casa: '<path d="M15 7.5 7.5 14H10v6.5h3.6v-4h2.8v4H20V14h2.5z" fill="#ffffff"/>',
  cama:
    '<path d="M8 10.5h2v5h11.2a1.3 1.3 0 0 1 1.3 1.3v4.7h-2v-2h-10.5v2H8z" fill="#ffffff"/>' +
    '<rect x="11" y="12.6" width="4.4" height="2.4" rx="1.1" fill="#ffffff"/>',
  punto: '<circle cx="15" cy="15" r="5.5" fill="#ffffff"/>',
};

export function simboloCategoria(categoria: Categoria): SimboloPin {
  return categoria === 'HABITACION' ? 'cama' : 'casa';
}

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
 * y verde azulado para el formulario. Lleva dentro una casa, una cama o un punto.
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
