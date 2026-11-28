import { useCallback, useEffect, useRef } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { MAPA_HTML } from './mapa-html';
import { MapaLeafletProps, usePuenteMapa } from './use-puente-mapa';

/** Versión para navegador: la misma página de Leaflet dentro de un iframe. */
export function MapaLeaflet(props: MapaLeafletProps & { style?: StyleProp<ViewStyle> }) {
  const iframe = useRef<HTMLIFrameElement>(null);

  const enviarCrudo = useCallback((m: object) => {
    iframe.current?.contentWindow?.postMessage(JSON.stringify(m), '*');
  }, []);

  const { recibir } = usePuenteMapa(props, enviarCrudo);

  useEffect(() => {
    const escuchar = (e: MessageEvent) => {
      if (e.source === iframe.current?.contentWindow && typeof e.data === 'string') {
        recibir(e.data);
      }
    };
    window.addEventListener('message', escuchar);
    return () => window.removeEventListener('message', escuchar);
  }, [recibir]);

  return (
    <View style={[estilos.contenedor, props.style]}>
      <iframe ref={iframe} srcDoc={MAPA_HTML} title="Mapa" style={{ border: 0, width: '100%', height: '100%' }} />
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: { overflow: 'hidden', backgroundColor: '#e5e8ec' },
});
