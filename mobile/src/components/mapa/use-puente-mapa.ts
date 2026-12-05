import { Ref, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef } from 'react';

import { SimboloPin } from '@/lib/tema';

/** Pin que se pinta en el mapa. */
export interface PinMapa {
  id: number;
  lat: number;
  lng: number;
  color: string;
  /** Figura blanca dentro del pin (por defecto, un punto). */
  simbolo?: SimboloPin;
  titulo?: string;
}

/** Métodos que se pueden llamar desde la pantalla. */
export interface MapaControl {
  /** Pone (o mueve) el pin editable y centra el mapa en él. */
  ponerPin(lat: number, lng: number): void;
  centrar(lat: number, lng: number, zoom?: number): void;
}

export interface MapaLeafletProps {
  ref?: Ref<MapaControl>;
  pines?: PinMapa[];
  /** Ajusta la vista para mostrar todos los pines cada vez que cambian. */
  ajustar?: boolean;
  seleccionado?: number | null;
  /** Modo formulario: tocar el mapa pone un pin arrastrable. */
  editable?: boolean;
  /** Posición inicial del mapa (por ejemplo, para el detalle). */
  centro?: { lat: number; lng: number; zoom?: number };
  onPinTocado?(id: number): void;
  onMapaTocado?(): void;
  /** deUsuario: la persona tocó el mapa o arrastró el pin (no fue el código al cargar datos). */
  onUbicacion?(lat: number, lng: number, deUsuario: boolean): void;
  onFueraDeZona?(): void;
}

type Mensaje = { tipo: string; [clave: string]: unknown };

/**
 * Lógica común del mapa: guarda los mensajes hasta que la página de Leaflet esté lista,
 * traduce los cambios de props a mensajes y reparte los eventos que llegan del mapa.
 */
export function usePuenteMapa(props: MapaLeafletProps, enviarCrudo: (m: Mensaje) => void) {
  const listo = useRef(false);
  const pendientes = useRef<Mensaje[]>([]);
  const manejadores = useRef(props);
  useLayoutEffect(() => {
    manejadores.current = props;
  });

  const enviar = useCallback(
    (m: Mensaje) => {
      if (listo.current) {
        enviarCrudo(m);
      } else {
        pendientes.current.push(m);
      }
    },
    [enviarCrudo],
  );

  useImperativeHandle(
    props.ref,
    () => ({
      ponerPin: (lat, lng) => enviar({ tipo: 'ponerPin', lat, lng }),
      centrar: (lat, lng, zoom) => enviar({ tipo: 'centrar', lat, lng, zoom }),
    }),
    [enviar],
  );

  const { pines, ajustar, seleccionado, editable, centro } = props;

  useEffect(() => {
    if (editable) enviar({ tipo: 'editable' });
  }, [editable, enviar]);

  useEffect(() => {
    if (centro) enviar({ tipo: 'centrar', lat: centro.lat, lng: centro.lng, zoom: centro.zoom });
  }, [centro?.lat, centro?.lng, centro?.zoom, enviar]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (pines) enviar({ tipo: 'pines', pines, ajustar: ajustar ?? false });
  }, [pines, ajustar, enviar]);

  useEffect(() => {
    enviar({ tipo: 'seleccionar', id: seleccionado ?? null, centrar: true });
  }, [seleccionado, enviar]);

  /** Procesa un mensaje (texto JSON) que llega desde la página del mapa. */
  const recibir = useCallback(
    (texto: string) => {
      let m: Mensaje;
      try {
        m = JSON.parse(texto) as Mensaje;
      } catch {
        return;
      }
      const h = manejadores.current;
      switch (m.tipo) {
        case 'listo':
          listo.current = true;
          pendientes.current.splice(0).forEach(enviarCrudo);
          break;
        case 'pinTocado':
          h.onPinTocado?.(m.id as number);
          break;
        case 'mapaTocado':
          h.onMapaTocado?.();
          break;
        case 'ubicacion':
          h.onUbicacion?.(m.lat as number, m.lng as number, m.deUsuario === true);
          break;
        case 'fueraDeZona':
          h.onFueraDeZona?.();
          break;
      }
    },
    [enviarCrudo],
  );

  return { recibir };
}
