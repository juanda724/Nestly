import * as L from 'leaflet';

import { TipoOperacion } from '../core/modelos';

export const CENTRO_ARMENIA: L.LatLngTuple = [4.5339, -75.6811];

/** Mismo rectángulo que valida la API (nestly.zona en application.yml). */
export const LIMITES_ARMENIA = L.latLngBounds([4.47, -75.76], [4.6, -75.62]);

export const COLOR_OPERACION: Record<TipoOperacion, string> = {
  ARRIENDO: '#2563eb',
  VENTA: '#dc2626',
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

/** Pin en forma de gota: azul para arriendo, rojo para venta, verde azulado para el formulario. */
export function iconoPin(color: string, grande = false): L.DivIcon {
  const [ancho, alto] = grande ? [40, 52] : [30, 40];
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 40" width="${ancho}" height="${alto}" aria-hidden="true">
      <path d="M15 1C7.3 1 1 7.2 1 14.9 1 25.3 15 39 15 39s14-13.7 14-24.1C29 7.2 22.7 1 15 1z"
            fill="${color}" stroke="#ffffff" stroke-width="2"/>
      <circle cx="15" cy="15" r="5.5" fill="#ffffff"/>
    </svg>`;
  return L.divIcon({
    className: 'pin-mapa',
    html: svg,
    iconSize: [ancho, alto],
    iconAnchor: [ancho / 2, alto],
    popupAnchor: [0, -alto + 4],
  });
}
