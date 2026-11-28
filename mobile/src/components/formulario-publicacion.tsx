import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { ErrorApi, api, mensajeDe } from '@/lib/api';
import { confirmar } from '@/lib/confirmar';
import { ETIQUETA_INMUEBLE, celularValido, correoValido, normalizarCelular, pesos, urlFoto } from '@/lib/formato';
import {
  DireccionSugerida,
  Foto,
  FotoLocal,
  PublicacionDetalle,
  PublicacionRequest,
  ResultadoGeocodificacion,
  TipoInmueble,
  TipoOperacion,
} from '@/lib/modelos';
import { useSesion } from '@/lib/sesion';
import { colores, radioPequeno } from '@/lib/tema';

import { MapaLeaflet } from './mapa/mapa-leaflet';
import { MapaControl } from './mapa/use-puente-mapa';
import { Alerta, Boton, Campo, Cargando, Opciones, Panel, Subtitulo, TextoSuave } from './ui';

const MAX_FOTOS = 8; // igual que nestly.fotos.max-por-publicacion en la API
const MAX_BYTES_FOTO = 8 * 1024 * 1024;
const TIPOS_INMUEBLE = Object.keys(ETIQUETA_INMUEBLE) as TipoInmueble[];

type Errores = Record<string, string>;

const soloDigitos = (texto: string) => texto.replace(/\D/g, '');
const entero = (texto: string) => (texto.trim() === '' ? null : Number(texto));

/**
 * Formulario para crear (sin idEdicion) o editar una publicación.
 * Al terminar llama a onGuardado con el id de la publicación.
 */
export function FormularioPublicacion({
  idEdicion,
  onGuardado,
}: {
  idEdicion?: number;
  onGuardado(id: number): void;
}) {
  const { usuario, puedeModificar } = useSesion();
  const mapa = useRef<MapaControl>(null);

  const [id, setId] = useState<number | null>(idEdicion ?? null);
  const [cargando, setCargando] = useState(idEdicion !== undefined);

  const [tipoOperacion, setTipoOperacion] = useState<TipoOperacion>('ARRIENDO');
  const [tipoInmueble, setTipoInmueble] = useState<TipoInmueble>('APARTAMENTO');
  const [precio, setPrecio] = useState('');
  const [barrio, setBarrio] = useState('');
  const [direccion, setDireccion] = useState('');
  const [conjunto, setConjunto] = useState('');
  const [piso, setPiso] = useState('');
  const [habitaciones, setHabitaciones] = useState('');
  const [banos, setBanos] = useState('');
  const [metros, setMetros] = useState('');
  const [servicios, setServicios] = useState<boolean | null>(null);
  const [descripcion, setDescripcion] = useState('');
  const [contactoNombre, setContactoNombre] = useState(usuario?.nombre ?? '');
  const [contactoTelefono, setContactoTelefono] = useState(usuario?.telefono ?? '');
  // Opcional y vacío por defecto: el propietario decide si comparte su correo
  const [contactoEmail, setContactoEmail] = useState('');

  const [ubicacion, setUbicacion] = useState<{ lat: number; lng: number } | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [resultados, setResultados] = useState<ResultadoGeocodificacion[]>([]);
  const [avisoUbicacion, setAvisoUbicacion] = useState<string | null>(null);

  const [fotosExistentes, setFotosExistentes] = useState<Foto[]>([]);
  const [fotosNuevas, setFotosNuevas] = useState<FotoLocal[]>([]);
  const [avisoFotos, setAvisoFotos] = useState<string | null>(null);

  const [errores, setErrores] = useState<Errores>({});
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [scrollActivo, setScrollActivo] = useState(true);

  const totalFotos = fotosExistentes.length + fotosNuevas.length;

  /** Quita el error de un campo en cuanto el usuario lo corrige. */
  const limpiarError = (campo: string) =>
    setErrores((actuales) => {
      if (!(campo in actuales)) return actuales;
      const { [campo]: _quitado, ...resto } = actuales;
      return resto;
    });

  const cambiar =
    (campo: string, setter: (valor: string) => void, transformar: (texto: string) => string = (t) => t) =>
    (texto: string) => {
      setter(transformar(texto));
      limpiarError(campo);
    };

  // Lo que escribe el usuario en Dirección o Barrio no se vuelve a reemplazar con datos del mapa
  const alCambiarDireccion = (texto: string) => {
    setDireccion(texto);
    limpiarError('direccion');
    direccionDelMapa.current = false;
  };
  const alCambiarBarrio = (texto: string) => {
    setBarrio(texto);
    limpiarError('barrio');
    barrioDelMapa.current = false;
  };

  // ---------- Dirección a partir del pin ----------

  /** true mientras Dirección o Barrio tengan el valor que puso el mapa (y no el usuario). */
  const direccionDelMapa = useRef(false);
  const barrioDelMapa = useRef(false);
  const consultaPin = useRef(0);
  const valoresActuales = useRef({ direccion: '', barrio: '' });
  const [buscandoDireccionPin, setBuscandoDireccionPin] = useState(false);

  useEffect(() => {
    valoresActuales.current = { direccion, barrio };
  }, [direccion, barrio]);

  /** Llena Dirección y Barrio con lo que OpenStreetMap conoce del punto, sin reemplazar lo escrito. */
  const autocompletarDesdePin = async (lat: number, lng: number) => {
    const numero = ++consultaPin.current; // si el pin se mueve otra vez, solo cuenta la última consulta
    setBuscandoDireccionPin(true);
    let s: DireccionSugerida;
    try {
      s = await api.geocodificarInversa(lat, lng);
    } catch {
      if (numero === consultaPin.current) setBuscandoDireccionPin(false);
      return;
    }
    if (numero !== consultaPin.current) return;
    setBuscandoDireccionPin(false);

    const actuales = valoresActuales.current;
    const llenados: string[] = [];
    if (s.direccion && (!actuales.direccion.trim() || direccionDelMapa.current)) {
      setDireccion(s.direccion);
      direccionDelMapa.current = true;
      limpiarError('direccion');
      llenados.push('la dirección');
    }
    if (s.barrio && (!actuales.barrio.trim() || barrioDelMapa.current)) {
      setBarrio(s.barrio);
      barrioDelMapa.current = true;
      limpiarError('barrio');
      llenados.push('el barrio');
    }
    if (llenados.length === 0) return;
    const completado = `Se completó ${llenados.join(' y ')} según la ubicación del pin.`;
    setAvisoUbicacion(
      direccionDelMapa.current && !s.incluyeNumero
        ? `${completado} Agrega el número de la casa a la dirección, por ejemplo: ${s.direccion} # 15-30.`
        : `${completado} Revisa que sea correcto.`,
    );
  };

  function llenar(p: PublicacionDetalle) {
    setTipoOperacion(p.tipoOperacion);
    setTipoInmueble(p.tipoInmueble);
    setPrecio(String(p.precio));
    setBarrio(p.barrio);
    setDireccion(p.direccion);
    setConjunto(p.nombreConjunto ?? '');
    setPiso(p.piso ? String(p.piso) : '');
    setHabitaciones(String(p.habitaciones));
    setBanos(String(p.banos));
    setMetros(p.metrosCuadrados ? String(p.metrosCuadrados) : '');
    setServicios(p.serviciosIncluidos);
    setDescripcion(p.descripcion ?? '');
    setContactoNombre(p.contactoNombre);
    setContactoTelefono(p.contactoTelefono);
    setContactoEmail(p.contactoEmail ?? '');
    setFotosExistentes(p.fotos);
    setUbicacion({ lat: p.latitud, lng: p.longitud });
  }

  // Edición: cargar los datos actuales
  useEffect(() => {
    if (idEdicion === undefined) return;
    api
      .obtenerPublicacion(idEdicion)
      .then((p) => {
        if (!puedeModificar(p.propietarioId)) {
          setError('Solo el dueño puede editar esta publicación.');
          return;
        }
        llenar(p);
      })
      .catch((e) => setError(mensajeDe(e)))
      .finally(() => setCargando(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idEdicion]);

  // El mapa aparece después de cargar: ahí se pone el pin de la ubicación guardada
  const pinInicial = useRef(false);
  useEffect(() => {
    if (!cargando && ubicacion && !pinInicial.current) {
      pinInicial.current = true;
      mapa.current?.ponerPin(ubicacion.lat, ubicacion.lng);
    }
  }, [cargando, ubicacion]);

  // ---------- Ubicación ----------

  const buscarDireccion = async () => {
    if (direccion.trim().length < 3) {
      setErrores((e) => ({ ...e, direccion: 'Escribe la dirección antes de buscarla.' }));
      return;
    }
    setBuscando(true);
    setAvisoUbicacion(null);
    setResultados([]);
    try {
      const lista = await api.geocodificar(direccion.trim());
      if (lista.length === 0) {
        setAvisoUbicacion('No se encontró esa dirección. Toca el mapa donde está el inmueble para poner el pin.');
      } else if (lista.length === 1) {
        elegirResultado(lista[0]);
      } else {
        setResultados(lista);
      }
    } catch (e) {
      setAvisoUbicacion(mensajeDe(e));
    } finally {
      setBuscando(false);
    }
  };

  const elegirResultado = (r: ResultadoGeocodificacion) => {
    setResultados([]);
    mapa.current?.ponerPin(r.latitud, r.longitud);
    setAvisoUbicacion('La búsqueda ubica la calle, no siempre el número exacto. Arrastra el pin hasta el lugar correcto.');
  };

  // ---------- Fotos ----------

  const elegirFotos = async () => {
    const restantes = MAX_FOTOS - totalFotos;
    const resultado = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: restantes,
      quality: 0.8,
    });
    if (resultado.canceled) return;

    const rechazadas: string[] = [];
    const nuevas: FotoLocal[] = [];
    for (const a of resultado.assets) {
      const nombre = a.fileName ?? `foto-${Date.now()}-${nuevas.length}.jpg`;
      if (nuevas.length >= restantes) {
        rechazadas.push(`${nombre} (máximo ${MAX_FOTOS} fotos)`);
      } else if (a.fileSize && a.fileSize > MAX_BYTES_FOTO) {
        rechazadas.push(`${nombre} (pesa más de 8 MB)`);
      } else {
        nuevas.push({ uri: a.uri, nombre, tipo: a.mimeType ?? 'image/jpeg', archivo: a.file });
      }
    }
    setFotosNuevas((lista) => [...lista, ...nuevas]);
    setAvisoFotos(rechazadas.length ? `No se agregaron: ${rechazadas.join(', ')}.` : null);
  };

  const quitarFotoExistente = async (foto: Foto) => {
    if (!id || !(await confirmar('Eliminar foto', 'Esta foto se eliminará de la publicación.', 'Eliminar'))) return;
    try {
      await api.eliminarFoto(id, foto.id);
      setFotosExistentes((lista) => lista.filter((f) => f.id !== foto.id));
    } catch (e) {
      setAvisoFotos(mensajeDe(e));
    }
  };

  // ---------- Guardar ----------

  function validar(): Errores {
    const e: Errores = {};
    const obligatorio = 'Este campo es obligatorio.';
    if (!precio || Number(precio) <= 0) e.precio = obligatorio;
    if (!barrio.trim()) e.barrio = obligatorio;
    if (!direccion.trim()) e.direccion = obligatorio;
    if (!habitaciones) e.habitaciones = obligatorio;
    else if (Number(habitaciones) > 30) e.habitaciones = 'El valor máximo es 30.';
    if (!banos) e.banos = obligatorio;
    else if (Number(banos) > 20) e.banos = 'El valor máximo es 20.';
    if (piso && (Number(piso) < 1 || Number(piso) > 60)) e.piso = 'Escribe un piso entre 1 y 60.';
    if (metros && Number(metros) < 1) e.metrosCuadrados = 'Debe ser mayor que cero.';
    if (tipoOperacion === 'ARRIENDO' && servicios === null) e.serviciosIncluidos = 'Elige una opción.';
    if (!contactoNombre.trim()) e.contactoNombre = obligatorio;
    if (!contactoTelefono.trim()) e.contactoTelefono = obligatorio;
    else if (!celularValido(contactoTelefono)) {
      e.contactoTelefono = 'Escribe un celular de 10 dígitos que empiece por 3, por ejemplo 3001234567.';
    }
    if (contactoEmail.trim() && !correoValido(contactoEmail)) {
      e.contactoEmail = 'Escribe un correo válido, por ejemplo nombre@correo.com.';
    }
    if (!ubicacion) e.ubicacion = 'Ubica el inmueble en el mapa.';
    return e;
  }

  const guardar = async () => {
    const encontrados = validar();
    setErrores(encontrados);
    setError(null);
    if (Object.keys(encontrados).length > 0 || !ubicacion) {
      setError('Revisa los campos marcados en rojo.');
      return;
    }

    const solicitud: PublicacionRequest = {
      tipoOperacion,
      tipoInmueble,
      precio: Number(precio),
      contactoNombre: contactoNombre.trim(),
      contactoTelefono: normalizarCelular(contactoTelefono),
      contactoEmail: contactoEmail.trim() || null,
      barrio: barrio.trim(),
      direccion: direccion.trim(),
      nombreConjunto: conjunto.trim() || null,
      piso: entero(piso),
      habitaciones: Number(habitaciones),
      banos: Number(banos),
      metrosCuadrados: entero(metros),
      serviciosIncluidos: tipoOperacion === 'ARRIENDO' ? servicios : null,
      descripcion: descripcion.trim() || null,
      latitud: ubicacion.lat,
      longitud: ubicacion.lng,
    };

    setEnviando(true);
    let idGuardado: number;
    try {
      const p = id ? await api.actualizarPublicacion(id, solicitud) : await api.crearPublicacion(solicitud);
      idGuardado = p.id;
      setId(p.id); // si fallan las fotos, el siguiente intento edita en vez de crear otra
    } catch (e) {
      setError(mensajeDe(e));
      if (e instanceof ErrorApi) {
        const campos = { ...e.campos };
        if (campos.serviciosIncluidosValido) campos.serviciosIncluidos = campos.serviciosIncluidosValido;
        setErrores(campos);
      }
      setEnviando(false);
      return;
    }

    if (fotosNuevas.length > 0) {
      try {
        const fotos = await api.subirFotos(idGuardado, fotosNuevas);
        setFotosExistentes(fotos);
        setFotosNuevas([]);
      } catch (e) {
        setError(
          `La publicación se guardó, pero las fotos no se pudieron subir: ${mensajeDe(e)} ` +
            'Revisa las fotos e intenta guardar de nuevo.',
        );
        setEnviando(false);
        return;
      }
    }
    setEnviando(false);
    onGuardado(idGuardado);
  };

  if (cargando) {
    return <Cargando texto="Cargando publicación..." />;
  }

  const error_ = (campo: string) => errores[campo] ?? null;

  return (
    <KeyboardAvoidingView style={estilos.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={estilos.contenido}
        keyboardShouldPersistTaps="handled"
        scrollEnabled={scrollActivo}>
        {/* 1. Tipo y precio */}
        <Panel>
          <Subtitulo>¿Qué deseas publicar?</Subtitulo>
          <Opciones<TipoOperacion>
            etiqueta="Tipo de oferta"
            valor={tipoOperacion}
            onCambio={setTipoOperacion}
            opciones={[
              { valor: 'ARRIENDO', texto: 'Arriendo', color: colores.arriendo },
              { valor: 'VENTA', texto: 'Venta', color: colores.venta },
            ]}
          />
          <Opciones<TipoInmueble>
            etiqueta="Tipo de inmueble"
            valor={tipoInmueble}
            onCambio={setTipoInmueble}
            opciones={TIPOS_INMUEBLE.map((t) => ({ valor: t, texto: ETIQUETA_INMUEBLE[t] }))}
          />
          <Campo
            etiqueta={tipoOperacion === 'ARRIENDO' ? 'Valor del arriendo mensual' : 'Precio de venta'}
            value={precio}
            onChangeText={cambiar('precio', setPrecio, soloDigitos)}
            keyboardType="number-pad"
            placeholder="Ejemplo: 1200000"
            ayuda={
              precio
                ? `${pesos(Number(precio))}${tipoOperacion === 'ARRIENDO' ? ' al mes' : ''}`
                : 'En pesos colombianos, sin puntos.'
            }
            error={error_('precio')}
          />
        </Panel>

        {/* 2. Ubicación */}
        <Panel>
          <Subtitulo>Ubicación</Subtitulo>
          <Campo etiqueta="Barrio" value={barrio} onChangeText={alCambiarBarrio} error={error_('barrio')} />
          <Campo
            etiqueta="Conjunto o edificio"
            opcional
            value={conjunto}
            onChangeText={cambiar('nombreConjunto', setConjunto)}
            error={error_('nombreConjunto')}
          />
          <Campo
            etiqueta="Dirección"
            value={direccion}
            onChangeText={alCambiarDireccion}
            placeholder="Ejemplo: Calle 21 # 15-30"
            returnKeyType="search"
            onSubmitEditing={buscarDireccion}
            error={error_('direccion')}
          />
          <Boton
            titulo={buscando ? 'Buscando...' : 'Buscar en el mapa'}
            variante="secundario"
            cargando={buscando}
            onPress={buscarDireccion}
          />

          {resultados.length > 0 && (
            <View style={estilos.resultados}>
              <TextoSuave>Se encontraron varias coincidencias. Elige la más cercana:</TextoSuave>
              {resultados.map((r, i) => (
                <Pressable
                  key={i}
                  accessibilityRole="button"
                  onPress={() => elegirResultado(r)}
                  style={({ pressed }) => [estilos.resultado, pressed && estilos.resultadoPresionado]}>
                  <Text style={estilos.textoResultado}>{r.descripcion}</Text>
                </Pressable>
              ))}
            </View>
          )}
          {avisoUbicacion && <Alerta tipo="aviso">{avisoUbicacion}</Alerta>}

          <Text style={estilos.etiqueta}>Ubicación en el mapa</Text>
          <TextoSuave>
            Busca la dirección o toca el mapa. Luego arrastra el pin hasta el punto exacto. Si la dirección o el barrio
            están vacíos, se completan solos al ubicar el pin.
          </TextoSuave>
          <View
            onTouchStart={() => setScrollActivo(false)}
            onTouchEnd={() => setScrollActivo(true)}
            onTouchCancel={() => setScrollActivo(true)}>
            <MapaLeaflet
              ref={mapa}
              editable
              style={[estilos.mapa, error_('ubicacion') && estilos.mapaError]}
              onUbicacion={(lat, lng, deUsuario) => {
                setUbicacion({ lat, lng });
                limpiarError('ubicacion');
                if (deUsuario) autocompletarDesdePin(lat, lng);
              }}
              onFueraDeZona={() =>
                setAvisoUbicacion('Esa ubicación está fuera de Armenia. Solo se pueden publicar inmuebles de Armenia.')
              }
            />
          </View>
          {error_('ubicacion') ? (
            <Text style={estilos.textoError}>{error_('ubicacion')}</Text>
          ) : (
            ubicacion &&
            (buscandoDireccionPin ? (
              <TextoSuave>Buscando la dirección de ese punto...</TextoSuave>
            ) : (
              <Text style={estilos.textoExito}>Ubicación marcada.</Text>
            ))
          )}

          <Campo
            etiqueta="Piso"
            opcional
            value={piso}
            onChangeText={cambiar('piso', setPiso, soloDigitos)}
            keyboardType="number-pad"
            ayuda="Ejemplo: 3 para un tercer piso."
            error={error_('piso')}
          />
        </Panel>

        {/* 3. Características */}
        <Panel>
          <Subtitulo>Características</Subtitulo>
          <View style={estilos.fila}>
            <View style={estilos.columna}>
              <Campo
                etiqueta="Habitaciones"
                value={habitaciones}
                onChangeText={cambiar('habitaciones', setHabitaciones, soloDigitos)}
                keyboardType="number-pad"
                error={error_('habitaciones')}
              />
            </View>
            <View style={estilos.columna}>
              <Campo
                etiqueta="Baños"
                value={banos}
                onChangeText={cambiar('banos', setBanos, soloDigitos)}
                keyboardType="number-pad"
                error={error_('banos')}
              />
            </View>
          </View>
          <Campo
            etiqueta="Área en m²"
            opcional
            value={metros}
            onChangeText={cambiar('metrosCuadrados', setMetros, soloDigitos)}
            keyboardType="number-pad"
            error={error_('metrosCuadrados')}
          />
          {tipoOperacion === 'ARRIENDO' && (
            <Opciones<boolean>
              etiqueta="¿Los servicios públicos están incluidos en el arriendo?"
              valor={servicios}
              onCambio={(v) => { setServicios(v); limpiarError('serviciosIncluidos'); }}
              opciones={[
                { valor: true, texto: 'Sí, incluidos' },
                { valor: false, texto: 'No, se pagan aparte' },
              ]}
              error={error_('serviciosIncluidos')}
            />
          )}
          <Campo
            etiqueta="Descripción"
            opcional
            value={descripcion}
            onChangeText={cambiar('descripcion', setDescripcion)}
            multiline
            maxLength={2000}
            placeholder="Ejemplo: apartamento iluminado, con balcón, cerca al parque."
            ayuda={`${descripcion.length} / 2000`}
            error={error_('descripcion')}
          />
        </Panel>

        {/* 4. Fotos */}
        <Panel>
          <Subtitulo>Fotos (opcional, hasta {MAX_FOTOS})</Subtitulo>
          <TextoSuave>La primera foto es la portada. Máximo 8 MB cada una.</TextoSuave>
          <View style={estilos.fotos}>
            {fotosExistentes.map((f) => (
              <View key={`e${f.id}`} style={estilos.foto}>
                <Image source={{ uri: urlFoto(f.url) }} style={estilos.imagen} contentFit="cover" />
                <Pressable style={estilos.quitar} onPress={() => quitarFotoExistente(f)} accessibilityRole="button">
                  <Text style={estilos.textoQuitar}>Quitar</Text>
                </Pressable>
              </View>
            ))}
            {fotosNuevas.map((f) => (
              <View key={f.uri} style={estilos.foto}>
                <Image source={{ uri: f.uri }} style={estilos.imagen} contentFit="cover" />
                <View style={estilos.nueva}>
                  <Text style={estilos.textoNueva}>Nueva</Text>
                </View>
                <Pressable
                  style={estilos.quitar}
                  onPress={() => setFotosNuevas((lista) => lista.filter((x) => x !== f))}
                  accessibilityRole="button">
                  <Text style={estilos.textoQuitar}>Quitar</Text>
                </Pressable>
              </View>
            ))}
            {totalFotos < MAX_FOTOS && (
              <Pressable style={[estilos.foto, estilos.agregar]} onPress={elegirFotos} accessibilityRole="button">
                <Text style={estilos.textoAgregar}>+ Agregar fotos</Text>
              </Pressable>
            )}
          </View>
          {avisoFotos && <Alerta tipo="aviso">{avisoFotos}</Alerta>}
        </Panel>

        {/* 5. Contacto */}
        <Panel>
          <Subtitulo>Contacto</Subtitulo>
          <TextoSuave>
            Estos datos aparecen en la publicación. Se llenan desde el perfil, pero se pueden cambiar solo para este
            inmueble.
          </TextoSuave>
          <Campo
            etiqueta="Nombre"
            value={contactoNombre}
            onChangeText={cambiar('contactoNombre', setContactoNombre)}
            error={error_('contactoNombre')}
          />
          <Campo
            etiqueta="Celular con WhatsApp"
            value={contactoTelefono}
            onChangeText={cambiar('contactoTelefono', setContactoTelefono)}
            keyboardType="phone-pad"
            error={error_('contactoTelefono')}
          />
          <Campo
            etiqueta="Correo electrónico"
            opcional
            value={contactoEmail}
            onChangeText={cambiar('contactoEmail', setContactoEmail)}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            placeholder="Ejemplo: nombre@correo.com"
            ayuda="Si lo escribes, aparecerá en la publicación para que te contacten también por correo."
            error={error_('contactoEmail')}
          />
          {usuario && contactoEmail.trim() !== usuario.email && (
            <Boton
              titulo="Usar el correo de mi cuenta"
              variante="secundario"
              pequeno
              style={estilos.alinearInicio}
              onPress={() => cambiar('contactoEmail', setContactoEmail)(usuario.email)}
            />
          )}
        </Panel>

        {error && <Alerta tipo="error">{error}</Alerta>}
        <Boton titulo={id ? 'Guardar cambios' : 'Publicar inmueble'} cargando={enviando} onPress={guardar} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  flex: { flex: 1 },
  contenido: { padding: 16, gap: 16, paddingBottom: 40 },
  etiqueta: { fontSize: 15, fontWeight: '600', color: colores.texto },
  alinearInicio: { alignSelf: 'flex-start' },
  mapa: { height: 300, borderRadius: radioPequeno, borderWidth: 1, borderColor: colores.borde },
  mapaError: { borderColor: colores.error, borderWidth: 2 },
  textoError: { fontSize: 13, color: colores.error },
  textoExito: { fontSize: 13, fontWeight: '600', color: colores.exito },
  resultados: { gap: 6 },
  resultado: {
    padding: 12,
    borderWidth: 1,
    borderColor: colores.borde,
    borderRadius: radioPequeno,
    backgroundColor: colores.superficie,
  },
  resultadoPresionado: { borderColor: colores.primario, backgroundColor: colores.primarioSuave },
  textoResultado: { fontSize: 15, color: colores.texto },
  fila: { flexDirection: 'row', gap: 12 },
  columna: { flex: 1 },
  fotos: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  foto: {
    width: '31%',
    aspectRatio: 4 / 3,
    borderRadius: radioPequeno,
    overflow: 'hidden',
    backgroundColor: '#e5e8ec',
  },
  imagen: { width: '100%', height: '100%' },
  quitar: {
    position: 'absolute',
    right: 4,
    bottom: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.7)',
  },
  textoQuitar: { color: '#fff', fontSize: 12, fontWeight: '600' },
  nueva: {
    position: 'absolute',
    left: 4,
    top: 4,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 999,
    backgroundColor: colores.primario,
  },
  textoNueva: { color: '#fff', fontSize: 11, fontWeight: '700' },
  agregar: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colores.bordeCampo,
    backgroundColor: colores.superficie,
  },
  textoAgregar: { color: colores.primario, fontWeight: '700', textAlign: 'center', padding: 4 },
});
