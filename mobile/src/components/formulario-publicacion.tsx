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
import {
  ETIQUETA_INMUEBLE,
  ETIQUETA_QUIEN_VIVE,
  celularValido,
  correoValido,
  ejemploDescripcion,
  esViviendaCompleta,
  etiquetaConjunto,
  normalizarCelular,
  pesos,
  urlFoto,
} from '@/lib/formato';
import {
  Categoria,
  DireccionSugerida,
  Foto,
  FotoLocal,
  PublicacionDetalle,
  PublicacionRequest,
  ResultadoGeocodificacion,
  QuienVive,
  TipoInmueble,
} from '@/lib/modelos';
import { useSesion } from '@/lib/sesion';
import { colores, radioPequeno } from '@/lib/tema';

import { MapaLeaflet } from './mapa/mapa-leaflet';
import { MapaControl } from './mapa/use-puente-mapa';
import { Alerta, Boton, Campo, Cargando, Opciones, Panel, Subtitulo, TextoSuave } from './ui';

const MAX_FOTOS = 8; // igual que nestly.fotos.max-por-publicacion en la API
const MAX_BYTES_FOTO = 8 * 1024 * 1024;
/** La habitación se elige como tipo de oferta, no como tipo de inmueble. */
const TIPOS_INMUEBLE = (Object.keys(ETIQUETA_INMUEBLE) as TipoInmueble[]).filter((t) => t !== 'HABITACION');
const OPCIONES_QUIEN_VIVE = (Object.keys(ETIQUETA_QUIEN_VIVE) as QuienVive[]).map((q) => ({
  valor: q,
  texto: ETIQUETA_QUIEN_VIVE[q],
}));

type Errores = Record<string, string>;

const soloDigitos = (texto: string) => texto.replace(/\D/g, '');
/** Medidas como 8,5: deja dígitos y un solo separador decimal (punto). */
const soloDecimal = (texto: string) =>
  texto.replace(',', '.').replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1');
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

  // Arriendo, venta o habitación; de ahí salen el tipo de oferta y, en habitaciones, el tipo de inmueble
  const [categoria, setCategoria] = useState<Categoria>('ARRIENDO');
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
  // Solo para habitaciones
  const [banoPrivado, setBanoPrivado] = useState<boolean | null>(null);
  const [amoblada, setAmoblada] = useState<boolean | null>(null);
  const [internet, setInternet] = useState<boolean | null>(null);
  const [alimentacion, setAlimentacion] = useState<boolean | null>(null);
  const [disponibles, setDisponibles] = useState('1');
  const [quienVive, setQuienVive] = useState<QuienVive | null>(null);
  // Locales y oficinas
  const [parqueaderos, setParqueaderos] = useState('');
  const [divisiones, setDivisiones] = useState('');
  // Solo para lotes
  const [frente, setFrente] = useState('');
  const [fondo, setFondo] = useState('');
  const esHabitacion = categoria === 'HABITACION';
  const esArriendo = categoria !== 'VENTA';
  /** Tipo que se va a guardar: la habitación se elige como tipo de oferta. */
  const tipo: TipoInmueble = esHabitacion ? 'HABITACION' : tipoInmueble;
  const esVivienda = esViviendaCompleta(tipo);
  const esLocal = tipo === 'LOCAL';
  const esOficina = tipo === 'OFICINA';
  const esLote = tipo === 'LOTE';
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
    setCategoria(p.categoria);
    // Al pasar una habitación a casa o apartamento se parte de "Apartamento"
    setTipoInmueble(p.tipoInmueble === 'HABITACION' ? 'APARTAMENTO' : p.tipoInmueble);
    setPrecio(String(p.precio));
    setBarrio(p.barrio);
    setDireccion(p.direccion);
    setConjunto(p.nombreConjunto ?? '');
    setPiso(p.piso ? String(p.piso) : '');
    setHabitaciones(p.habitaciones === null ? '' : String(p.habitaciones));
    setBanos(p.banos === null ? '' : String(p.banos));
    setBanoPrivado(p.banoPrivado);
    setAmoblada(p.amoblada);
    setInternet(p.internetIncluido);
    setAlimentacion(p.alimentacionIncluida);
    setDisponibles(p.habitacionesDisponibles ? String(p.habitacionesDisponibles) : '1');
    setQuienVive(p.quienVive);
    setParqueaderos(p.parqueaderos === null ? '' : String(p.parqueaderos));
    setDivisiones(p.divisiones === null ? '' : String(p.divisiones));
    setFrente(p.frenteMetros === null ? '' : String(p.frenteMetros));
    setFondo(p.fondoMetros === null ? '' : String(p.fondoMetros));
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
    const elige = 'Elige una opción.';
    if (esHabitacion) {
      if (banoPrivado === null) e.banoPrivado = elige;
      if (amoblada === null) e.amoblada = elige;
      if (internet === null) e.internetIncluido = elige;
      if (alimentacion === null) e.alimentacionIncluida = elige;
      if (quienVive === null) e.quienVive = elige;
      if (!disponibles) e.habitacionesDisponibles = obligatorio;
      else if (Number(disponibles) < 1 || Number(disponibles) > 20) {
        e.habitacionesDisponibles = 'Escribe un número entre 1 y 20.';
      }
    }
    if (esVivienda) {
      if (!habitaciones) e.habitaciones = obligatorio;
      else if (Number(habitaciones) > 30) e.habitaciones = 'El valor máximo es 30.';
    }
    if (esVivienda || esLocal || esOficina) {
      if (!banos) e.banos = obligatorio;
      else if (Number(banos) > 20) e.banos = 'El valor máximo es 20.';
    }
    if ((esLocal || esOficina) && parqueaderos && Number(parqueaderos) > 100) {
      e.parqueaderos = 'El valor máximo es 100.';
    }
    if (esOficina && divisiones && Number(divisiones) > 100) e.divisiones = 'El valor máximo es 100.';
    if (esLote) {
      if (frente && !(Number(frente) > 0)) e.frenteMetros = 'Debe ser mayor que cero.';
      if (fondo && !(Number(fondo) > 0)) e.fondoMetros = 'Debe ser mayor que cero.';
    }
    if (!esLote && piso && (Number(piso) < 1 || Number(piso) > 60)) e.piso = 'Escribe un piso entre 1 y 60.';
    // En locales, oficinas y lotes el área es obligatoria
    if (!metros && (esLocal || esOficina || esLote)) e.metrosCuadrados = obligatorio;
    else if (metros && Number(metros) < 1) e.metrosCuadrados = 'Debe ser mayor que cero.';
    if (esArriendo && !esLote && servicios === null) e.serviciosIncluidos = elige;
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
      tipoOperacion: esArriendo ? 'ARRIENDO' : 'VENTA',
      tipoInmueble: tipo,
      precio: Number(precio),
      contactoNombre: contactoNombre.trim(),
      contactoTelefono: normalizarCelular(contactoTelefono),
      contactoEmail: contactoEmail.trim() || null,
      barrio: barrio.trim(),
      direccion: direccion.trim(),
      nombreConjunto: conjunto.trim() || null,
      // Solo se envían los datos del tipo elegido (la API descarta los demás de todos modos)
      piso: esLote ? null : entero(piso),
      habitaciones: esVivienda ? Number(habitaciones) : null,
      banos: esVivienda || esLocal || esOficina ? Number(banos) : null,
      metrosCuadrados: entero(metros),
      serviciosIncluidos: esArriendo && !esLote ? servicios : null,
      descripcion: descripcion.trim() || null,
      banoPrivado: esHabitacion ? banoPrivado : null,
      amoblada: esHabitacion ? amoblada : null,
      internetIncluido: esHabitacion ? internet : null,
      alimentacionIncluida: esHabitacion ? alimentacion : null,
      habitacionesDisponibles: esHabitacion ? entero(disponibles) : null,
      quienVive: esHabitacion ? quienVive : null,
      parqueaderos: esLocal || esOficina ? entero(parqueaderos) : null,
      divisiones: esOficina ? entero(divisiones) : null,
      frenteMetros: esLote && frente ? Number(frente) : null,
      fondoMetros: esLote && fondo ? Number(fondo) : null,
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
        if (campos.tipoOperacion) campos.categoria = campos.tipoOperacion;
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
          <Opciones<Categoria>
            etiqueta="Tipo de oferta"
            valor={categoria}
            onCambio={(v) => {
              setCategoria(v);
              limpiarError('categoria');
            }}
            opciones={[
              { valor: 'ARRIENDO', texto: 'Arriendo', color: colores.arriendo },
              { valor: 'VENTA', texto: 'Venta', color: colores.venta },
              { valor: 'HABITACION', texto: 'Habitación en arriendo', color: colores.habitacion },
            ]}
            error={error_('categoria')}
          />
          {esHabitacion ? (
            <TextoSuave>Un cuarto dentro de una casa o un apartamento, con precio mensual.</TextoSuave>
          ) : (
            <Opciones<TipoInmueble>
              etiqueta="Tipo de inmueble"
              valor={tipoInmueble}
              onCambio={setTipoInmueble}
              opciones={TIPOS_INMUEBLE.map((t) => ({ valor: t, texto: ETIQUETA_INMUEBLE[t] }))}
            />
          )}
          <Campo
            etiqueta={esArriendo ? 'Valor del arriendo mensual' : 'Precio de venta'}
            value={precio}
            onChangeText={cambiar('precio', setPrecio, soloDigitos)}
            keyboardType="number-pad"
            placeholder="Ejemplo: 1200000"
            ayuda={
              precio
                ? `${pesos(Number(precio))}${esArriendo ? ' al mes' : ''}`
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
            etiqueta={etiquetaConjunto(tipo)}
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

          {!esLote && (
            <Campo
              etiqueta="Piso"
              opcional
              value={piso}
              onChangeText={cambiar('piso', setPiso, soloDigitos)}
              keyboardType="number-pad"
              ayuda="Ejemplo: 3 para un tercer piso."
              error={error_('piso')}
            />
          )}
        </Panel>

        {/* 3. Características */}
        <Panel>
          <Subtitulo>Características</Subtitulo>
          {esHabitacion ? (
            <>
              <Opciones<boolean>
                etiqueta="Baño"
                valor={banoPrivado}
                onCambio={(v) => { setBanoPrivado(v); limpiarError('banoPrivado'); }}
                opciones={[
                  { valor: true, texto: 'Privado' },
                  { valor: false, texto: 'Compartido' },
                ]}
                error={error_('banoPrivado')}
              />
              <Opciones<boolean>
                etiqueta="¿Está amoblada?"
                valor={amoblada}
                onCambio={(v) => { setAmoblada(v); limpiarError('amoblada'); }}
                opciones={[
                  { valor: true, texto: 'Sí, amoblada' },
                  { valor: false, texto: 'No, sin muebles' },
                ]}
                error={error_('amoblada')}
              />
              <Opciones<boolean>
                etiqueta="¿El internet está incluido?"
                valor={internet}
                onCambio={(v) => { setInternet(v); limpiarError('internetIncluido'); }}
                opciones={[
                  { valor: true, texto: 'Sí, incluido' },
                  { valor: false, texto: 'No' },
                ]}
                error={error_('internetIncluido')}
              />
              <Opciones<boolean>
                etiqueta="¿La alimentación está incluida?"
                valor={alimentacion}
                onCambio={(v) => { setAlimentacion(v); limpiarError('alimentacionIncluida'); }}
                opciones={[
                  { valor: true, texto: 'Sí, incluida' },
                  { valor: false, texto: 'No' },
                ]}
                error={error_('alimentacionIncluida')}
              />
              <Opciones<QuienVive>
                etiqueta="¿Quién vive en el inmueble?"
                valor={quienVive}
                onCambio={(v) => { setQuienVive(v); limpiarError('quienVive'); }}
                opciones={OPCIONES_QUIEN_VIVE}
                error={error_('quienVive')}
              />
              <Campo
                etiqueta="Habitaciones disponibles"
                value={disponibles}
                onChangeText={cambiar('habitacionesDisponibles', setDisponibles, soloDigitos)}
                keyboardType="number-pad"
                ayuda="Cuántas habitaciones iguales se arriendan en el mismo lugar."
                error={error_('habitacionesDisponibles')}
              />
            </>
          ) : esLote ? (
            <>
              <View style={estilos.fila}>
                <View style={estilos.columna}>
                  <Campo
                    etiqueta="Frente en metros"
                    opcional
                    value={frente}
                    onChangeText={cambiar('frenteMetros', setFrente, soloDecimal)}
                    keyboardType="decimal-pad"
                    error={error_('frenteMetros')}
                  />
                </View>
                <View style={estilos.columna}>
                  <Campo
                    etiqueta="Fondo en metros"
                    opcional
                    value={fondo}
                    onChangeText={cambiar('fondoMetros', setFondo, soloDecimal)}
                    keyboardType="decimal-pad"
                    error={error_('fondoMetros')}
                  />
                </View>
              </View>
            </>
          ) : (
            <>
              <View style={estilos.fila}>
                {esVivienda && (
                  <View style={estilos.columna}>
                    <Campo
                      etiqueta="Habitaciones"
                      value={habitaciones}
                      onChangeText={cambiar('habitaciones', setHabitaciones, soloDigitos)}
                      keyboardType="number-pad"
                      error={error_('habitaciones')}
                    />
                  </View>
                )}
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
              {!esVivienda && (
                <View style={estilos.fila}>
                  {esOficina && (
                    <View style={estilos.columna}>
                      <Campo
                        etiqueta="Divisiones"
                        opcional
                        value={divisiones}
                        onChangeText={cambiar('divisiones', setDivisiones, soloDigitos)}
                        keyboardType="number-pad"
                        ayuda="Oficinas o espacios separados."
                        error={error_('divisiones')}
                      />
                    </View>
                  )}
                  <View style={estilos.columna}>
                    <Campo
                      etiqueta="Parqueaderos"
                      opcional
                      value={parqueaderos}
                      onChangeText={cambiar('parqueaderos', setParqueaderos, soloDigitos)}
                      keyboardType="number-pad"
                      error={error_('parqueaderos')}
                    />
                  </View>
                </View>
              )}
            </>
          )}
          <Campo
            etiqueta={esHabitacion ? 'Área de la habitación en m²' : 'Área en m²'}
            opcional={esHabitacion || esVivienda}
            value={metros}
            onChangeText={cambiar('metrosCuadrados', setMetros, soloDigitos)}
            keyboardType="number-pad"
            error={error_('metrosCuadrados')}
          />
          {esArriendo && !esLote && (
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
            placeholder={ejemploDescripcion(tipo)}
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
