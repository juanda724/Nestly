import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { ProveedorSesion, useSesion } from '@/lib/sesion';
import { colores } from '@/lib/tema';

SplashScreen.preventAutoHideAsync();

function Navegacion() {
  const { iniciando } = useSesion();

  useEffect(() => {
    if (!iniciando) {
      SplashScreen.hideAsync();
    }
  }, [iniciando]);

  if (iniciando) {
    return null;
  }

  return (
    <Stack
      screenOptions={{
        headerTintColor: colores.primario,
        headerTitleStyle: { color: colores.texto, fontWeight: '700' },
        headerBackTitle: 'Atrás',
        contentStyle: { backgroundColor: colores.fondo },
      }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="publicacion/[id]/index" options={{ title: 'Detalle del inmueble' }} />
      <Stack.Screen name="publicacion/[id]/editar" options={{ title: 'Editar publicación' }} />
      <Stack.Screen name="ingresar" options={{ title: 'Ingresar', presentation: 'modal' }} />
      <Stack.Screen name="registro" options={{ title: 'Crear cuenta', presentation: 'modal' }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <ProveedorSesion>
      <Navegacion />
      <StatusBar style="dark" />
    </ProveedorSesion>
  );
}
