import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Boton, Panel, Subtitulo, TextoSuave } from './ui';

/** Se muestra en las pestañas que necesitan una cuenta cuando no hay sesión iniciada. */
export function RequiereSesion({ titulo, mensaje }: { titulo: string; mensaje: string }) {
  return (
    <View style={estilos.contenedor}>
      <Panel>
        <Subtitulo>{titulo}</Subtitulo>
        <TextoSuave>{mensaje}</TextoSuave>
        <Boton titulo="Ingresar" onPress={() => router.push('/ingresar')} />
        <Boton titulo="Crear una cuenta" variante="secundario" onPress={() => router.push('/registro')} />
      </Panel>
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: { padding: 16 },
});
