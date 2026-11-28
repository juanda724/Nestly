import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';

import { MenuUsuario } from '@/components/menu-usuario';
import { ProveedorSesion, useSesion } from '@/lib/sesion';
import { colores } from '@/lib/tema';

SplashScreen.preventAutoHideAsync();

function MenuEnEncabezado() {
  return (
    <View style={{ marginRight: 4 }}>
      <MenuUsuario />
    </View>
  );
}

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
        headerRight: MenuEnEncabezado,
        contentStyle: { backgroundColor: colores.fondo },
      }}>
      {/* El mapa tiene su propia barra superior, con el menú de usuario incluido */}
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="publicar" options={{ title: 'Publicar inmueble' }} />
      <Stack.Screen name="mis-publicaciones" options={{ title: 'Mis publicaciones' }} />
      <Stack.Screen name="perfil" options={{ title: 'Mi perfil' }} />
      <Stack.Screen name="publicacion/[id]/index" options={{ title: 'Detalle del inmueble' }} />
      <Stack.Screen name="publicacion/[id]/editar" options={{ title: 'Editar publicación' }} />
      <Stack.Screen name="ingresar" options={{ title: 'Ingresar', presentation: 'modal', headerRight: () => null }} />
      <Stack.Screen name="registro" options={{ title: 'Crear cuenta', presentation: 'modal', headerRight: () => null }} />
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
