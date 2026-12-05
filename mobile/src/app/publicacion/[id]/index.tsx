import { Image } from 'expo-image';
import { Stack, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  FlatList,
  Linking,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import { MapaLeaflet } from '@/components/mapa/mapa-leaflet';
import { Alerta, Boton, Cargando, EtiquetaCategoria, Panel, Subtitulo, TextoSuave, Vigencia } from '@/components/ui';
import { api, mensajeDe } from '@/lib/api';
import { confirmar } from '@/lib/confirmar';
import {
  ETIQUETA_INMUEBLE,
  ETIQUETA_QUIEN_VIVE,
  enlaceCorreo,
  enlaceWhatsapp,
  esViviendaCompleta,
  etiquetaConjunto,
  fechaPublicacion,
  metros,
  precio,
  urlFoto,
} from '@/lib/formato';
import { PublicacionDetalle } from '@/lib/modelos';
import { useSesion } from '@/lib/sesion';
import { COLOR_CATEGORIA, colores, radioPequeno, simboloInmueble } from '@/lib/tema';

export default function PantallaDetalle() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const sesion = useSesion();
  const { width } = useWindowDimensions();

  const [p, setP] = useState<PublicacionDetalle | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [foto, setFoto] = useState(0);
  const [retirando, setRetirando] = useState(false);
  const [renovando, setRenovando] = useState(false);
  const [scrollActivo, setScrollActivo] = useState(true);

  // Se recarga al volver de "Editar"
  useFocusEffect(
    useCallback(() => {
      let activo = true;
      api
        .obtenerPublicacion(Number(id))
        .then((datos) => activo && setP(datos))
        .catch((e) => activo && setError(mensajeDe(e)))
        .finally(() => activo && setCargando(false));
      return () => {
        activo = false;
      };
    }, [id]),
  );

  if (cargando) {
    return <Cargando texto="Cargando inmueble..." />;
  }
  if (!p) {
    return (
      <View style={estilos.contenido}>
        <Alerta tipo="error">{error ?? 'No se encontró el inmueble.'}</Alerta>
        <Boton titulo="Volver al mapa" onPress={() => router.navigate('/')} />
      </View>
    );
  }

  const esPropia = sesion.usuario?.id === p.propietarioId;
  const puedeModificar = sesion.puedeModificar(p.propietarioId);
  const verbo = p.tipoOperacion === 'ARRIENDO' ? 'arrendó' : 'vendió';
  const anchoFoto = Math.min(width, 900);
  const correo = enlaceCorreo(p);

  const alDeslizar = (e: NativeSyntheticEvent<NativeScrollEvent>) =>
    setFoto(Math.round(e.nativeEvent.contentOffset.x / anchoFoto));

  const renovar = async () => {
    setRenovando(true);
    setError(null);
    try {
      setP(await api.renovarPublicacion(p.id));
    } catch (e) {
      setError(mensajeDe(e));
    } finally {
      setRenovando(false);
    }
  };

  const retirar = async () => {
    const ok = await confirmar(
      esPropia ? `¿Ya se ${verbo}?` : 'Eliminar publicación',
      esPropia
        ? 'La publicación se eliminará del mapa y no se podrá recuperar.'
        : 'Se eliminará la publicación de otro usuario. Esta acción no se puede deshacer.',
      esPropia ? 'Retirar' : 'Eliminar',
    );
    if (!ok) return;
    setRetirando(true);
    try {
      await api.eliminarPublicacion(p.id);
      router.back();
    } catch (e) {
      setError(mensajeDe(e));
      setRetirando(false);
    }
  };

  const datos: [string, string][] = [];
  if (p.tipoInmueble === 'HABITACION') {
    datos.push(
      ['Baño', p.banoPrivado ? 'Privado' : 'Compartido'],
      ['Amoblada', p.amoblada ? 'Sí' : 'No'],
      ['Internet', p.internetIncluido ? 'Incluido' : 'No incluido'],
      ['Alimentación', p.alimentacionIncluida ? 'Incluida' : 'No incluida'],
    );
    if (p.habitacionesDisponibles) {
      const n = p.habitacionesDisponibles;
      datos.push(['Disponibles', `${n} ${n === 1 ? 'habitación' : 'habitaciones'}`]);
    }
    if (p.quienVive) datos.push(['Quién vive en el inmueble', ETIQUETA_QUIEN_VIVE[p.quienVive]]);
  } else if (p.tipoInmueble === 'LOTE') {
    if (p.frenteMetros) datos.push(['Frente', metros(p.frenteMetros)]);
    if (p.fondoMetros) datos.push(['Fondo', metros(p.fondoMetros)]);
  } else {
    if (esViviendaCompleta(p.tipoInmueble)) datos.push(['Habitaciones', String(p.habitaciones)]);
    datos.push(['Baños', String(p.banos)]);
    if (p.tipoInmueble === 'OFICINA' && p.divisiones != null) datos.push(['Divisiones', String(p.divisiones)]);
    if (p.parqueaderos != null) datos.push(['Parqueaderos', String(p.parqueaderos)]);
  }
  if (p.metrosCuadrados) datos.push(['Área', `${p.metrosCuadrados} m²`]);
  if (p.piso) datos.push(['Piso', String(p.piso)]);
  if (p.tipoOperacion === 'ARRIENDO' && p.serviciosIncluidos !== null) {
    datos.push(['Servicios públicos', p.serviciosIncluidos ? 'Incluidos' : 'Se pagan aparte']);
  }
  if (p.nombreConjunto) datos.push([etiquetaConjunto(p.tipoInmueble), p.nombreConjunto]);

  return (
    <ScrollView contentContainerStyle={estilos.scroll} scrollEnabled={scrollActivo}>
      <Stack.Screen options={{ title: `${ETIQUETA_INMUEBLE[p.tipoInmueble]} en ${p.barrio}` }} />

      {/* Galería */}
      {p.fotos.length > 0 ? (
        <View>
          <FlatList
            data={p.fotos}
            keyExtractor={(f) => String(f.id)}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={alDeslizar}
            onScroll={alDeslizar}
            scrollEventThrottle={64}
            renderItem={({ item, index }) => (
              <Image
                source={{ uri: urlFoto(item.url) }}
                style={{ width: anchoFoto, height: anchoFoto * 0.65 }}
                contentFit="cover"
                accessibilityLabel={`Foto ${index + 1} de ${p.fotos.length}`}
              />
            )}
          />
          {p.fotos.length > 1 && (
            <View style={estilos.contador}>
              <Text style={estilos.textoContador}>
                {foto + 1} / {p.fotos.length}
              </Text>
            </View>
          )}
        </View>
      ) : (
        <View style={estilos.sinFotos}>
          <TextoSuave>El propietario no ha agregado fotos.</TextoSuave>
        </View>
      )}

      <View style={estilos.contenido}>
        {error && <Alerta tipo="error">{error}</Alerta>}
        {p.vencida && (
          <View style={estilos.avisoVencida}>
            <Alerta tipo="aviso">Esta publicación venció y no aparece en el mapa. Solo tú puedes verla.</Alerta>
            {esPropia && <Boton titulo="Renovar 60 días" cargando={renovando} onPress={renovar} />}
          </View>
        )}

        <Panel>
          <Text style={estilos.fecha}>{fechaPublicacion(p.creadoEn)}</Text>
          <EtiquetaCategoria categoria={p.categoria} />
          <Text style={estilos.titulo}>
            {ETIQUETA_INMUEBLE[p.tipoInmueble]} en {p.barrio}
          </Text>
          <Text style={estilos.precio}>{precio(p.precio, p.tipoOperacion)}</Text>
          <View style={estilos.datos}>
            {datos.map(([etiqueta, valor]) => (
              <View key={etiqueta} style={estilos.dato}>
                <Text style={estilos.etiquetaDato}>{etiqueta}</Text>
                <Text style={estilos.valorDato}>{valor}</Text>
              </View>
            ))}
          </View>
          <View style={estilos.dato}>
            <Text style={estilos.etiquetaDato}>Dirección</Text>
            <Text style={estilos.valorDato}>
              {p.direccion}, {p.barrio}, Armenia
            </Text>
          </View>
          {p.descripcion && (
            <>
              <Subtitulo>Descripción</Subtitulo>
              <Text style={estilos.descripcion}>{p.descripcion}</Text>
            </>
          )}
        </Panel>

        <Panel>
          <Subtitulo>Contactar al propietario</Subtitulo>
          <Text style={estilos.contacto}>{p.contactoNombre}</Text>
          <Boton titulo="Escribir por WhatsApp" variante="whatsapp" onPress={() => Linking.openURL(enlaceWhatsapp(p))} />
          <TextoSuave>Se abrirá WhatsApp con un mensaje listo para enviar.</TextoSuave>
          {correo && (
            <>
              <Boton titulo="Enviar un correo" variante="secundario" onPress={() => Linking.openURL(correo)} />
              <Text style={estilos.correo}>{p.contactoEmail}</Text>
            </>
          )}
        </Panel>

        <Panel>
          <Subtitulo>Ubicación</Subtitulo>
          <View
            onTouchStart={() => setScrollActivo(false)}
            onTouchEnd={() => setScrollActivo(true)}
            onTouchCancel={() => setScrollActivo(true)}>
            <MapaLeaflet
              style={estilos.mapa}
              centro={{ lat: p.latitud, lng: p.longitud, zoom: 16 }}
              pines={[{ id: p.id, lat: p.latitud, lng: p.longitud, color: COLOR_CATEGORIA[p.categoria], simbolo: simboloInmueble(p.tipoInmueble) }]}
            />
          </View>
        </Panel>

        {puedeModificar && (
          <Panel>
            <Subtitulo>{esPropia ? 'Tu publicación' : 'Administración'}</Subtitulo>
            <Vigencia publicacion={p} />
            {esPropia && p.porVencer && <Boton titulo="Renovar 60 días" cargando={renovando} onPress={renovar} />}
            {esPropia && (
              <Boton
                titulo="Editar publicación"
                variante="secundario"
                onPress={() =>
                  router.push({ pathname: '/publicacion/[id]/editar', params: { id: String(p.id) } })
                }
              />
            )}
            <Boton
              titulo={esPropia ? `Ya se ${verbo}: retirar` : 'Eliminar publicación'}
              variante="peligro"
              cargando={retirando}
              onPress={retirar}
            />
          </Panel>
        )}
      </View>
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  scroll: { paddingBottom: 32 },
  contenido: { padding: 16, gap: 14 },
  avisoVencida: { gap: 8 },
  sinFotos: { height: 140, alignItems: 'center', justifyContent: 'center', backgroundColor: '#e5e8ec' },
  contador: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  textoContador: { color: '#fff', fontSize: 13 },
  titulo: { fontSize: 22, fontWeight: '800', color: colores.texto },
  precio: { fontSize: 24, fontWeight: '800', color: colores.primarioOscuro },
  datos: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  dato: {
    flexGrow: 1,
    minWidth: '45%',
    padding: 10,
    borderRadius: radioPequeno,
    backgroundColor: colores.fondo,
  },
  etiquetaDato: { fontSize: 13, color: colores.textoSuave },
  valorDato: { fontSize: 15, fontWeight: '600', color: colores.texto },
  descripcion: { fontSize: 15, lineHeight: 22, color: colores.texto },
  contacto: { fontSize: 17, fontWeight: '600', color: colores.texto },
  fecha: { fontSize: 13, color: colores.textoSuave },
  correo: { fontSize: 14, color: colores.textoSuave, textAlign: 'center' },
  mapa: { height: 240, borderRadius: radioPequeno },
});
