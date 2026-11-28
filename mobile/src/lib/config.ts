import Constants from 'expo-constants';
import { Platform } from 'react-native';

const PUERTO_API = 8080;

/**
 * URL base de la API.
 * - Si existe EXPO_PUBLIC_API_URL, se usa esa.
 * - En el celular con Expo Go, "localhost" sería el propio celular, así que se usa la IP del
 *   computador que ejecuta `expo start` (la misma que aparece en el código QR).
 * - En el navegador se usa localhost.
 */
function calcularApiUrl(): string {
  const configurada = process.env.EXPO_PUBLIC_API_URL;
  if (configurada) {
    return configurada.replace(/\/$/, '');
  }
  if (Platform.OS !== 'web') {
    const host = Constants.expoConfig?.hostUri?.split(':')[0];
    if (host) {
      return `http://${host}:${PUERTO_API}`;
    }
  }
  return `http://localhost:${PUERTO_API}`;
}

export const API_URL = calcularApiUrl();
