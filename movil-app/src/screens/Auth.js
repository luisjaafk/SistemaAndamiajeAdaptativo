import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert, StyleSheet, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../api';
import { useAuth } from '../auth';
import { C } from '../theme';
import { Boton, Logo, Montana } from '../ui';

// ---------------------------------------------------------------- Bienvenida
export function Bienvenida({ navigation }) {
  return (
    <SafeAreaView style={s.fondo}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'space-between', padding: 28 }}>
        <Logo size={80} />
        <View style={{ alignItems: 'center' }}>
          <Text style={s.hola}>¡Hola, estudiante!</Text>
          <Text style={s.lema}>Tu aprendizaje, tu camino y tu futuro.</Text>
        </View>
        <Montana width={300} />
        <View style={{ width: '100%', alignItems: 'center', gap: 14 }}>
          <Boton titulo="Comenzar" variante="borde" onPress={() => navigation.navigate('Login')} style={{ width: '70%' }} />
          <TouchableOpacity onPress={() => navigation.navigate('Registro')}>
            <Text style={{ color: C.gris }}>¿Aún no tienes cuenta? <Text style={{ color: C.teal, fontWeight: '800' }}>Regístrate</Text></Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

// ---------------------------------------------------------------- Campo de texto estilo mockup
function Campo({ placeholder, valor, onChange, secreto, teclado }) {
  return (
    <TextInput
      style={s.campo} placeholder={placeholder} placeholderTextColor="#9CA3AF"
      value={valor} onChangeText={onChange} secureTextEntry={secreto}
      keyboardType={teclado} autoCapitalize={teclado === 'email-address' || secreto ? 'none' : 'words'}
    />
  );
}

// ---------------------------------------------------------------- Login
export function Login({ navigation }) {
  const { entrar } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [cargando, setCargando] = useState(false);

  const enviar = async () => {
    setCargando(true);
    try {
      const r = await api.post('/login', { email: email.trim(), password });
      await entrar(r.token, r.usuario);
    } catch (e) {
      Alert.alert('No se pudo iniciar sesión', e.message);
    } finally { setCargando(false); }
  };

  return (
    <SafeAreaView style={s.fondo}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: 28, alignItems: 'center' }} keyboardShouldPersistTaps="handled">
          <TouchableOpacity style={{ alignSelf: 'flex-start' }} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={28} color={C.texto} />
          </TouchableOpacity>
          <View style={{ marginTop: 10 }}><Logo size={100} /></View>
          <Text style={s.grande}>Iniciar sesión</Text>
          <View style={{ width: '100%', gap: 16, marginTop: 24 }}>
            <Campo placeholder="Correo electrónico" valor={email} onChange={setEmail} teclado="email-address" />
            <Campo placeholder="Contraseña" valor={password} onChange={setPassword} secreto />
          </View>
          <Boton titulo="Iniciar sesión" variante="borde" cargando={cargando} disabled={!email || !password} onPress={enviar} style={{ width: '100%', marginTop: 28 }} />
          <TouchableOpacity style={{ marginTop: 18 }} onPress={() => navigation.navigate('Registro')}>
            <Text style={{ color: C.gris }}>¿Aún no tienes cuenta? <Text style={{ color: C.teal, fontWeight: '800' }}>Regístrate</Text></Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ---------------------------------------------------------------- Registro
export function Registro({ navigation }) {
  const [f, setF] = useState({ nombre: '', apellido: '', email: '', password: '', password_confirmation: '' });
  const [cargando, setCargando] = useState(false);
  const set = (k) => (v) => setF({ ...f, [k]: v });
  const completo = Object.values(f).every((v) => v.trim().length > 0);

  const enviar = async () => {
    if (f.password !== f.password_confirmation) return Alert.alert('Revisa tus datos', 'Las contraseñas no coinciden.');
    setCargando(true);
    try {
      const r = await api.post('/registro', { ...f, email: f.email.trim() });
      navigation.replace('RegistroExitoso', { token: r.token, usuario: r.usuario });
    } catch (e) {
      Alert.alert('No se pudo registrar', e.message);
    } finally { setCargando(false); }
  };

  return (
    <SafeAreaView style={s.fondo}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: 28 }} keyboardShouldPersistTaps="handled">
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={28} color={C.texto} />
          </TouchableOpacity>
          <Text style={[s.grande, { textAlign: 'left', marginTop: 14 }]}>Regístrate</Text>
          <Text style={{ color: C.gris, fontSize: 16, marginBottom: 22 }}>Tu aprendizaje, tu camino y tu futuro.</Text>
          <View style={{ gap: 14 }}>
            <Campo placeholder="Nombre" valor={f.nombre} onChange={set('nombre')} />
            <Campo placeholder="Apellido" valor={f.apellido} onChange={set('apellido')} />
            <Campo placeholder="E-Mail" valor={f.email} onChange={set('email')} teclado="email-address" />
            <Campo placeholder="Contraseña (mínimo 6)" valor={f.password} onChange={set('password')} secreto />
            <Campo placeholder="Confirmar contraseña" valor={f.password_confirmation} onChange={set('password_confirmation')} secreto />
          </View>
          <Boton titulo="Registrarme" variante="borde" disabled={!completo} cargando={cargando} onPress={enviar} style={{ marginTop: 26 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ---------------------------------------------------------------- Registro exitoso
export function RegistroExitoso({ route }) {
  const { entrar } = useAuth();
  const { token, usuario } = route.params;
  return (
    <SafeAreaView style={s.fondo}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28 }}>
        <Logo size={80} />
        <View style={s.check}><Ionicons name="checkmark" size={60} color="#fff" /></View>
        <Text style={[s.grande, { fontSize: 28 }]}>¡Registro Exitoso!</Text>
        <Text style={{ color: C.gris, textAlign: 'center', fontSize: 16, marginTop: 10, lineHeight: 23 }}>
          ¡Felicidades, te has registrado correctamente! Tu cuenta ya está lista para usarse. Empieza tu camino de aprendizaje y desarrollo hoy mismo.
        </Text>
        <Boton titulo="Iniciar sesión" variante="borde" onPress={() => entrar(token, usuario)} style={{ width: '100%', marginTop: 34 }} />
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: '#fff' },
  hola: { fontSize: 32, fontWeight: '800', color: C.texto },
  lema: { fontSize: 16, color: C.gris, marginTop: 6, textAlign: 'center' },
  grande: { fontSize: 34, fontWeight: '800', color: C.texto, textAlign: 'center', marginTop: 14 },
  campo: { borderWidth: 2, borderColor: C.cian, borderRadius: 16, paddingHorizontal: 18, paddingVertical: 13, fontSize: 17, color: C.texto, backgroundColor: '#fff' },
  check: { width: 110, height: 110, borderRadius: 55, backgroundColor: '#34D399', alignItems: 'center', justifyContent: 'center', marginVertical: 22 },
});
