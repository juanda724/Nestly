import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/**
 * Guarda datos de la sesión de forma segura: en el llavero del celular (SecureStore)
 * o en localStorage cuando la app corre en el navegador.
 */
export const almacenamiento = {
  async leer(clave: string): Promise<string | null> {
    if (Platform.OS === 'web') {
      return localStorage.getItem(clave);
    }
    return SecureStore.getItemAsync(clave);
  },

  async guardar(clave: string, valor: string): Promise<void> {
    if (Platform.OS === 'web') {
      localStorage.setItem(clave, valor);
      return;
    }
    await SecureStore.setItemAsync(clave, valor);
  },

  async borrar(clave: string): Promise<void> {
    if (Platform.OS === 'web') {
      localStorage.removeItem(clave);
      return;
    }
    await SecureStore.deleteItemAsync(clave);
  },
};
