import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { RequiereSesion } from '@/components/requiere-sesion';
import { TarjetaPublicacion } from '@/components/tarjeta-publicacion';
import { Alerta, Boton, Cargando, Panel, TextoSuave, Vigencia } from '@/components/ui';
import { api, mensajeDe } from '@/lib/api';
import { confirmar } from '@/lib/confirmar';
import { inmuebleConArticulo } from '@/lib/formato';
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
  const [renovando, setRenovando] = useState<number | null>(null);

  const renovar = async (p: PublicacionResumen) => {
    setRenovando(p.id);
    setError(null);
    try {
      const d = await api.renovarPublicacion(p.id);
      setPublicaciones(
        (lista) =>
          lista?.map((x) =>
            x.id === p.id ? { ...x, venceEn: d.venceEn, vencida: d.vencida, porVencer: d.porVencer } : x,
          ) ?? null,
      );
    } catch (e) {
      setError(mensajeDe(e));
    } finally {
      setRenovando(null);
    }
  };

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
      `${mayuscula(inmuebleConArticulo(p.tipoInmueble))} de ${p.barrio} se eliminará del mapa y no se podrá recuperar.`,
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
  const pendientes = (publicaciones ?? []).filter((p) => p.vencida || p.porVencer).length;

  return (
    <FlatList
      // Primero las vencidas, luego las que están por vencer y después el resto (sort es estable)
      data={[...(publicaciones ?? [])].sort((a, b) => prioridad(a) - prioridad(b))}
      keyExtractor={(p) => String(p.id)}
      contentContainerStyle={estilos.lista}
      refreshing={cargando}
      onRefresh={cargar}
      ListHeaderComponent={
        error || pendientes > 0 ? (
          <View style={estilos.cabecera}>
            {error && <Alerta tipo="error">{error}</Alerta>}
            {pendientes > 0 && (
              <Alerta tipo="aviso">
                {pendientes === 1
                  ? 'Una publicación venció o está por vencer.'
                  : `${pendientes} publicaciones vencieron o están por vencer.`}{' '}
                Las publicaciones duran 60 días; renuévalas si el inmueble sigue disponible.
              </Alerta>
            )}
          </View>
        ) : undefined
      }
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
              <View style={estilos.lineaCompleta}>
                <Vigencia publicacion={item} />
              </View>
              {(item.vencida || item.porVencer) && (
                <Boton
                  titulo="Renovar 60 días"
                  pequeno
                  cargando={renovando === item.id}
                  onPress={() => renovar(item)}
                />
              )}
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

/** "la casa" → "La casa" */
function mayuscula(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function prioridad(p: PublicacionResumen): number {
  return p.vencida ? 0 : p.porVencer ? 1 : 2;
}

const estilos = StyleSheet.create({
  lista: { padding: 12, gap: 10 },
  // width 100%: sin esto la fila no sabe cuánto mide y los botones se salen en vez de bajar de línea
  acciones: { width: '100%', flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  cabecera: { gap: 8 },
  lineaCompleta: { width: '100%' },
});
