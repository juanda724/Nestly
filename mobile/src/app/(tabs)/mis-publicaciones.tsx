import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { RequiereSesion } from '@/components/requiere-sesion';
import { TarjetaPublicacion } from '@/components/tarjeta-publicacion';
import { Alerta, Boton, Cargando, Panel, TextoSuave } from '@/components/ui';
import { api, mensajeDe } from '@/lib/api';
import { confirmar } from '@/lib/confirmar';
import { ETIQUETA_INMUEBLE } from '@/lib/formato';
import { PublicacionResumen } from '@/lib/modelos';
import { useSesion } from '@/lib/sesion';

export default function PantallaMisPublicaciones() {
  const { autenticado } = useSesion();
  if (!autenticado) {
    return (
      <RequiereSesion titulo="Mis publicaciones" mensaje="Ingresa para ver y administrar los inmuebles que publicaste." />
    );
  }
  return <ListaPropia />;
}

function ListaPropia() {
  const [publicaciones, setPublicaciones] = useState<PublicacionResumen[] | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retirando, setRetirando] = useState<number | null>(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      setPublicaciones(await api.misPublicaciones());
    } catch (e) {
      setError(mensajeDe(e));
    } finally {
      setCargando(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar]),
  );

  const retirar = async (p: PublicacionResumen) => {
    const verbo = p.tipoOperacion === 'ARRIENDO' ? 'arrendó' : 'vendió';
    const ok = await confirmar(
      `¿Ya se ${verbo}?`,
      `El ${ETIQUETA_INMUEBLE[p.tipoInmueble].toLowerCase()} de ${p.barrio} se eliminará del mapa y no se podrá recuperar.`,
      'Retirar',
    );
    if (!ok) return;
    setRetirando(p.id);
    try {
      await api.eliminarPublicacion(p.id);
      setPublicaciones((lista) => lista?.filter((x) => x.id !== p.id) ?? null);
    } catch (e) {
      setError(mensajeDe(e));
    } finally {
      setRetirando(null);
    }
  };

  if (publicaciones === null && cargando) {
    return <Cargando texto="Cargando publicaciones..." />;
  }

  const abrir = (id: number) => router.push({ pathname: '/publicacion/[id]', params: { id: String(id) } });

  return (
    <FlatList
      data={publicaciones ?? []}
      keyExtractor={(p) => String(p.id)}
      contentContainerStyle={estilos.lista}
      refreshing={cargando}
      onRefresh={cargar}
      ListHeaderComponent={error ? <Alerta tipo="error">{error}</Alerta> : undefined}
      ListEmptyComponent={
        <Panel>
          <TextoSuave>Todavía no has publicado ningún inmueble.</TextoSuave>
          <Boton titulo="Publicar el primero" onPress={() => router.navigate('/publicar')} />
        </Panel>
      }
      renderItem={({ item }) => (
        <TarjetaPublicacion
          publicacion={item}
          onPress={() => abrir(item.id)}
          acciones={
            <View style={estilos.acciones}>
              <Boton
                titulo="Editar"
                variante="secundario"
                pequeno
                onPress={() =>
                  router.push({ pathname: '/publicacion/[id]/editar', params: { id: String(item.id) } })
                }
              />
              <Boton
                titulo={`Ya se ${item.tipoOperacion === 'ARRIENDO' ? 'arrendó' : 'vendió'}: retirar`}
                variante="peligro"
                pequeno
                cargando={retirando === item.id}
                onPress={() => retirar(item)}
              />
            </View>
          }
        />
      )}
    />
  );
}

const estilos = StyleSheet.create({
  lista: { padding: 12, gap: 10 },
  acciones: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
