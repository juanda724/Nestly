import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Alerta, Boton, Campo, TextoSuave } from '@/components/ui';
import { ErrorApi, mensajeDe } from '@/lib/api';
import { celularValido, normalizarCelular } from '@/lib/formato';
import { useSesion } from '@/lib/sesion';
import { colores } from '@/lib/tema';

type Errores = Partial<Record<'nombre' | 'email' | 'telefono' | 'password', string>>;

function validar(nombre: string, email: string, telefono: string, password: string): Errores {
  const e: Errores = {};
  if (!nombre.trim()) e.nombre = 'Este campo es obligatorio.';
  if (!email.trim()) e.email = 'Este campo es obligatorio.';
  else if (!/^\S+@\S+\.\S+$/.test(email.trim())) e.email = 'Escribe un correo válido, por ejemplo nombre@correo.com.';
  if (telefono.trim() && !celularValido(telefono)) {
    e.telefono = 'Escribe un celular de 10 dígitos que empiece por 3, por ejemplo 3001234567.';
  }
  if (password.length < 8) e.password = 'Debe tener al menos 8 caracteres.';
  return e;
}

export default function PantallaRegistro() {
  const sesion = useSesion();
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [telefono, setTelefono] = useState('');
  const [password, setPassword] = useState('');
  const [verClave, setVerClave] = useState(false);
  const [errores, setErrores] = useState<Errores>({});
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const enviar = async () => {
    const encontrados = validar(nombre, email, telefono, password);
    setErrores(encontrados);
    if (Object.keys(encontrados).length > 0) return;
    setEnviando(true);
    setError(null);
    try {
      await sesion.registrar({
        nombre: nombre.trim(),
        email: email.trim(),
        password,
        telefono: normalizarCelular(telefono) || null,
      });
      router.back();
    } catch (e) {
      setError(mensajeDe(e));
      if (e instanceof ErrorApi) setErrores(e.campos);
      setEnviando(false);
    }
  };

  return (
    <KeyboardAvoidingView style={estilos.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled">
        <TextoSuave>Con una cuenta puedes publicar tus inmuebles. Para buscar no la necesitas.</TextoSuave>
        {error && <Alerta tipo="error">{error}</Alerta>}

        <Campo etiqueta="Nombre completo" value={nombre} onChangeText={setNombre} autoComplete="name" error={errores.nombre} />
        <Campo
          etiqueta="Correo electrónico"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          error={errores.email}
        />
        <Campo
          etiqueta="Celular con WhatsApp"
          opcional
          value={telefono}
          onChangeText={setTelefono}
          keyboardType="phone-pad"
          autoComplete="tel"
          ayuda="Se usará para llenar automáticamente el contacto de tus publicaciones."
          error={errores.telefono}
        />
        <Campo
          etiqueta="Contraseña"
          value={password}
          onChangeText={setPassword}
          secureTextEntry={!verClave}
          autoCapitalize="none"
          autoComplete="new-password"
          ayuda="Mínimo 8 caracteres."
          error={errores.password}
        />
        <Boton
          titulo={verClave ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          variante="secundario"
          pequeno
          onPress={() => setVerClave(!verClave)}
          style={estilos.alinearInicio}
        />

        <Boton titulo="Crear cuenta" cargando={enviando} onPress={enviar} />

        <View style={estilos.pie}>
          <Text style={estilos.textoPie}>¿Ya tienes cuenta?</Text>
          <Boton titulo="Ingresar" variante="secundario" onPress={() => router.replace('/ingresar')} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  flex: { flex: 1 },
  contenido: { padding: 20, gap: 16 },
  alinearInicio: { alignSelf: 'flex-start' },
  pie: { marginTop: 12, gap: 8 },
  textoPie: { textAlign: 'center', color: colores.textoSuave },
});
