import Ionicons from '@expo/vector-icons/Ionicons';
import { Href, router } from 'expo-router';
import { ComponentProps, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { confirmar } from '@/lib/confirmar';
import { iniciales } from '@/lib/formato';
import { useSesion } from '@/lib/sesion';
import { colores, radio, radioPequeno } from '@/lib/tema';

type NombreIcono = ComponentProps<typeof Ionicons>['name'];

/** Círculo con las iniciales del usuario (o un ícono sin sesión) que abre el menú de cuenta. */
export function MenuUsuario() {
  const { usuario, cerrarSesion } = useSesion();
  const [abierto, setAbierto] = useState(false);
  const insets = useSafeAreaInsets();

  const ir = (ruta: Href) => {
    setAbierto(false);
    router.push(ruta);
  };

  const salir = async () => {
    setAbierto(false);
    if (await confirmar('Cerrar sesión', '¿Quieres cerrar la sesión en este dispositivo?', 'Cerrar sesión')) {
      await cerrarSesion();
      if (router.canDismiss()) {
        router.dismissAll(); // vuelve al mapa
      }
    }
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={usuario ? `Menú de ${usuario.nombre}` : 'Menú de cuenta'}
        accessibilityState={{ expanded: abierto }}
        hitSlop={6}
        onPress={() => setAbierto(true)}
        style={({ pressed }) => [estilos.avatar, !usuario && estilos.invitado, pressed && estilos.presionado]}>
        {usuario ? (
          <Text style={estilos.iniciales}>{iniciales(usuario.nombre)}</Text>
        ) : (
          <Ionicons name="person" size={20} color={colores.textoSuave} />
        )}
      </Pressable>

      <Modal visible={abierto} transparent animationType="fade" onRequestClose={() => setAbierto(false)}>
        <Pressable style={estilos.fondo} onPress={() => setAbierto(false)} accessibilityLabel="Cerrar menú">
          {/* Pressable sin acción: evita que tocar el recuadro cierre el menú */}
          <Pressable style={[estilos.desplegable, { top: insets.top + 56 }]} onPress={() => {}} accessibilityRole="menu">
            {usuario ? (
              <>
                <View style={estilos.cabecera}>
                  <View style={[estilos.avatar, estilos.avatarPequeno]}>
                    <Text style={[estilos.iniciales, estilos.inicialesPequenas]}>{iniciales(usuario.nombre)}</Text>
                  </View>
                  <View style={estilos.textos}>
                    <Text style={estilos.nombre} numberOfLines={1}>
                      {usuario.nombre}
                    </Text>
                    <Text style={estilos.correo} numberOfLines={1}>
                      {usuario.email}
                    </Text>
                  </View>
                </View>
                <View style={estilos.separador} />
                <Opcion icono="person-outline" texto="Mi perfil" onPress={() => ir('/perfil')} />
                <Opcion icono="home-outline" texto="Mis publicaciones" onPress={() => ir('/mis-publicaciones')} />
                <Opcion icono="add-circle-outline" texto="Publicar inmueble" onPress={() => ir('/publicar')} />
                <View style={estilos.separador} />
                <Opcion icono="log-out-outline" texto="Cerrar sesión" onPress={salir} />
              </>
            ) : (
              <>
                <Opcion icono="log-in-outline" texto="Iniciar sesión" onPress={() => ir('/ingresar')} />
                <Opcion icono="person-add-outline" texto="Registrarse" onPress={() => ir('/registro')} />
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

function Opcion({ icono, texto, onPress }: { icono: NombreIcono; texto: string; onPress(): void }) {
  return (
    <Pressable
      accessibilityRole="menuitem"
      onPress={onPress}
      style={({ pressed }) => [estilos.opcion, pressed && estilos.opcionPresionada]}>
      <Ionicons name={icono} size={20} color={colores.textoSuave} />
      <Text style={estilos.textoOpcion}>{texto}</Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colores.primario,
  },
  invitado: { backgroundColor: '#e5e8ec' },
  presionado: { opacity: 0.8 },
  iniciales: { color: '#fff', fontWeight: '700', fontSize: 15 },
  avatarPequeno: { width: 36, height: 36, borderRadius: 18 },
  inicialesPequenas: { fontSize: 13 },
  fondo: { flex: 1, backgroundColor: 'rgba(0,0,0,0.15)' },
  desplegable: {
    position: 'absolute',
    right: 12,
    width: 260,
    padding: 6,
    borderRadius: radio,
    borderWidth: 1,
    borderColor: colores.borde,
    backgroundColor: colores.superficie,
    shadowColor: '#101828',
    shadowOpacity: 0.16,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 8 },
  textos: { flex: 1 },
  nombre: { fontSize: 15, fontWeight: '700', color: colores.texto },
  correo: { fontSize: 13, color: colores.textoSuave },
  separador: { height: 1, marginVertical: 4, backgroundColor: colores.borde },
  opcion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 46,
    paddingHorizontal: 10,
    borderRadius: radioPequeno,
  },
  opcionPresionada: { backgroundColor: '#eef0f3' },
  textoOpcion: { fontSize: 16, color: colores.texto },
});
