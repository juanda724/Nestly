import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Alerta, Boton, Campo, TextoSuave } from '@/components/ui';
import { mensajeDe } from '@/lib/api';
import { useSesion } from '@/lib/sesion';
import { colores } from '@/lib/tema';

export default function PantallaIngresar() {
  const { expirada } = useLocalSearchParams<{ expirada?: string }>();
  const sesion = useSesion();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [verClave, setVerClave] = useState(false);
  const [intento, setIntento] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const errorEmail = intento && !email.trim() ? 'Este campo es obligatorio.' : null;
  const errorClave = intento && !password ? 'Este campo es obligatorio.' : null;

  const enviar = async () => {
    setIntento(true);
    if (!email.trim() || !password) return;
    setEnviando(true);
    setError(null);
    try {
      await sesion.ingresar(email.trim(), password);
      router.back();
    } catch (e) {
      setError(mensajeDe(e));
      setEnviando(false);
    }
  };

  return (
    <KeyboardAvoidingView style={estilos.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled">
        <TextoSuave>Inicia sesión para publicar y administrar tus inmuebles.</TextoSuave>
        {expirada && <Alerta tipo="aviso">Tu sesión venció. Ingresa de nuevo para continuar.</Alerta>}
        {error && <Alerta tipo="error">{error}</Alerta>}

        <Campo
          etiqueta="Correo electrónico"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          textContentType="emailAddress"
          error={errorEmail}
        />
        <Campo
          etiqueta="Contraseña"
          value={password}
          onChangeText={setPassword}
          secureTextEntry={!verClave}
          autoCapitalize="none"
          autoComplete="current-password"
          textContentType="password"
          onSubmitEditing={enviar}
          error={errorClave}
        />
        <Boton
          titulo={verClave ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          variante="secundario"
          pequeno
          onPress={() => setVerClave(!verClave)}
          style={estilos.alinearInicio}
        />

        <Boton titulo="Ingresar" cargando={enviando} onPress={enviar} />

        <View style={estilos.pie}>
          <Text style={estilos.textoPie}>¿No tienes cuenta?</Text>
          <Boton titulo="Crear una cuenta" variante="secundario" onPress={() => router.replace('/registro')} />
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
