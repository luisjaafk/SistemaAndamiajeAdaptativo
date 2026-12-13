import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, TouchableOpacity, TextInput, FlatList, KeyboardAvoidingView, Platform, ActivityIndicator, Alert, StyleSheet, Pressable,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { api } from '../api';
import { useAuth } from '../auth';
import { C, DIMS, NIVELES_APOYO, sombra } from '../theme';
import { Pagina, Card, Cargando, Boton, Barra, Vacio, useCarga, Logo } from '../ui';

// =================================================================== MENÚ LATERAL
export function Menu({ navigation }) {
  const items = [
    ['home-outline', 'Inicio', 'Dashboard principal', ['Tabs', { screen: 'Inicio' }]],
    ['bar-chart-outline', 'Mi Progreso', 'Competencias y estadísticas', ['Tabs', { screen: 'Progreso' }]],
    ['notifications-outline', 'Notificaciones', 'Alertas y recordatorios', ['Tabs', { screen: 'Alertas' }]],
    ['radio-button-on-outline', 'Retos', 'Desafíos activos y completados', ['Tabs', { screen: 'Retos' }]],
    ['clipboard-outline', 'Autoevaluación', 'Reflexiona tu aprendizaje', ['Tabs', { screen: 'Evaluar' }]],
    ['map-outline', 'Ruta de Aprendizaje', 'Recursos y estrategias', ['Ruta']],
    ['calendar-outline', 'Planificador Semanal', 'Organiza tus tareas', ['Planificador']],
    ['flag-outline', 'Definir Metas', 'Objetivos SMART', ['Metas']],
    ['chatbubble-ellipses-outline', 'Asistente de estudio', 'Chat con IA', ['Chat']],
    ['person-outline', 'Perfil y Logros', 'Insignias y estadísticas', ['Perfil']],
  ];
  const ir = (destino) => { navigation.goBack(); setTimeout(() => navigation.navigate(...destino), 50); };

  return (
    <View style={{ flex: 1, flexDirection: 'row' }}>
      <View style={s.panel}>
        <LinearGradient colors={[C.verde, C.teal]} style={s.menuCab}>
          <SafeAreaView edges={['top']}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 18 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: '#fff', fontSize: 24, fontWeight: '800' }}>Menú Principal</Text>
                <Text style={{ color: '#D1FAE5', marginTop: 2 }}>Sistema de Andamiaje Adaptativo</Text>
              </View>
              <TouchableOpacity onPress={() => navigation.goBack()}><Ionicons name="close" size={28} color="#fff" /></TouchableOpacity>
            </View>
          </SafeAreaView>
        </LinearGradient>
        <FlatList
          data={items} keyExtractor={(i) => i[1]} contentContainerStyle={{ padding: 12 }}
          renderItem={({ item, index }) => (
            <TouchableOpacity activeOpacity={0.8} onPress={() => ir(item[3])}>
              {index === 0 ? (
                <LinearGradient colors={[C.verde, C.verdeOsc]} style={s.item}>
                  <View style={[s.itemIcono, { backgroundColor: 'rgba(255,255,255,0.25)' }]}><Ionicons name={item[0]} size={22} color="#fff" /></View>
                  <View><Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }}>{item[1]}</Text><Text style={{ color: '#D1FAE5', fontSize: 12 }}>{item[2]}</Text></View>
                </LinearGradient>
              ) : (
                <View style={s.item}>
                  <View style={s.itemIcono}><Ionicons name={item[0]} size={22} color={C.teal} /></View>
                  <View><Text style={{ color: C.texto, fontWeight: '700', fontSize: 16 }}>{item[1]}</Text><Text style={{ color: C.gris, fontSize: 12 }}>{item[2]}</Text></View>
                </View>
              )}
            </TouchableOpacity>
          )}
        />
        <View style={s.menuPie}>
          <Text style={{ color: C.gris }}>Universidad de Nariño</Text>
          <Text style={{ color: C.gris }}>Programa de Informática</Text>
        </View>
      </View>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' }} onPress={() => navigation.goBack()} />
    </View>
  );
}

// =================================================================== PERFIL Y LOGROS
export function Perfil() {
  const { user, salir } = useAuth();
  const inicio = useCarga(() => api.get('/inicio'));
  const prog = useCarga(() => api.get('/progreso'));
  const retos = useCarga(() => api.get('/retos'));
  const hist = useCarga(() => api.get('/andamios/historial'));

  const d = inicio.data;
  const ini = ((user?.nombre?.[0] || '?') + (user?.apellido?.[0] || '')).toUpperCase();

  const confirmarSalir = () => Alert.alert('Cerrar sesión', '¿Quieres salir de tu cuenta?', [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Salir', style: 'destructive', onPress: salir },
  ]);

  return (
    <Pagina refresh={inicio}>
      <Card style={{ alignItems: 'center' }}>
        <LinearGradient colors={[C.verde, C.teal]} style={s.avatar}><Text style={{ color: '#fff', fontSize: 30, fontWeight: '800' }}>{ini}</Text></LinearGradient>
        <Text style={{ fontSize: 22, fontWeight: '800', color: C.texto, marginTop: 10 }}>{user?.nombre} {user?.apellido}</Text>
        <Text style={{ color: C.gris }}>{user?.email}</Text>
        {d && <Text style={{ color: C.verdeOsc, fontWeight: '800', marginTop: 6 }}>Nivel {d.usuario.nivel.nombre} · {d.usuario.puntos} puntos</Text>}
      </Card>

      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Card style={s.stat}><Text style={{ fontSize: 26 }}>🔥</Text><Text style={s.statNum}>{prog.data?.racha ?? 0}</Text><Text style={s.statTxt}>Días de racha</Text></Card>
        <Card style={s.stat}><Text style={{ fontSize: 26 }}>✅</Text><Text style={s.statNum}>{prog.data?.actividades_completadas ?? 0}</Text><Text style={s.statTxt}>Actividades</Text></Card>
      </View>

      <Text style={s.seccion}>🏅 Logros</Text>
      {!retos.data ? <Cargando error={retos.error} /> : retos.data.completados.length === 0
        ? <Vacio texto="Completa retos para ganar insignias." />
        : retos.data.completados.map((r) => (
          <View key={r.id} style={s.logro}>
            <View style={s.medalla}><Ionicons name="ribbon" size={22} color="#B45309" /></View>
            <View style={{ flex: 1, marginLeft: 12 }}><Text style={{ fontWeight: '800', color: C.texto }}>{r.titulo}</Text><Text style={{ color: C.gris, fontSize: 12 }}>+{r.puntos} puntos</Text></View>
          </View>
        ))}

      {/* Transparencia del sistema adaptativo: el estudiante ve su nivel de apoyo y por qué cambia */}
      <Text style={s.seccion}>🧭 Tu nivel de apoyo</Text>
      <Card>
        <Text style={{ color: C.gris, fontSize: 13, marginBottom: 12 }}>
          El sistema te acompaña más cuando lo necesitas y reduce las ayudas a medida que ganas autonomía.
        </Text>
        {hist.data && Object.keys(DIMS).map((k) => {
          const n = hist.data.niveles_apoyo[k] ?? 0;
          return (
            <View key={k} style={{ marginBottom: 12 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                <Text style={{ color: C.texto, fontWeight: '600' }}>{DIMS[k].label}</Text>
                <Text style={{ color: DIMS[k].color, fontWeight: '800' }}>{NIVELES_APOYO[n]}</Text>
              </View>
              <Barra pct={(n / 3) * 100} color={DIMS[k].color} />
            </View>
          );
        })}
      </Card>

      <Boton titulo="Cerrar sesión" variante="borde" color={C.rojo} onPress={confirmarSalir} />
    </Pagina>
  );
}

// =================================================================== CHAT CON EL ASISTENTE (IA)
const SUGERENCIAS = ['Ayúdame a planificar mi semana', '¿Cómo voy con mis actividades?', '¿Qué puedo mejorar?'];

export function Chat({ navigation }) {
  const insets = useSafeAreaInsets();
  const [mensajes, setMensajes] = useState([]);
  const [nivel, setNivel] = useState('');
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(null);
  const lista = useRef(null);

  const cargar = async () => {
    try { const d = await api.get('/chat'); setMensajes(d.mensajes); setNivel(d.nivel_apoyo); }
    catch (e) { setError(e.message); }
  };
  useEffect(() => { cargar(); }, []);

  useEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity onPress={() => Alert.alert('Nueva conversación', '¿Borrar el historial del chat?', [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Borrar', style: 'destructive', onPress: async () => { await api.del('/chat').catch(() => {}); setMensajes([]); } },
        ])}><Ionicons name="trash-outline" size={22} color={C.gris} /></TouchableOpacity>
      ),
    });
  }, []); // eslint-disable-line

  const enviar = async (t) => {
    const msg = (t ?? texto).trim();
    if (!msg || enviando) return;
    setTexto(''); setEnviando(true);
    setMensajes((m) => [...m, { id: 'tmp' + Date.now(), rol: 'user', contenido: msg }]);
    try {
      const r = await api.post('/chat', { mensaje: msg });
      setMensajes((m) => [...m.filter((x) => !String(x.id).startsWith('tmp')), r.usuario, r.asistente]);
    } catch (e) {
      setMensajes((m) => [...m, { id: 'err' + Date.now(), rol: 'assistant', contenido: '⚠️ ' + e.message }]);
    } finally { setEnviando(false); }
  };

  useEffect(() => { setTimeout(() => lista.current?.scrollToEnd({ animated: true }), 100); }, [mensajes, enviando]);

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: '#F8F7FF' }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 80}>
      {!!nivel && (
        <View style={s.chatNivel}>
          <Ionicons name="bulb-outline" size={14} color={C.morado} />
          <Text style={{ color: C.morado, fontSize: 12, marginLeft: 6 }}>Nivel de apoyo actual: {nivel}</Text>
        </View>
      )}
      {error && <Text style={{ color: C.rojo, textAlign: 'center', padding: 10 }}>{error}</Text>}
      <FlatList
        ref={lista} data={mensajes} keyExtractor={(m) => String(m.id)} contentContainerStyle={{ padding: 14, paddingBottom: 6 }}
        ListEmptyComponent={
          <View style={{ alignItems: 'center', marginTop: 30 }}>
            <Logo size={70} />
            <Text style={{ fontSize: 18, fontWeight: '800', color: C.texto, marginTop: 12 }}>Asistente de estudio</Text>
            <Text style={{ color: C.gris, textAlign: 'center', marginTop: 6, paddingHorizontal: 20 }}>
              Te ayudo a dividir tus actividades, revisar tu avance y decidir qué mejorar. Tú tomas las decisiones; yo te acompaño.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={[s.burbuja, item.rol === 'user' ? s.mia : s.suya]}>
            <Text style={{ color: item.rol === 'user' ? '#fff' : C.texto, lineHeight: 21 }}>{item.contenido}</Text>
          </View>
        )}
        ListFooterComponent={enviando ? <View style={[s.burbuja, s.suya]}><ActivityIndicator color={C.morado} /></View> : null}
      />
      {mensajes.length === 0 && (
        <View style={{ paddingHorizontal: 12, flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
          {SUGERENCIAS.map((t) => (
            <TouchableOpacity key={t} style={s.sug} onPress={() => enviar(t)}><Text style={{ color: C.morado, fontSize: 13 }}>{t}</Text></TouchableOpacity>
          ))}
        </View>
      )}
      <View style={[s.entrada, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        <TextInput
          style={s.campoChat} placeholder="Escribe tu mensaje…" placeholderTextColor="#9CA3AF"
          value={texto} onChangeText={setTexto} multiline maxLength={1000}
        />
        <TouchableOpacity style={[s.enviar, (!texto.trim() || enviando) && { opacity: 0.4 }]} disabled={!texto.trim() || enviando} onPress={() => enviar()}>
          <Ionicons name="send" size={20} color="#fff" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  panel: { width: '84%', backgroundColor: '#fff' },
  menuCab: { borderBottomRightRadius: 0 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12, borderRadius: 16, marginBottom: 4 },
  itemIcono: { width: 42, height: 42, borderRadius: 12, backgroundColor: '#F0FDFA', alignItems: 'center', justifyContent: 'center' },
  menuPie: { padding: 16, borderTopWidth: 1, borderTopColor: C.borde, alignItems: 'center' },
  avatar: { width: 84, height: 84, borderRadius: 42, alignItems: 'center', justifyContent: 'center' },
  stat: { flex: 1, alignItems: 'center', marginBottom: 14 },
  statNum: { fontSize: 24, fontWeight: '800', color: C.texto },
  statTxt: { color: C.gris, fontSize: 12 },
  seccion: { fontSize: 17, fontWeight: '800', color: C.texto, marginVertical: 8 },
  logro: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFBEB', borderRadius: 14, padding: 12, marginBottom: 10 },
  medalla: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#FDE68A', alignItems: 'center', justifyContent: 'center' },
  chatNivel: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 6, backgroundColor: '#F5F3FF' },
  burbuja: { maxWidth: '86%', borderRadius: 18, padding: 12, marginBottom: 10 },
  mia: { alignSelf: 'flex-end', backgroundColor: C.morado, borderBottomRightRadius: 4 },
  suya: { alignSelf: 'flex-start', backgroundColor: '#fff', borderBottomLeftRadius: 4, ...sombra },
  sug: { borderWidth: 1, borderColor: '#C4B5FD', borderRadius: 18, paddingHorizontal: 12, paddingVertical: 7, backgroundColor: '#fff' },
  entrada: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 10, paddingTop: 8, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: C.borde, gap: 8 },
  campoChat: { flex: 1, maxHeight: 110, backgroundColor: '#F3F4F6', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 10, color: C.texto, fontSize: 15 },
  enviar: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.morado, alignItems: 'center', justifyContent: 'center' },
});
