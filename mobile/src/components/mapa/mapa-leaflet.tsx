import { ComponentType, Ref, useCallback, useRef } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { WebView } from 'react-native-webview';

import { MAPA_HTML } from './mapa-html';
import { MapaLeafletProps, usePuenteMapa } from './use-puente-mapa';

interface ControlWebView {
  injectJavaScript(script: string): void;
}

interface PropsWebView {
  ref?: Ref<ControlWebView>;
  originWhitelist?: string[];
  source: { html: string; baseUrl?: string };
  onMessage(evento: { nativeEvent: { data: string } }): void;
  javaScriptEnabled?: boolean;
  domStorageEnabled?: boolean;
  scrollEnabled?: boolean;
  nestedScrollEnabled?: boolean;
  setSupportMultipleWindows?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Los tipos publicados por react-native-webview 14 no son compatibles con React 19.3
 * (sus props se resuelven como "never"). Este adaptador declara solo las props que se usan;
 * el componente en tiempo de ejecución es el mismo.
 */
const WebViewTipado = WebView as unknown as ComponentType<PropsWebView>;

/** Mapa de OpenStreetMap (Leaflet) dentro de un WebView. Versión para Android e iOS. */
export function MapaLeaflet(props: MapaLeafletProps & { style?: StyleProp<ViewStyle> }) {
  const webView = useRef<ControlWebView>(null);

  const enviarCrudo = useCallback((m: object) => {
    const texto = JSON.stringify(JSON.stringify(m));
    webView.current?.injectJavaScript(`window.nestlyRecibir && window.nestlyRecibir(${texto}); true;`);
  }, []);

  const { recibir } = usePuenteMapa(props, enviarCrudo);

  return (
    <View style={[estilos.contenedor, props.style]}>
      <WebViewTipado
        ref={webView}
        originWhitelist={['*']}
        // La URL base da a las peticiones de mapas un "Referer", que exige el servidor de OpenStreetMap
        source={{ html: MAPA_HTML, baseUrl: 'http://localhost/' }}
        onMessage={(e) => recibir(e.nativeEvent.data)}
        javaScriptEnabled
        domStorageEnabled
        scrollEnabled={false}
        nestedScrollEnabled
        setSupportMultipleWindows={false}
        style={estilos.webview}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: { overflow: 'hidden', backgroundColor: '#e5e8ec' },
  webview: { flex: 1, backgroundColor: 'transparent' },
});
