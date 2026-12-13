import React, { useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, Alert, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { api } from '../api';
import { useAuth } from '../auth';
import { C, DIMS, NIVELES_APOYO, sombra } from '../theme';
import { Screen, Card, Encabezado, Cargando, Boton, Chip, Barra, Anillo, Vacio, useCarga, fmtMin, hace } from '../ui';

// =================================================================== INICIO (dashboard)
export function Inicio({ navigation }) {
  const { user } = useAuth();
  const c = useCarga(() => api.get('/inicio'));
  const d = c.data;

  const responder = async (id, respuesta) => {
    try { await api.patch(`/andamios/${id}/respuesta`, { respuesta }); c.cargar(); }
    catch (e) { Alert.alert('Error', e.message); }
  };

  const acceso = (icono, titulo, sub, color, bg, destino) => (
    <TouchableOpacity key={titulo} style={[s.acceso, { backgroundColor: bg }]} onPress={() => navigation.navigate(destino)}>
      <Ionicons name={icono} size={24} color={color} />
      <Text style={{ fontWeight: '700', color: C.texto, marginTop: 6 }}>{titulo}</Text>
      <Text style={{ fontSize: 12, color: C.gris }}>{sub}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={{ flex: 1 }}>
      <Screen refresh={c} bg="#F0FDF8">
        <Encabezado
          titulo={`¡Bienvenido, ${user?.nombre}! 👋`} sub="Continúa tu camino de aprendizaje"
          derecha={<TouchableOpacity style={s.hamb} onPress={() => navigation.navigate('Menu')}><Ionicons name="menu" size={26} color={C.texto} /></TouchableOpacity>}
        />
        {!d ? <Cargando error={c.error} onReintentar={c.cargar} /> : (
          <>
            <Card>
              <Text style={s.cardTitulo}>Progreso General</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Anillo pct={d.progreso_general} />
                <LinearGradient colors={[C.verde, C.teal]} style={s.nivel}>
                  <Ionicons name="trophy-outline" size={16} color="#fff" />
                  <Text style={{ color: '#D1FAE5', fontSize: 11, marginTop: 4 }}>Nivel Actual</Text>
                  <Text style={{ color: '#fff', fontSize: 20, fontWeight: '800' }}>{d.usuario.nivel.nombre}</Text>
                  {d.usuario.nivel.siguiente && (
                    <>
                      <Text style={{ color: '#D1FAE5', fontSize: 11, marginVertical: 4 }}>Siguiente: {d.usuario.nivel.siguiente} ({d.usuario.nivel.falta_porcentaje}% más)</Text>
                      <Barra pct={d.usuario.nivel.porcentaje} color="#fff" fondo="rgba(255,255,255,0.3)" alto={6} />
                    </>
                  )}
                </LinearGradient>
              </View>
            </Card>

            {/* ===== ANDAMIOS ADAPTATIVOS: lo que decidió el motor de reglas ===== */}
            {d.andamios.map((a) => (
              <Card key={a.id} style={{ borderLeftWidth: 5, borderLeftColor: C.morado }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                  <Ionicons name="bulb" size={20} color={C.morado} />
                  <Text style={[s.cardTitulo, { marginBottom: 0, marginLeft: 8, flex: 1 }]}>{a.titulo}</Text>
                  <Chip texto={`Apoyo: ${a.nivel_nombre}`} color={C.morado} bg="#EDE9FE" />
                </View>
                <Text style={{ color: C.texto, lineHeight: 20 }}>{a.mensaje}</Text>
                {!!a.pregunta && <Text style={{ color: C.gris, fontStyle: 'italic', marginTop: 8 }}>💭 {a.pregunta}</Text>}
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
                  <Boton titulo="Me ayudó" chico onPress={() => responder(a.id, 'util')} />
                  <Boton titulo="Ahora no" chico variante="borde" color="#D1D5DB" onPress={() => responder(a.id, 'ignorado')} />
                  <Boton titulo="Hablar con el asistente" chico variante="borde" color={C.morado} onPress={() => navigation.navigate('Chat')} />
                </View>
              </Card>
            ))}

            {d.reto_activo && (
              <Card>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={s.cardTitulo}>Reto Activo</Text>
                  <Ionicons name="radio-button-on" size={20} color={C.verde} />
                </View>
                <View style={s.retoBox}>
                  <Text style={{ fontWeight: '800', fontSize: 16, color: C.texto }}>{d.reto_activo.titulo}</Text>
                  <Text style={{ color: C.gris, marginVertical: 6 }}>{d.reto_activo.descripcion}</Text>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                    <Text style={{ color: C.gris, fontSize: 12 }}>Progreso</Text>
                    <Text style={{ color: C.verde, fontWeight: '800' }}>{d.reto_activo.porcentaje}%</Text>
                  </View>
                  <Barra pct={d.reto_activo.porcentaje} />
                </View>
              </Card>
            )}

            <View style={{ flexDirection: 'row', gap: 12, marginBottom: 14 }}>
              <Card style={s.stat}><Ionicons name="book-outline" size={22} color={C.morado} /><Text style={s.statNum}>{d.recursos_usados}</Text><Text style={s.statTxt}>Recursos usados</Text></Card>
              <Card style={s.stat}><Ionicons name="trending-up" size={22} color={C.naranja} /><Text style={s.statNum}>{d.horas_semana}h</Text><Text style={s.statTxt}>Esta semana</Text></Card>
            </View>

            <Card>
              <Text style={s.cardTitulo}>Accesos Rápidos</Text>
              <View style={s.grid}>
                {acceso('map-outline', 'Ruta de Aprendizaje', 'Recursos', C.azul, '#EFF6FF', 'Ruta')}
                {acceso('calendar-outline', 'Planificador', 'Tareas', C.morado, '#F5F3FF', 'Planificador')}
                {acceso('flag-outline', 'Mis Metas', 'SMART', C.rojo, '#FEF2F2', 'Metas')}
                {acceso('person-outline', 'Mi Perfil', 'Logros', C.naranja, '#FFFBEB', 'Perfil')}
              </View>
            </Card>
          </>
        )}
      </Screen>
      <TouchableOpacity style={s.fab} onPress={() => navigation.navigate('Chat')}>
        <Ionicons name="chatbubble-ellipses" size={26} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

// =================================================================== PROGRESO
export function Progreso() {
  const c = useCarga(() => api.get('/progreso'));
  const d = c.data;
  return (
    <Screen refresh={c} bg="#F5F8FF">
      <Encabezado titulo="Mi Progreso 📊" sub="Visualiza tu desarrollo académico" />
      {!d ? <Cargando error={c.error} onReintentar={c.cargar} /> : (
        <>
          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
              <Ionicons name="time-outline" size={18} color={C.azul} />
              <Text style={[s.cardTitulo, { marginBottom: 0, marginLeft: 6 }]}>Resumen Semanal</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {[
                [fmtMin(d.semana.minutos_total), 'Tiempo total', '#DBEAFE', '#1D4ED8'],
                [String(d.semana.sesiones), 'Sesiones', '#D1FAE5', '#047857'],
                [fmtMin(d.semana.promedio_dia_min), 'Promedio/día', '#EDE9FE', '#6D28D9'],
              ].map(([v, t, bg, col]) => (
                <View key={t} style={[s.mini, { backgroundColor: bg }]}>
                  <Text style={{ fontWeight: '800', fontSize: 17, color: col }}>{v}</Text>
                  <Text style={{ fontSize: 11, color: C.gris }}>{t}</Text>
                </View>
              ))}
            </View>
          </Card>

          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14 }}>
              <Ionicons name="trending-up" size={18} color={C.verde} />
              <Text style={[s.cardTitulo, { marginBottom: 0, marginLeft: 6 }]}>Competencias Trabajadas</Text>
            </View>
            {Object.keys(DIMS).map((k) => (
              <View key={k} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                <Text style={{ width: 78, fontSize: 11, color: C.gris, textAlign: 'right', marginRight: 8 }}>{DIMS[k].label}</Text>
                <View style={{ flex: 1 }}><Barra pct={d.competencias[k]} color={DIMS[k].color} alto={20} fondo="#F3F4F6" /></View>
              </View>
            ))}
            <View style={{ marginTop: 6 }}>
              {Object.keys(DIMS).map((k) => (
                <View key={k} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 5 }}>
                  <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: DIMS[k].color, marginRight: 8 }} />
                  <Text style={{ flex: 1, color: C.texto }}>{DIMS[k].label}</Text>
                  <Text style={{ color: DIMS[k].color, fontWeight: '800' }}>{d.competencias[k]}%</Text>
                  {d.competencias[k] >= 85 && <Ionicons name="ribbon" size={16} color={C.naranja} style={{ marginLeft: 4 }} />}
                </View>
              ))}
            </View>
          </Card>

          <Card style={{ backgroundColor: '#FFFBEB', flexDirection: 'row', alignItems: 'center' }}>
            <View style={s.medalla}><Ionicons name="ribbon" size={26} color="#B45309" /></View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={{ fontWeight: '800', color: C.texto, fontSize: 16 }}>{d.destacado.titulo} 🎉</Text>
              <Text style={{ color: C.gris, marginTop: 2 }}>{d.destacado.texto}</Text>
            </View>
          </Card>
        </>
      )}
    </Screen>
  );
}

// =================================================================== ALERTAS (notificaciones)
const TIPOS = {
  logro:      { icono: 'checkmark-circle', color: '#10B981', bg: '#ECFDF5' },
  pendiente:  { icono: 'information-circle', color: '#3B82F6', bg: '#EFF6FF' },
  andamio:    { icono: 'bulb', color: '#8B5CF6', bg: '#F5F3FF' },
  fecha:      { icono: 'time', color: '#F59E0B', bg: '#FFFBEB' },
  nivel:      { icono: 'trophy', color: '#10B981', bg: '#ECFDF5' },
  motivacion: { icono: 'flame', color: '#8B5CF6', bg: '#F5F3FF' },
};

export function Alertas({ navigation }) {
  const c = useCarga(() => api.get('/notificaciones'));
  const d = c.data;

  const abrir = async (n) => {
    if (!n.leida) { try { await api.patch(`/notificaciones/${n.id}/leer`); c.cargar(); } catch (e) {} }
    if (n.tipo === 'andamio') navigation.navigate('Chat');
  };

  return (
    <Screen refresh={c} bg="#FAF5FF">
      <Encabezado titulo="Notificaciones 🔔" sub="Mantente al día con tu progreso" />
      {!d ? <Cargando error={c.error} onReintentar={c.cargar} /> : (
        <>
          <Card style={{ flexDirection: 'row' }}>
            {[['Completados', d.resumen.completados, C.verde], ['Pendientes', d.resumen.pendientes, C.azul], ['Motivaciones', d.resumen.motivaciones, C.morado]].map(([t, n, col]) => (
              <View key={t} style={{ flex: 1, alignItems: 'center' }}>
                <Text style={{ fontSize: 24, fontWeight: '800', color: col }}>{n}</Text>
                <Text style={{ fontSize: 12, color: C.gris }}>{t}</Text>
              </View>
            ))}
          </Card>
          {d.notificaciones.length === 0 && <Vacio texto="Aún no tienes notificaciones." />}
          {d.notificaciones.map((n) => {
            const t = TIPOS[n.tipo] || TIPOS.motivacion;
            return (
              <TouchableOpacity key={n.id} activeOpacity={0.85} onPress={() => abrir(n)}
                style={[s.notif, { backgroundColor: t.bg, borderColor: t.color + '55', opacity: n.leida ? 0.65 : 1 }]}>
                <View style={[s.notifIcono, { backgroundColor: t.color + '22' }]}><Ionicons name={t.icono} size={22} color={t.color} /></View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={{ fontWeight: '800', fontSize: 16, color: C.texto }}>{n.titulo}</Text>
                  <Text style={{ color: C.gris, marginVertical: 3 }}>{n.mensaje}</Text>
                  <Text style={{ color: '#9CA3AF', fontSize: 12 }}>{hace(n.created_at)}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </>
      )}
    </Screen>
  );
}

// =================================================================== RETOS
function TarjetaReto({ r }) {
  const color = DIMS[r.dimension]?.color || C.verde;
  return (
    <View style={[s.reto, { borderLeftColor: color }]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={{ fontWeight: '800', fontSize: 16, color: C.texto, flex: 1 }}>{r.titulo}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}><Ionicons name="trophy-outline" size={14} color={C.naranja} /><Text style={{ color: C.naranja, fontWeight: '800', marginLeft: 3 }}>{r.puntos}</Text></View>
      </View>
      <Text style={{ color: C.gris, marginVertical: 6 }}>{r.descripcion}</Text>
      <Chip dim={r.dimension} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 10, marginBottom: 4 }}>
        <Text style={{ fontSize: 12, color: C.gris }}>Progreso ({r.progreso}/{r.meta_cantidad})</Text>
        <Text style={{ color, fontWeight: '800' }}>{r.porcentaje}%</Text>
      </View>
      <Barra pct={r.porcentaje} color={color} />
    </View>
  );
}

export function Retos() {
  const c = useCarga(() => api.get('/retos'));
  const d = c.data;
  return (
    <Screen refresh={c} bg="#FFF7ED">
      <Encabezado titulo="Retos 🎯" sub="Completa desafíos y gana puntos" />
      {!d ? <Cargando error={c.error} onReintentar={c.cargar} /> : (
        <>
          <Card style={{ flexDirection: 'row' }}>
            {[['radio-button-on', d.activos.length, 'Activos', C.naranja], ['checkmark-circle', d.completados.length, 'Completados', C.verde], ['trophy', d.puntos, 'Puntos', C.naranja]].map(([ic, n, t, col]) => (
              <View key={t} style={{ flex: 1, alignItems: 'center' }}>
                <View style={[s.notifIcono, { backgroundColor: col + '22' }]}><Ionicons name={ic} size={20} color={col} /></View>
                <Text style={{ fontSize: 22, fontWeight: '800', color: C.texto }}>{n}</Text>
                <Text style={{ fontSize: 12, color: C.gris }}>{t}</Text>
              </View>
            ))}
          </Card>
          <Text style={s.seccion}>🔸 Retos Activos</Text>
          {d.activos.length === 0 ? <Vacio texto="¡No tienes retos pendientes!" /> : d.activos.map((r) => <TarjetaReto key={r.id} r={r} />)}
          {d.completados.length > 0 && <Text style={s.seccion}>✅ Retos Completados</Text>}
          {d.completados.map((r) => (
            <View key={r.id} style={s.completado}>
              <Ionicons name="checkmark-circle" size={22} color={C.verde} />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={{ fontWeight: '700', color: C.texto }}>{r.titulo}</Text>
                <Text style={{ fontSize: 12, color: C.verde }}>+{r.puntos} puntos</Text>
              </View>
            </View>
          ))}
        </>
      )}
    </Screen>
  );
}

// =================================================================== AUTOEVALUACIÓN
export function Evaluar() {
  const c = useCarga(() => api.get('/autoevaluaciones'));
  const [resp, setResp] = useState({});
  const [reflexion, setReflexion] = useState('');
  const [enviando, setEnviando] = useState(false);
  const preguntas = c.data?.preguntas || [];

  const valores = Object.values(resp);
  const promedio = valores.length ? (valores.reduce((a, b) => a + b, 0) / valores.length).toFixed(1) : '0.0';
  const completa = preguntas.length > 0 && valores.length === preguntas.length;

  const enviar = async () => {
    setEnviando(true);
    try {
      await api.post('/autoevaluaciones', { respuestas: preguntas.map((_, i) => resp[i]), reflexion });
      Alert.alert('¡Gracias por reflexionar! ⭐', `Tu promedio de hoy fue ${promedio}. +10 puntos.`);
      setResp({}); setReflexion(''); c.cargar();
    } catch (e) { Alert.alert('Error', e.message); } finally { setEnviando(false); }
  };

  return (
    <Screen refresh={c} bg="#F8F7FF">
      <Encabezado titulo="Autoevaluación ⭐" sub="Reflexiona sobre tu aprendizaje hoy" />
      {!c.data ? <Cargando error={c.error} onReintentar={c.cargar} /> : (
        <>
          <Card style={{ alignItems: 'center' }}>
            <Text style={{ color: C.gris }}>Tu Promedio</Text>
            <Text style={{ fontSize: 40, fontWeight: '800', color: C.morado }}>{promedio}</Text>
            <View style={{ flexDirection: 'row' }}>
              {[1, 2, 3, 4, 5].map((n) => <Ionicons key={n} name={Number(promedio) >= n - 0.25 && Number(promedio) > 0 ? 'star' : 'star-outline'} size={20} color={C.naranja} />)}
            </View>
            <Text style={{ color: C.gris, fontSize: 12, marginTop: 4 }}>Basado en tus respuestas</Text>
          </Card>

          {preguntas.map((p, i) => (
            <Card key={i}>
              <Text style={{ fontWeight: '700', fontSize: 16, color: C.texto, marginBottom: 6 }}>{p.texto}</Text>
              <Chip dim={p.dimension} />
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 10, paddingHorizontal: 10 }}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <TouchableOpacity key={n} onPress={() => setResp({ ...resp, [i]: n })} hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}>
                    <Ionicons name={(resp[i] || 0) >= n ? 'star' : 'star-outline'} size={36} color={(resp[i] || 0) >= n ? C.naranja : '#D1D5DB'} />
                  </TouchableOpacity>
                ))}
              </View>
            </Card>
          ))}

          <Card>
            <Text style={{ fontWeight: '700', color: C.morado, marginBottom: 8 }}>💬 Reflexión Personal</Text>
            <TextInput
              style={s.areaTexto} multiline maxLength={500} value={reflexion} onChangeText={setReflexion}
              placeholder="¿Qué aprendiste hoy? ¿Qué podrías mejorar mañana?" placeholderTextColor="#9CA3AF"
            />
            <Text style={{ textAlign: 'right', color: '#9CA3AF', fontSize: 12 }}>{reflexion.length} / 500 caracteres</Text>
          </Card>
          <Boton titulo="Enviar Autoevaluación" disabled={!completa} cargando={enviando} onPress={enviar} color={C.morado} />
        </>
      )}
    </Screen>
  );
}

const s = StyleSheet.create({
  hamb: { width: 46, height: 46, borderRadius: 14, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', ...sombra },
  cardTitulo: { fontSize: 17, fontWeight: '800', color: C.texto, marginBottom: 12 },
  nivel: { width: 160, borderRadius: 16, padding: 12 },
  retoBox: { backgroundColor: '#ECFDF5', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: '#A7F3D0' },
  stat: { flex: 1, alignItems: 'center', marginBottom: 0 },
  statNum: { fontSize: 22, fontWeight: '800', color: C.texto, marginTop: 4 },
  statTxt: { color: C.gris, fontSize: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  acceso: { width: '48%', borderRadius: 14, padding: 14 },
  fab: { position: 'absolute', right: 18, bottom: 18, width: 58, height: 58, borderRadius: 29, backgroundColor: C.morado, alignItems: 'center', justifyContent: 'center', elevation: 6, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 6, shadowOffset: { width: 0, height: 3 } },
  mini: { flex: 1, borderRadius: 14, padding: 12, alignItems: 'center' },
  medalla: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#FDE68A', alignItems: 'center', justifyContent: 'center' },
  notif: { flexDirection: 'row', borderRadius: 16, padding: 14, marginBottom: 12, borderWidth: 1 },
  notifIcono: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  seccion: { fontSize: 17, fontWeight: '800', color: C.texto, marginVertical: 8 },
  reto: { backgroundColor: '#fff', borderRadius: 16, padding: 14, marginBottom: 12, borderLeftWidth: 5, ...sombra },
  completado: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#ECFDF5', borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: '#A7F3D0' },
  areaTexto: { minHeight: 90, borderWidth: 1, borderColor: C.borde, borderRadius: 12, padding: 12, textAlignVertical: 'top', color: C.texto, backgroundColor: '#FAFAFA' },
});
