import Ionicons from '@expo/vector-icons/Ionicons';
import { ComponentProps, ComponentRef, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { ETIQUETA_GRUPO } from '@/lib/formato';
import { GrupoInmueble } from '@/lib/modelos';
import { colores, radio, radioPequeno } from '@/lib/tema';

type NombreIcono = ComponentProps<typeof Ionicons>['name'];

/** Figura parecida a la del pin de cada tipo. */
const ICONO_GRUPO: Record<GrupoInmueble, NombreIcono> = {
  VIVIENDA: 'home',
  LOCAL: 'storefront',
  OFICINA: 'briefcase',
  LOTE: 'flag',
};

const OPCIONES: (GrupoInmueble | null)[] = [null, ...(Object.keys(ETIQUETA_GRUPO) as GrupoInmueble[])];
const ANCHO_MENU = 220;

function texto(opcion: GrupoInmueble | null): string {
  return opcion ? ETIQUETA_GRUPO[opcion] : 'Todos los tipos';
}

/** Desplegable del mapa para filtrar por tipo de inmueble; el menú se abre debajo del botón. */
export function FiltroTipo({ valor, onCambio }: { valor: GrupoInmueble | null; onCambio(valor: GrupoInmueble | null): void }) {
  const boton = useRef<ComponentRef<typeof View>>(null);
  const { width } = useWindowDimensions();
  const [posicion, setPosicion] = useState<{ top: number; left: number } | null>(null);
  const activo = valor !== null;
  const colorIcono = activo ? colores.primarioOscuro : colores.textoSuave;

  // Se mide al tocar (no durante el render) para ubicar el menú justo debajo del botón
  const abrir = () => {
    boton.current?.measureInWindow((x, y, _ancho, alto) => {
      setPosicion({ top: y + alto + 6, left: Math.max(12, Math.min(x, width - ANCHO_MENU - 12)) });
    });
  };

  const elegir = (opcion: GrupoInmueble | null) => {
    setPosicion(null);
    onCambio(opcion);
  };

  return (
    <>
      <Pressable
        ref={boton}
        accessibilityRole="button"
        accessibilityLabel={`Tipo de inmueble: ${texto(valor)}`}
        accessibilityState={{ expanded: posicion !== null }}
        onPress={abrir}
        style={[estilos.chip, activo && estilos.chipActivo]}>
        {valor && <Ionicons name={ICONO_GRUPO[valor]} size={15} color={colorIcono} />}
        <Text style={[estilos.textoChip, activo && estilos.textoChipActivo]}>{texto(valor)}</Text>
        <Ionicons name={posicion ? 'chevron-up' : 'chevron-down'} size={15} color={colorIcono} />
      </Pressable>

      {/* statusBarTranslucent: el modal ocupa toda la ventana, igual que las medidas de measureInWindow */}
      <Modal
        visible={posicion !== null}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={() => setPosicion(null)}>
        <Pressable style={estilos.fondo} onPress={() => setPosicion(null)} accessibilityLabel="Cerrar menú">
          {/* Pressable sin acción: evita que tocar el recuadro cierre el menú */}
          <Pressable
            style={[estilos.desplegable, posicion]}
            onPress={() => {}}
            accessibilityRole="menu"
            accessibilityLabel="Tipo de inmueble">
            {OPCIONES.map((opcion) => {
              const elegida = valor === opcion;
              return (
                <Pressable
                  key={opcion ?? 'todos'}
                  accessibilityRole="menuitem"
                  accessibilityState={{ checked: elegida }}
                  onPress={() => elegir(opcion)}
                  style={({ pressed }) => [estilos.opcion, pressed && estilos.opcionPresionada]}>
                  <View style={estilos.iconoOpcion}>
                    {opcion && (
                      <Ionicons
                        name={ICONO_GRUPO[opcion]}
                        size={18}
                        color={elegida ? colores.primarioOscuro : colores.textoSuave}
                      />
                    )}
                  </View>
                  <Text style={[estilos.textoOpcion, elegida && estilos.textoOpcionElegida]}>{texto(opcion)}</Text>
                  {elegida && <Ionicons name="checkmark" size={20} color={colores.primarioOscuro} />}
                </Pressable>
              );
            })}
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const estilos = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colores.borde,
    backgroundColor: colores.superficie,
  },
  chipActivo: { borderColor: colores.primario, backgroundColor: colores.primarioSuave },
  textoChip: { fontSize: 14, fontWeight: '600', color: colores.texto },
  textoChipActivo: { color: colores.primarioOscuro },
  fondo: { flex: 1, backgroundColor: 'rgba(0,0,0,0.15)' },
  desplegable: {
    position: 'absolute',
    width: ANCHO_MENU,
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
  opcion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 46,
    paddingHorizontal: 10,
    borderRadius: radioPequeno,
  },
  opcionPresionada: { backgroundColor: '#eef0f3' },
  iconoOpcion: { width: 20, alignItems: 'center' },
  textoOpcion: { flex: 1, fontSize: 16, color: colores.texto },
  textoOpcionElegida: { fontWeight: '700', color: colores.primarioOscuro },
});
