import { Alert, Platform } from 'react-native';

/** Pregunta de confirmación que funciona igual en el celular y en el navegador. */
export function confirmar(titulo: string, mensaje: string, textoAceptar: string): Promise<boolean> {
  if (Platform.OS === 'web') {
    return Promise.resolve(window.confirm(`${titulo}\n\n${mensaje}`));
  }
  return new Promise((resolver) => {
    Alert.alert(titulo, mensaje, [
      { text: 'Cancelar', style: 'cancel', onPress: () => resolver(false) },
      { text: textoAceptar, style: 'destructive', onPress: () => resolver(true) },
    ]);
  });
}
