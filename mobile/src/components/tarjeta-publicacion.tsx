import { Image } from 'expo-image';
import { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ETIQUETA_INMUEBLE, caracteristicas, precio, publicadoHace, urlFoto } from '@/lib/formato';
import { PublicacionResumen } from '@/lib/modelos';
import { colores, radio, radioPequeno } from '@/lib/tema';

import { EtiquetaCategoria } from './ui';

/** Tarjeta con foto, precio y datos principales de una publicación. */
export function TarjetaPublicacion({
  publicacion: p,
  onPress,
  acciones,
  destacada = false,
}: {
  publicacion: PublicacionResumen;
  onPress(): void;
  acciones?: ReactNode;
  destacada?: boolean;
}) {
  return (
    <View style={[estilos.tarjeta, destacada && estilos.destacada]}>
      <Pressable
        onPress={onPress}
        style={estilos.fila}
        accessibilityRole="button"
        accessibilityLabel={`${ETIQUETA_INMUEBLE[p.tipoInmueble]} en ${p.barrio}, ${precio(p.precio, p.tipoOperacion)}`}>
        {p.fotoPortada ? (
          <Image source={{ uri: urlFoto(p.fotoPortada) }} style={estilos.foto} contentFit="cover" />
        ) : (
          <View style={[estilos.foto, estilos.sinFoto]}>
            <Text style={estilos.textoSinFoto}>Sin foto</Text>
          </View>
        )}
        <View style={estilos.cuerpo}>
          <Text style={estilos.fecha}>{publicadoHace(p.creadoEn)}</Text>
          <EtiquetaCategoria categoria={p.categoria} />
          <Text style={estilos.precio}>{precio(p.precio, p.tipoOperacion)}</Text>
          <Text style={estilos.texto} numberOfLines={1}>
            {ETIQUETA_INMUEBLE[p.tipoInmueble]} en {p.barrio}
          </Text>
          <Text style={estilos.suave} numberOfLines={1}>
            {caracteristicas(p)}
          </Text>
        </View>
      </Pressable>
      {acciones && <View style={estilos.acciones}>{acciones}</View>}
    </View>
  );
}

const estilos = StyleSheet.create({
  tarjeta: {
    backgroundColor: colores.superficie,
    borderRadius: radio,
    borderWidth: 1,
    borderColor: colores.borde,
    padding: 10,
    gap: 10,
  },
  destacada: { borderColor: colores.primario, borderWidth: 2 },
  fila: { flexDirection: 'row', gap: 12 },
  foto: { width: 110, height: 92, borderRadius: radioPequeno, backgroundColor: '#e5e8ec' },
  sinFoto: { alignItems: 'center', justifyContent: 'center' },
  textoSinFoto: { fontSize: 12, color: colores.textoSuave },
  cuerpo: { flex: 1, gap: 2 },
  fecha: { fontSize: 12, color: colores.textoSuave },
  precio: { fontSize: 17, fontWeight: '800', color: colores.texto, marginTop: 2 },
  texto: { fontSize: 15, color: colores.texto },
  suave: { fontSize: 13, color: colores.textoSuave },
  acciones: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
