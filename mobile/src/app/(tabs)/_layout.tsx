import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import { ComponentProps } from 'react';
import { ColorValue } from 'react-native';

import { colores } from '@/lib/tema';

type NombreIcono = ComponentProps<typeof Ionicons>['name'];

function icono(activo: NombreIcono, inactivo: NombreIcono) {
  function IconoPestana({ color, focused, size }: { color: ColorValue; focused: boolean; size: number }) {
    return <Ionicons name={focused ? activo : inactivo} color={color as string} size={size} />;
  }
  return IconoPestana;
}

export default function PestanasLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colores.primario,
        tabBarInactiveTintColor: colores.textoSuave,
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
        headerTitleStyle: { color: colores.texto, fontWeight: '700' },
        sceneStyle: { backgroundColor: colores.fondo },
      }}>
      <Tabs.Screen
        name="index"
        options={{ title: 'Mapa', headerShown: false, tabBarIcon: icono('map', 'map-outline') }}
      />
      <Tabs.Screen
        name="publicar"
        options={{ title: 'Publicar', headerTitle: 'Publicar inmueble', tabBarIcon: icono('add-circle', 'add-circle-outline') }}
      />
      <Tabs.Screen
        name="mis-publicaciones"
        options={{
          title: 'Mis publicaciones',
          tabBarLabel: 'Mis avisos', // "Mis publicaciones" no cabe en la barra de un celular pequeño
          tabBarIcon: icono('albums', 'albums-outline'),
        }}
      />
      <Tabs.Screen
        name="perfil"
        options={{ title: 'Perfil', headerTitle: 'Mi perfil', tabBarIcon: icono('person-circle', 'person-circle-outline') }}
      />
    </Tabs>
  );
}
