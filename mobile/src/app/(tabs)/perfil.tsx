import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';

import { RequiereSesion } from '@/components/requiere-sesion';
import { Alerta, Boton, Campo, Panel, TextoSuave } from '@/components/ui';
import { ErrorApi, api, mensajeDe } from '@/lib/api';
import { confirmar } from '@/lib/confirmar';
import { celularValido, normalizarCelular } from '@/lib/formato';
import { useSesion } from '@/lib/sesion';

export default function PantallaPerfil() {
  const sesion = useSesion();
  if (!sesion.usuario) {
    return (
      <RequiereSesion
        titulo="Tu cuenta"
        mensaje="Ingresa o crea una cuenta para publicar inmuebles. Para buscar y contactar propietarios no la necesitas."
      />
    );
  }
  return <FormularioPerfil key={sesion.usuario.id} />;
}

function FormularioPerfil() {
  const sesion = useSesion();
  const usuario = sesion.usuario!;
  const [nombre, setNombre] = useState(usuario.nombre);
  const [telefono, setTelefono] = useState(usuario.telefono ?? '');
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [enviando, setEnviando] = useState(false);
  const [guardado, setGuardado] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const guardar = async () => {
    const encontrados: Record<string, string> = {};
    if (!nombre.trim()) encontrados.nombre = 'Este campo es obligatorio.';
    if (telefono.trim() && !celularValido(telefono)) {
      encontrados.telefono = 'Escribe un celular de 10 dígitos que empiece por 3, por ejemplo 3001234567.';
    }
    setErrores(encontrados);
    setGuardado(false);
    if (Object.keys(encontrados).length > 0) return;

    setEnviando(true);
    setError(null);
    try {
      const actualizado = await api.actualizarPerfil({
        nombre: nombre.trim(),
        telefono: normalizarCelular(telefono) || null,
      });
      await sesion.actualizarUsuario(actualizado);
      setTelefono(actualizado.telefono ?? '');
      setGuardado(true);
    } catch (e) {
      setError(mensajeDe(e));
      if (e instanceof ErrorApi) setErrores(e.campos);
    } finally {
      setEnviando(false);
    }
  };

  const salir = async () => {
    if (await confirmar('Cerrar sesión', '¿Quieres cerrar la sesión en este dispositivo?', 'Cerrar sesión')) {
      await sesion.cerrarSesion();
    }
  };

  return (
    <KeyboardAvoidingView style={estilos.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled">
        <Panel>
          <TextoSuave>{usuario.email}</TextoSuave>
          {guardado && <Alerta tipo="exito">Los cambios se guardaron.</Alerta>}
          {error && <Alerta tipo="error">{error}</Alerta>}
          <Campo etiqueta="Nombre completo" value={nombre} onChangeText={setNombre} error={errores.nombre} />
          <Campo
            etiqueta="Celular con WhatsApp"
            opcional
            value={telefono}
            onChangeText={setTelefono}
            keyboardType="phone-pad"
            ayuda="Se usa para llenar el contacto de las publicaciones nuevas."
            error={errores.telefono}
          />
          <Boton titulo="Guardar cambios" cargando={enviando} onPress={guardar} />
        </Panel>
        <Boton titulo="Cerrar sesión" variante="peligro" onPress={salir} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  flex: { flex: 1 },
  contenido: { padding: 16, gap: 16 },
});
