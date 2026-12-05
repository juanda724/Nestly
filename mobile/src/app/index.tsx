import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FiltroTipo } from '@/components/filtro-tipo';
import { MapaLeaflet } from '@/components/mapa/mapa-leaflet';
import { MenuUsuario } from '@/components/menu-usuario';
import { PinMapa } from '@/components/mapa/use-puente-mapa';
import { TarjetaPublicacion } from '@/components/tarjeta-publicacion';
import { Alerta, Boton, Cargando } from '@/components/ui';
import { api, mensajeDe } from '@/lib/api';
import { ETIQUETA_INMUEBLE } from '@/lib/formato';
import { Categoria, GrupoInmueble, PublicacionResumen } from '@/lib/modelos';
import { COLOR_CATEGORIA, colores, simboloInmueble } from '@/lib/tema';

const FILTROS: { valor: Categoria | null; texto: string; color?: string }[] = [
  { valor: null, texto: 'Todos' },
  { valor: 'ARRIENDO', texto: 'Arriendo', color: colores.arriendo },
  { valor: 'VENTA', texto: 'Venta', color: colores.venta },
  { valor: 'HABITACION', texto: 'Habitaciones', color: colores.habitacion },
];

/** "Apartamento en arriendo, Centro" o "Lote en venta, Centro". */
function titulo(p: PublicacionResumen): string {
  const operacion = p.tipoOperacion === 'ARRIENDO' ? 'en arriendo' : 'en venta';
  return `${ETIQUETA_INMUEBLE[p.tipoInmueble]} ${operacion}, ${p.barrio}`;
}

export default function PantallaMapa() {
  const insets = useSafeAreaInsets();
  const angosto = useWindowDimensions().width < 400;
  const [filtro, setFiltro] = useState<Categoria | null>(null);
  // Segundo filtro; no aplica a las habitaciones, que ya son un solo tipo
  const [grupo, setGrupo] = useState<GrupoInmueble | null>(null);
  const [vista, setVista] = useState<'mapa' | 'lista'>('mapa');
  const [publicaciones, setPublicaciones] = useState<PublicacionResumen[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [seleccionada, setSeleccionada] = useState<number | null>(null);
  const solicitud = useRef(0);

  const cargar = useCallback(async (categoria: Categoria | null, tipo: GrupoInmueble | null) => {
    const numero = ++solicitud.current; // descarta respuestas viejas si el filtro cambia rápido
    setCargando(true);
    setError(null);
    try {
      const lista = await api.listarPublicaciones(categoria, tipo);
      if (numero === solicitud.current) {
        setPublicaciones(lista);
        setSeleccionada((actual) => (lista.some((p) => p.id === actual) ? actual : null));
      }
    } catch (e) {
      if (numero === solicitud.current) setError(mensajeDe(e));
    } finally {
      if (numero === solicitud.current) setCargando(false);
    }
  }, []);

  // Se recarga cada vez que se vuelve a esta pestaña (por ejemplo, después de publicar)
  useFocusEffect(
    useCallback(() => {
      cargar(filtro, grupo);
    }, [cargar, filtro, grupo]),
  );

  const cambiarFiltro = (valor: Categoria | null) => {
    setFiltro(valor);
    if (valor === 'HABITACION') setGrupo(null); // el desplegable de tipos se oculta con las habitaciones
  };

  const pines = useMemo<PinMapa[]>(
    () =>
      publicaciones.map((p) => ({
        id: p.id,
        lat: p.latitud,
        lng: p.longitud,
        color: COLOR_CATEGORIA[p.categoria],
        simbolo: simboloInmueble(p.tipoInmueble),
        titulo: titulo(p),
      })),
    [publicaciones],
  );

  const elegida = publicaciones.find((p) => p.id === seleccionada) ?? null;
  const abrir = (id: number) => router.push({ pathname: '/publicacion/[id]', params: { id: String(id) } });

  return (
    <View style={estilos.pantalla}>
      <View style={[estilos.barra, { paddingTop: insets.top + 8 }]}>
        <View style={estilos.encabezado}>
          <Text style={estilos.marca}>Nestly</Text>
          <View style={estilos.accionesBarra}>
            {/* En celulares angostos el cambio de vista queda solo con ícono para que quepa "Publicar" */}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={vista === 'mapa' ? 'Ver lista' : 'Ver mapa'}
              onPress={() => setVista(vista === 'mapa' ? 'lista' : 'mapa')}
              style={[estilos.cambioVista, angosto && estilos.soloIcono]}>
              <Ionicons name={vista === 'mapa' ? 'list' : 'map'} size={18} color={colores.primarioOscuro} />
              {!angosto && (
                <Text style={estilos.textoCambioVista}>{vista === 'mapa' ? 'Ver lista' : 'Ver mapa'}</Text>
              )}
            </Pressable>
            {/* Sin sesión, la pantalla de publicar invita a ingresar o crear una cuenta */}
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/publicar')}
              style={({ pressed }) => [estilos.publicar, pressed && estilos.presionado]}>
              <Ionicons name="add" size={18} color="#fff" />
              <Text style={estilos.textoPublicar}>Publicar</Text>
            </Pressable>
            <MenuUsuario />
          </View>
        </View>
        {/* Con cuatro filtros, en celulares angostos la fila se desliza hacia los lados */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={estilos.filtros}
          accessibilityRole="radiogroup"
          accessibilityLabel="Filtrar por tipo de oferta">
          {FILTROS.map((f) => {
            const activo = filtro === f.valor;
            return (
              <Pressable
                key={f.texto}
                accessibilityRole="radio"
                accessibilityState={{ checked: activo }}
                onPress={() => cambiarFiltro(f.valor)}
                style={[estilos.chip, activo && estilos.chipActivo]}>
                {f.color && <View style={[estilos.punto, { backgroundColor: f.color }]} />}
                <Text style={[estilos.textoChip, activo && estilos.textoChipActivo]}>{f.texto}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
        {filtro !== 'HABITACION' && <FiltroTipo valor={grupo} onCambio={setGrupo} />}
      </View>

      {error && (
        <View style={estilos.error}>
          <Alerta tipo="error">{error}</Alerta>
          <Boton titulo="Reintentar" variante="secundario" pequeno onPress={() => cargar(filtro, grupo)} />
        </View>
      )}

      {vista === 'mapa' ? (
        <View style={estilos.contenido}>
          <MapaLeaflet
            style={StyleSheet.absoluteFill}
            pines={pines}
            ajustar
            seleccionado={seleccionada}
            onPinTocado={setSeleccionada}
            onMapaTocado={() => setSeleccionada(null)}
          />
          {cargando && (
            <View style={estilos.indicador}>
              <Text style={estilos.textoIndicador}>Cargando inmuebles...</Text>
            </View>
          )}
          {!cargando && !error && publicaciones.length === 0 && (
            <View style={estilos.indicador}>
              <Text style={estilos.textoIndicador}>Por ahora no hay inmuebles con este filtro.</Text>
            </View>
          )}
          {elegida && (
            <View style={estilos.tarjetaFlotante}>
              <TarjetaPublicacion
                publicacion={elegida}
                onPress={() => abrir(elegida.id)}
                acciones={
                  <>
                    <Boton titulo="Ver detalle" pequeno onPress={() => abrir(elegida.id)} style={estilos.flex} />
                    <Boton
                      titulo="Cerrar"
                      variante="secundario"
                      pequeno
                      onPress={() => setSeleccionada(null)}
                    />
                  </>
                }
              />
            </View>
          )}
        </View>
      ) : cargando && publicaciones.length === 0 ? (
        <Cargando texto="Cargando inmuebles..." />
      ) : (
        <FlatList
          data={publicaciones}
          keyExtractor={(p) => String(p.id)}
          contentContainerStyle={estilos.lista}
          refreshing={cargando}
          onRefresh={() => cargar(filtro, grupo)}
          ListHeaderComponent={
            <Text style={estilos.conteo}>
              {publicaciones.length} {publicaciones.length === 1 ? 'inmueble disponible' : 'inmuebles disponibles'}
            </Text>
          }
          ListEmptyComponent={<Text style={estilos.vacio}>Por ahora no hay inmuebles con este filtro.</Text>}
          renderItem={({ item }) => <TarjetaPublicacion publicacion={item} onPress={() => abrir(item.id)} />}
        />
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  barra: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 10,
    backgroundColor: colores.superficie,
    borderBottomWidth: 1,
    borderBottomColor: colores.borde,
  },
  encabezado: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  marca: { fontSize: 24, fontWeight: '800', color: colores.texto },
  accionesBarra: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  soloIcono: { width: 40, paddingHorizontal: 0, justifyContent: 'center' },
  publicar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 40,
    paddingLeft: 10,
    paddingRight: 14,
    borderRadius: 999,
    backgroundColor: colores.primario,
  },
  textoPublicar: { color: '#fff', fontWeight: '700' },
  presionado: { opacity: 0.8 },
  cambioVista: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: colores.primarioSuave,
  },
  textoCambioVista: { fontWeight: '700', color: colores.primarioOscuro },
  filtros: { flexDirection: 'row', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colores.borde,
    backgroundColor: colores.superficie,
  },
  chipActivo: { borderColor: colores.primario, backgroundColor: colores.primarioSuave },
  textoChip: { fontWeight: '600', color: colores.texto },
  textoChipActivo: { color: colores.primarioOscuro },
  punto: { width: 10, height: 10, borderRadius: 5 },
  error: { padding: 12, gap: 8 },
  contenido: { flex: 1 },
  indicador: {
    position: 'absolute',
    top: 12,
    alignSelf: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(31, 41, 55, 0.85)',
  },
  textoIndicador: { color: '#fff', fontWeight: '600' },
  tarjetaFlotante: { position: 'absolute', left: 12, right: 12, bottom: 12 },
  flex: { flex: 1 },
  lista: { padding: 12, gap: 10 },
  conteo: { fontWeight: '600', color: colores.textoSuave, marginBottom: 2 },
  vacio: { textAlign: 'center', color: colores.textoSuave, padding: 24 },
});
