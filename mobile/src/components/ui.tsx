import { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';

import { Categoria } from '@/lib/modelos';
import { ETIQUETA_CATEGORIA, vigencia } from '@/lib/formato';
import { ESTILO_ETIQUETA, colores, radio, radioPequeno } from '@/lib/tema';

// ---------- Botón ----------

type VarianteBoton = 'primario' | 'secundario' | 'peligro' | 'whatsapp';

export function Boton({
  titulo,
  onPress,
  variante = 'primario',
  cargando = false,
  deshabilitado = false,
  pequeno = false,
  style,
}: {
  titulo: string;
  onPress(): void;
  variante?: VarianteBoton;
  cargando?: boolean;
  deshabilitado?: boolean;
  pequeno?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const inactivo = deshabilitado || cargando;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactivo }}
      disabled={inactivo}
      onPress={onPress}
      style={({ pressed }) => [
        estilos.boton,
        estilos[`boton_${variante}`],
        pequeno && estilos.botonPequeno,
        pressed && estilos.botonPresionado,
        inactivo && estilos.botonInactivo,
        style,
      ]}>
      {cargando ? (
        <ActivityIndicator color={variante === 'primario' || variante === 'whatsapp' ? '#fff' : colores.primario} />
      ) : (
        <Text
          style={[estilos.textoBoton, estilos[`textoBoton_${variante}`], pequeno && estilos.textoBotonPequeno]}>
          {titulo}
        </Text>
      )}
    </Pressable>
  );
}

// ---------- Campo de texto ----------

export function Campo({
  etiqueta,
  opcional = false,
  ayuda,
  error,
  ...entrada
}: TextInputProps & { etiqueta: string; opcional?: boolean; ayuda?: string; error?: string | null }) {
  return (
    <View style={estilos.campo}>
      <Text style={estilos.etiquetaCampo}>
        {etiqueta}
        {opcional && <Text style={estilos.opcional}> (opcional)</Text>}
      </Text>
      <TextInput
        placeholderTextColor="#8a929e"
        accessibilityLabel={etiqueta}
        {...entrada}
        style={[estilos.entrada, entrada.multiline && estilos.entradaMultilinea, error && estilos.entradaError]}
      />
      {ayuda && !error && <Text style={estilos.ayuda}>{ayuda}</Text>}
      {error && <Text style={estilos.error}>{error}</Text>}
    </View>
  );
}

// ---------- Opciones (selección única) ----------

export function Opciones<T extends string | boolean>({
  etiqueta,
  opciones,
  valor,
  onCambio,
  error,
}: {
  etiqueta: string;
  opciones: { valor: T; texto: string; color?: string }[];
  valor: T | null;
  onCambio(valor: T): void;
  error?: string | null;
}) {
  return (
    <View style={estilos.campo}>
      <Text style={estilos.etiquetaCampo}>{etiqueta}</Text>
      <View style={estilos.opciones} accessibilityRole="radiogroup">
        {opciones.map((o) => {
          const activa = o.valor === valor;
          return (
            <Pressable
              key={String(o.valor)}
              accessibilityRole="radio"
              accessibilityState={{ checked: activa }}
              onPress={() => onCambio(o.valor)}
              style={[estilos.opcion, activa && estilos.opcionActiva]}>
              {o.color && <View style={[estilos.punto, { backgroundColor: o.color }]} />}
              <Text style={[estilos.textoOpcion, activa && estilos.textoOpcionActiva]}>{o.texto}</Text>
            </Pressable>
          );
        })}
      </View>
      {error && <Text style={estilos.error}>{error}</Text>}
    </View>
  );
}

// ---------- Alertas, etiquetas y estados ----------

export function Alerta({ tipo, children }: { tipo: 'error' | 'exito' | 'aviso'; children: ReactNode }) {
  return (
    <View
      accessibilityRole={tipo === 'error' ? 'alert' : undefined}
      style={[estilos.alerta, estilos[`alerta_${tipo}`]]}>
      <Text style={estilos[`textoAlerta_${tipo}`]}>{children}</Text>
    </View>
  );
}

/** Distintivo de color: Arriendo (azul), Venta (rojo) o Habitación (morado). */
export function EtiquetaCategoria({ categoria }: { categoria: Categoria }) {
  const estilo = ESTILO_ETIQUETA[categoria];
  return (
    <View style={[estilos.etiqueta, { backgroundColor: estilo.fondo }]}>
      <Text style={[estilos.textoEtiqueta, { color: estilo.texto }]}>
        {ETIQUETA_CATEGORIA[categoria].toUpperCase()}
      </Text>
    </View>
  );
}

/** "Vigente hasta…", "Vence en 3 días" o "Venció…", con un punto verde, amarillo o rojo. */
export function Vigencia({ publicacion }: { publicacion: { venceEn: string; vencida: boolean; porVencer: boolean } }) {
  const v = vigencia(publicacion);
  const color = v.estado === 'vencida' ? colores.error : v.estado === 'por-vencer' ? colores.avisoTexto : colores.textoSuave;
  const punto = v.estado === 'vencida' ? colores.error : v.estado === 'por-vencer' ? '#f59e0b' : colores.exito;
  return (
    <View style={estilos.vigencia}>
      <View style={[estilos.puntoVigencia, { backgroundColor: punto }]} />
      <Text style={[estilos.textoVigencia, { color }]}>{v.texto}</Text>
    </View>
  );
}

export function Cargando({ texto }: { texto: string }) {
  return (
    <View style={estilos.centrado}>
      <ActivityIndicator color={colores.primario} size="large" />
      <Text style={estilos.textoSuave}>{texto}</Text>
    </View>
  );
}

export function Panel({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[estilos.panel, style]}>{children}</View>;
}

export function Titulo({ children }: { children: ReactNode }) {
  return (
    <Text style={estilos.titulo} accessibilityRole="header">
      {children}
    </Text>
  );
}

export function Subtitulo({ children }: { children: ReactNode }) {
  return (
    <Text style={estilos.subtitulo} accessibilityRole="header">
      {children}
    </Text>
  );
}

export function TextoSuave({ children }: { children: ReactNode }) {
  return <Text style={estilos.textoSuave}>{children}</Text>;
}

export const estilos = StyleSheet.create({
  boton: {
    minHeight: 48,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: radioPequeno,
    borderWidth: 1,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  boton_primario: { backgroundColor: colores.primario },
  boton_secundario: { backgroundColor: colores.superficie, borderColor: colores.borde },
  boton_peligro: { backgroundColor: colores.superficie, borderColor: '#fca5a5' },
  boton_whatsapp: { backgroundColor: colores.whatsapp, minHeight: 54 },
  botonPequeno: { minHeight: 38, paddingHorizontal: 12, paddingVertical: 6 },
  botonPresionado: { opacity: 0.8 },
  botonInactivo: { opacity: 0.55 },
  textoBoton: { fontSize: 16, fontWeight: '700' },
  textoBoton_primario: { color: '#fff' },
  textoBoton_secundario: { color: colores.texto },
  textoBoton_peligro: { color: colores.error },
  textoBoton_whatsapp: { color: '#fff', fontSize: 17 },
  textoBotonPequeno: { fontSize: 14 },

  campo: { gap: 6 },
  etiquetaCampo: { fontSize: 15, fontWeight: '600', color: colores.texto },
  opcional: { fontWeight: '400', color: colores.textoSuave },
  entrada: {
    minHeight: 48,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: colores.bordeCampo,
    borderRadius: radioPequeno,
    backgroundColor: colores.superficie,
    fontSize: 16,
    color: colores.texto,
  },
  entradaMultilinea: { minHeight: 110, textAlignVertical: 'top' },
  entradaError: { borderColor: colores.error },
  ayuda: { fontSize: 13, color: colores.textoSuave },
  error: { fontSize: 13, color: colores.error },

  opciones: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  opcion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 46,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: colores.bordeCampo,
    borderRadius: radioPequeno,
    backgroundColor: colores.superficie,
  },
  opcionActiva: { borderColor: colores.primario, borderWidth: 2, backgroundColor: colores.primarioSuave },
  textoOpcion: { fontSize: 15, fontWeight: '600', color: colores.texto },
  textoOpcionActiva: { color: colores.primarioOscuro },
  punto: { width: 12, height: 12, borderRadius: 6 },

  alerta: { padding: 12, borderRadius: radioPequeno, borderWidth: 1 },
  alerta_error: { backgroundColor: colores.errorSuave, borderColor: '#fecaca' },
  alerta_exito: { backgroundColor: colores.exitoSuave, borderColor: '#bbf7d0' },
  alerta_aviso: { backgroundColor: colores.avisoSuave, borderColor: '#fde68a' },
  textoAlerta_error: { color: colores.error },
  textoAlerta_exito: { color: colores.exito },
  textoAlerta_aviso: { color: colores.avisoTexto },

  etiqueta: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  textoEtiqueta: { fontSize: 11, fontWeight: '800', letterSpacing: 0.4 },

  vigencia: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  puntoVigencia: { width: 8, height: 8, borderRadius: 4 },
  textoVigencia: { fontSize: 13, fontWeight: '600', flexShrink: 1 },

  centrado: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  panel: {
    backgroundColor: colores.superficie,
    borderRadius: radio,
    borderWidth: 1,
    borderColor: colores.borde,
    padding: 16,
    gap: 14,
  },
  titulo: { fontSize: 24, fontWeight: '800', color: colores.texto },
  subtitulo: { fontSize: 18, fontWeight: '700', color: colores.texto },
  textoSuave: { fontSize: 15, color: colores.textoSuave },
});
