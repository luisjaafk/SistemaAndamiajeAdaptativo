import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { api, cargarToken, guardarToken, onSesionExpirada } from './src/api';
import { AuthContext } from './src/auth';
import { C } from './src/theme';
import { Bienvenida, Login, Registro, RegistroExitoso } from './src/screens/Auth';
import { Inicio, Progreso, Alertas, Retos, Evaluar } from './src/screens/Principal';
import { Planificador, Actividad, Metas, Ruta } from './src/screens/Herramientas';
import { Menu, Perfil, Chat } from './src/screens/Otros';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

// Barra inferior con las 5 secciones principales (igual que los mockups)
function Tabs() {
  const iconos = { Inicio: 'home', Progreso: 'bar-chart', Alertas: 'notifications', Retos: 'radio-button-on', Evaluar: 'clipboard' };
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: C.verde,
        tabBarInactiveTintColor: '#9CA3AF',
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarIcon: ({ color, size, focused }) => (
          <Ionicons name={focused ? iconos[route.name] : iconos[route.name] + '-outline'} size={size} color={color} />
        ),
      })}
    >
      <Tab.Screen name="Inicio" component={Inicio} />
      <Tab.Screen name="Progreso" component={Progreso} />
      <Tab.Screen name="Alertas" component={Alertas} />
      <Tab.Screen name="Retos" component={Retos} />
      <Tab.Screen name="Evaluar" component={Evaluar} />
    </Tab.Navigator>
  );
}

const cabecera = { headerTintColor: C.teal, headerTitleStyle: { color: C.texto, fontWeight: '700' }, headerShadowVisible: false, headerStyle: { backgroundColor: C.fondo } };

export default function App() {
  const [user, setUser] = useState(null);
  const [listo, setListo] = useState(false);

  const salirLocal = async () => { await guardarToken(null); setUser(null); };

  // Al abrir la app: si hay un token guardado, recupera al usuario
  useEffect(() => {
    onSesionExpirada(salirLocal);
    (async () => {
      try {
        if (await cargarToken()) setUser(await api.get('/yo'));
      } catch (e) { /* token inválido o sin conexión: se muestra el login */ }
      setListo(true);
    })();
  }, []);

  const auth = useMemo(() => ({
    user,
    entrar: async (token, usuario) => { await guardarToken(token); setUser(usuario); },
    salir: async () => { try { await api.post('/logout'); } catch (e) {} await salirLocal(); },
  }), [user]);

  if (!listo) {
    return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator size="large" color={C.verde} /></View>;
  }

  return (
    <SafeAreaProvider>
      <AuthContext.Provider value={auth}>
        <NavigationContainer>
          <StatusBar style="dark" />
          {user ? (
            <Stack.Navigator screenOptions={cabecera}>
              <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
              <Stack.Screen name="Menu" component={Menu} options={{ headerShown: false, presentation: 'transparentModal', animation: 'fade' }} />
              <Stack.Screen name="Ruta" component={Ruta} options={{ title: 'Ruta de Aprendizaje 🗺️' }} />
              <Stack.Screen name="Planificador" component={Planificador} options={{ title: 'Planificador Semanal' }} />
              <Stack.Screen name="Actividad" component={Actividad} options={{ title: 'Actividad' }} />
              <Stack.Screen name="Metas" component={Metas} options={{ title: 'Metas SMART' }} />
              <Stack.Screen name="Perfil" component={Perfil} options={{ title: 'Perfil y Logros' }} />
              <Stack.Screen name="Chat" component={Chat} options={{ title: 'Asistente de estudio' }} />
            </Stack.Navigator>
          ) : (
            <Stack.Navigator screenOptions={{ headerShown: false }}>
              <Stack.Screen name="Bienvenida" component={Bienvenida} />
              <Stack.Screen name="Login" component={Login} />
              <Stack.Screen name="Registro" component={Registro} />
              <Stack.Screen name="RegistroExitoso" component={RegistroExitoso} />
            </Stack.Navigator>
          )}
        </NavigationContainer>
      </AuthContext.Provider>
    </SafeAreaProvider>
  );
}
