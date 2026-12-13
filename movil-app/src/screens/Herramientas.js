import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, Alert, Modal, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../api';
import { C, DIMS, NIVELES_APOYO, sombra } from '../theme';
import { Pagina, Card, Cargando, Boton, Chip, Barra, Vacio, useCarga, fmtFecha, fechaMas, estaVencida } from '../ui';

// Selector rápido de fecha límite (evita usar un calendario complejo)
function SelectorFecha({ valor, onChange }) {
  const opciones = [['Hoy', fechaMas(0)], ['Mañana', fechaMas(1)], ['En 3 días', fechaMas(3)], ['En 1 semana', fechaMas(7)], ['Sin fecha', null]];
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 8 }}>
      {opciones.map(([t, f]) => {
        const activo = valor === f;
        return (
          <TouchableOpacity key={t} onPress={() => onChange(f)} style={[s.opcion, activo && { backgroundColor: C.verde, borderColor: C.verde }]}>
            <Text style={{ color: activo ? '#fff' : C.gris, fontWeight: '600', fontSize: 13 }}>{t}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

// Ventana para registrar una sesión de estudio (ej. un Pomodoro)
function ModalSesion({ visible, onCerrar, actividadId }) {
  const guardar = async (minutos) => {
    try {
      await api.post('/sesiones', { minutos, actividad_id: actividadId || null });
      onCerrar();
      Alert.alert('Sesión registrada ✅', `Se registraron ${minutos} minutos de estudio. +5 puntos.`);
    } catch (e) { Alert.alert('Error', e.message); }
  };
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCerrar}>
      <View style={s.modalFondo}>
        <View style={s.modal}>
          <Text style={{ fontSize: 18, fontWeight: '800', color: C.texto }}>Registrar sesión de estudio</Text>
          <Text style={{ color: C.gris, marginVertical: 8 }}>¿Cuántos minutos estudiaste?</Text>
          <View style={{ flexDirection: 'row', gap: 10, marginVertical: 8 }}>
            {[25, 45, 60, 90].map((m) => <Boton key={m} titulo={`${m}`} chico onPress={() => guardar(m)} style={{ flex: 1 }} />)}
          </View>
          <Boton titulo="Cancelar" variante="borde" color="#D1D5DB" chico onPress={onCerrar} />
        </View>
      </View>
    </Modal>
  );
}

// =================================================================== PLANIFICADOR
export function Planificador({ navigation }) {
  const c = useCarga(() => api.get('/actividades'));
  const [titulo, setTitulo] = useState('');
  const [fecha, setFecha] = useState(fechaMas(3));
  const [agregando, setAgregando] = useState(false);
  const [sesion, setSesion] = useState(false);

  const agregar = async () => {
    setAgregando(true);
    try {
      const a = await api.post('/actividades', { titulo: titulo.trim(), fecha_limite: fecha });
      setTitulo('');
      navigation.navigate('Actividad', { id: a.id, nueva: true }); // el asistente propone cómo dividirla
    } catch (e) { Alert.alert('Error', e.message); } finally { setAgregando(false); }
  };

  const lista = c.data || [];
  return (
    <Pagina refresh={c}>
      <Card>
        <Text style={s.tit}>➕ Agregar actividad</Text>
        <TextInput style={s.input} placeholder="Ej: Entregar taller de bases de datos" placeholderTextColor="#9CA3AF" value={titulo} onChangeText={setTitulo} />
        <Text style={{ color: C.gris, marginTop: 8 }}>Fecha límite</Text>
        <SelectorFecha valor={fecha} onChange={setFecha} />
        <Boton titulo="Agregar y planificar con el asistente" disabled={titulo.trim().length < 3} cargando={agregando} onPress={agregar} />
      </Card>

      <TouchableOpacity style={s.sesionBtn} onPress={() => setSesion(true)}>
        <Ionicons name="timer-outline" size={20} color={C.teal} />
        <Text style={{ color: C.teal, fontWeight: '700', marginLeft: 8 }}>Registrar sesión de estudio</Text>
      </TouchableOpacity>

      <Text style={s.seccion}>📋 Mis actividades</Text>
      {!c.data ? <Cargando error={c.error} onReintentar={c.cargar} /> : lista.length === 0 ? (
        <Vacio texto="Aún no tienes actividades. ¡Agrega la primera!" />
      ) : lista.map((a) => {
        const hecha = a.estado === 'completada';
        const vencida = !hecha && estaVencida(a.fecha_limite);
        return (
          <TouchableOpacity key={a.id} activeOpacity={0.85} style={[s.act, hecha && { opacity: 0.7 }]} onPress={() => navigation.navigate('Actividad', { id: a.id })}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Ionicons name={hecha ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={hecha ? C.verde : '#9CA3AF'} />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={[{ fontWeight: '700', fontSize: 16, color: C.texto }, hecha && { textDecorationLine: 'line-through' }]}>{a.titulo}</Text>
                <Text style={{ color: vencida ? C.rojo : C.gris, fontSize: 13 }}>
                  {vencida ? '⚠️ Vencida · ' : '📅 '}{fmtFecha(a.fecha_limite)}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
            </View>
            <View style={{ marginTop: 10 }}>
              {a.pasos.length === 0 && !hecha
                ? <Text style={{ color: C.morado, fontSize: 12 }}>💡 Sin pasos: toca para dividirla con el asistente</Text>
                : <><Barra pct={a.progreso} /><Text style={{ fontSize: 12, color: C.gris, marginTop: 4 }}>{a.progreso}% · {a.pasos.filter((p) => p.completado).length}/{a.pasos.length} pasos</Text></>}
            </View>
          </TouchableOpacity>
        );
      })}
      <ModalSesion visible={sesion} onCerrar={() => { setSesion(false); c.cargar(); }} />
    </Pagina>
  );
}

// =================================================================== DETALLE DE ACTIVIDAD
export function Actividad({ route, navigation }) {
  const { id, nueva } = route.params;
  const c = useCarga(() => api.get(`/actividades/${id}`));
  const a = c.data;
  const [sug, setSug] = useState(null);       // propuesta del asistente
  const [pensando, setPensando] = useState(false);
  const [nuevoPaso, setNuevoPaso] = useState('');
  const [sesion, setSesion] = useState(false);
  const [revisando, setRevisando] = useState(false);
  const pedida = useRef(false);

  const pedirSugerencia = async () => {
    setPensando(true);
    try { setSug(await api.post(`/actividades/${id}/sugerir-pasos`)); }
    catch (e) { Alert.alert('Error', e.message); } finally { setPensando(false); }
  };

  // Si venimos de crear la actividad, el asistente propone la división automáticamente
  useEffect(() => {
    if (nueva && a && a.pasos.length === 0 && !pedida.current) { pedida.current = true; pedirSugerencia(); }
  }, [a]); // eslint-disable-line

  useEffect(() => { if (a) navigation.setOptions({ title: a.titulo.length > 24 ? a.titulo.slice(0, 24) + '…' : a.titulo }); }, [a]); // eslint-disable-line

  const guardarPasos = async (lista) => {
    try { c.setData(await api.post(`/actividades/${id}/pasos`, { pasos: lista })); setSug(null); setNuevoPaso(''); }
    catch (e) { Alert.alert('Error', e.message); }
  };

  const alternar = async (paso) => {
    try {
      const antes = a.estado;
      const nueva = await api.patch(`/pasos/${paso.id}`);
      c.setData(nueva);
      if (antes !== 'completada' && nueva.estado === 'completada') Alert.alert('🎉 ¡Actividad completada!', 'Pide tu revisión para ver qué puedes mejorar en las siguientes.');
    } catch (e) { Alert.alert('Error', e.message); }
  };

  const revisar = async () => {
    setRevisando(true);
    try { const r = await api.post(`/actividades/${id}/revision`); c.setData({ ...a, revision: r.revision }); }
    catch (e) { Alert.alert('Error', e.message); } finally { setRevisando(false); }
  };

  const eliminar = () => Alert.alert('Eliminar actividad', '¿Seguro que quieres eliminarla?', [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Eliminar', style: 'destructive', onPress: async () => { try { await api.del(`/actividades/${id}`); navigation.goBack(); } catch (e) { Alert.alert('Error', e.message); } } },
  ]);

  if (!a) return <Pagina><Cargando error={c.error} onReintentar={c.cargar} /></Pagina>;
  const hecha = a.estado === 'completada';
  const quitar = (i) => setSug({ ...sug, pasos: sug.pasos.filter((_, j) => j !== i) });

  return (
    <Pagina refresh={c}>
      <Card>
        <Text style={{ fontSize: 20, fontWeight: '800', color: C.texto }}>{a.titulo}</Text>
        <Text style={{ color: !hecha && estaVencida(a.fecha_limite) ? C.rojo : C.gris, marginVertical: 6 }}>📅 {fmtFecha(a.fecha_limite)}</Text>
        <Barra pct={a.progreso} />
        <Text style={{ color: C.gris, fontSize: 12, marginTop: 4 }}>{a.progreso}% completado</Text>
      </Card>

      {/* ---------- Propuesta del asistente (andamio de previsión) ---------- */}
      {pensando && <Card><Text style={{ color: C.morado }}>🤖 El asistente está pensando cómo dividir tu actividad…</Text></Card>}
      {sug && (
        <Card style={{ borderWidth: 1.5, borderColor: '#C4B5FD', backgroundColor: '#FAF5FF' }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
            <Text style={{ fontWeight: '800', color: C.morado, fontSize: 16 }}>🤖 Propuesta del asistente</Text>
            <Chip texto={`Apoyo: ${NIVELES_APOYO[sug.nivel]}`} color={C.morado} bg="#EDE9FE" />
          </View>
          <Text style={{ color: C.texto, lineHeight: 20, marginBottom: 10 }}>{sug.mensaje}</Text>
          {sug.pasos.map((p, i) => (
            <View key={i} style={s.sugPaso}>
              <Text style={{ flex: 1, color: C.texto }}>{i + 1}. {p}</Text>
              <TouchableOpacity onPress={() => quitar(i)}><Ionicons name="close-circle" size={22} color="#9CA3AF" /></TouchableOpacity>
            </View>
          ))}
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
            {sug.pasos.length > 0 && <Boton titulo="Usar estos pasos" chico color={C.morado} onPress={() => guardarPasos(sug.pasos)} />}
            <Boton titulo="Otra propuesta" chico variante="borde" color={C.morado} onPress={pedirSugerencia} />
            <Boton titulo="Cerrar" chico variante="borde" color="#D1D5DB" onPress={() => setSug(null)} />
          </View>
        </Card>
      )}

      {/* ---------- Pasos (ejecución y monitoreo) ---------- */}
      <Card>
        <Text style={s.tit}>✅ Pasos</Text>
        {a.pasos.length === 0 && !sug && (
          <>
            <Vacio texto="Aún no tiene pasos. Divide la actividad en partes pequeñas." />
            <Boton titulo="💡 Pedir ayuda al asistente" variante="borde" color={C.morado} onPress={pedirSugerencia} cargando={pensando} />
          </>
        )}
        {a.pasos.map((p) => (
          <TouchableOpacity key={p.id} style={s.paso} onPress={() => alternar(p)}>
            <Ionicons name={p.completado ? 'checkbox' : 'square-outline'} size={26} color={p.completado ? C.verde : '#9CA3AF'} />
            <Text style={[{ flex: 1, marginLeft: 10, color: C.texto, fontSize: 15 }, p.completado && { textDecorationLine: 'line-through', color: C.gris }]}>{p.titulo}</Text>
          </TouchableOpacity>
        ))}
        {!hecha && (
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
            <TextInput style={[s.input, { flex: 1 }]} placeholder="Agregar un paso propio…" placeholderTextColor="#9CA3AF" value={nuevoPaso} onChangeText={setNuevoPaso} />
            <Boton titulo="Añadir" chico disabled={nuevoPaso.trim().length < 2} onPress={() => guardarPasos([nuevoPaso.trim()])} />
          </View>
        )}
      </Card>

      {/* ---------- Revisión (autorreflexión) ---------- */}
      {(hecha || a.revision) && (
        <Card style={{ backgroundColor: '#ECFDF5' }}>
          <Text style={s.tit}>🔎 Revisión de tu progreso</Text>
          {a.revision
            ? <Text style={{ color: C.texto, lineHeight: 21 }}>{a.revision}</Text>
            : <Text style={{ color: C.gris, marginBottom: 10 }}>Descubre qué salió bien, qué mejorar y qué llevar a tus próximas actividades.</Text>}
          <Boton titulo={a.revision ? 'Volver a generar' : 'Pedir revisión'} chico style={{ marginTop: 10 }} cargando={revisando} onPress={revisar} />
        </Card>
      )}

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Boton titulo="⏱ Registrar sesión" variante="borde" color={C.teal} chico style={{ flex: 1 }} onPress={() => setSesion(true)} />
        <Boton titulo="🗑 Eliminar" variante="borde" color={C.rojo} chico style={{ flex: 1 }} onPress={eliminar} />
      </View>
      <ModalSesion visible={sesion} actividadId={id} onCerrar={() => setSesion(false)} />
    </Pagina>
  );
}

// =================================================================== METAS SMART
export function Metas() {
  const c = useCarga(() => api.get('/metas'));
  const [f, setF] = useState({ titulo: '', especifica: '', medible: '' });
  const [fecha, setFecha] = useState(fechaMas(30));
  const [guardando, setGuardando] = useState(false);

  const crear = async () => {
    setGuardando(true);
    try {
      await api.post('/metas', { ...f, fecha_limite: fecha });
      setF({ titulo: '', especifica: '', medible: '' }); c.cargar();
    } catch (e) { Alert.alert('Error', e.message); } finally { setGuardando(false); }
  };
  const avanzar = async (m, delta) => {
    try { await api.patch(`/metas/${m.id}`, { progreso: Math.max(0, Math.min(100, m.progreso + delta)) }); c.cargar(); }
    catch (e) { Alert.alert('Error', e.message); }
  };
  const borrar = (m) => Alert.alert('Eliminar meta', `¿Eliminar "${m.titulo}"?`, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Eliminar', style: 'destructive', onPress: async () => { await api.del(`/metas/${m.id}`).catch(() => {}); c.cargar(); } },
  ]);

  return (
    <Pagina refresh={c}>
      <Card>
        <Text style={s.tit}>🎯 Nueva meta SMART</Text>
        <TextInput style={s.input} placeholder="Título de la meta" placeholderTextColor="#9CA3AF" value={f.titulo} onChangeText={(v) => setF({ ...f, titulo: v })} />
        <TextInput style={[s.input, { marginTop: 8 }]} placeholder="Específica: ¿qué quiero lograr exactamente?" placeholderTextColor="#9CA3AF" value={f.especifica} onChangeText={(v) => setF({ ...f, especifica: v })} />
        <TextInput style={[s.input, { marginTop: 8 }]} placeholder="Medible: ¿cómo sabré que lo logré?" placeholderTextColor="#9CA3AF" value={f.medible} onChangeText={(v) => setF({ ...f, medible: v })} />
        <Text style={{ color: C.gris, marginTop: 8 }}>Plazo</Text>
        <SelectorFecha valor={fecha} onChange={setFecha} />
        <Boton titulo="Guardar meta" disabled={f.titulo.trim().length < 3} cargando={guardando} onPress={crear} />
      </Card>

      <Text style={s.seccion}>Mis metas</Text>
      {!c.data ? <Cargando error={c.error} onReintentar={c.cargar} /> : c.data.length === 0 ? <Vacio texto="Aún no tienes metas." /> : c.data.map((m) => (
        <Card key={m.id}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontWeight: '800', fontSize: 16, color: C.texto, flex: 1 }}>{m.titulo}</Text>
            <TouchableOpacity onPress={() => borrar(m)}><Ionicons name="trash-outline" size={20} color="#9CA3AF" /></TouchableOpacity>
          </View>
          {!!m.especifica && <Text style={{ color: C.gris, marginTop: 4 }}>📌 {m.especifica}</Text>}
          {!!m.medible && <Text style={{ color: C.gris }}>📏 {m.medible}</Text>}
          <Text style={{ color: C.gris, marginBottom: 8 }}>📅 {fmtFecha(m.fecha_limite)}</Text>
          <Barra pct={m.progreso} color={C.naranja} />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
            <Text style={{ color: C.naranja, fontWeight: '800' }}>{m.progreso}%</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Boton titulo="−10%" chico variante="borde" color="#D1D5DB" onPress={() => avanzar(m, -10)} />
              <Boton titulo="+10%" chico color={C.naranja} onPress={() => avanzar(m, 10)} />
            </View>
          </View>
        </Card>
      ))}
    </Pagina>
  );
}

// =================================================================== RUTA DE APRENDIZAJE
const CICLO = {
  planifica:  { t: 'Planifica tus actividades', d: 'Define metas y divide tus actividades en pasos pequeños.', ir: 'Ir al planificador', destino: 'Planificador' },
  ejecuta:    { t: 'Ejecuta tus estrategias', d: 'Aplica las técnicas de estudio y completa tus actividades planificadas.', ir: 'Ir al planificador', destino: 'Planificador' },
  reflexiona: { t: 'Reflexiona sobre tu proceso', d: 'Revisa qué funcionó y qué puedes mejorar en tus próximas actividades.', ir: 'Ir a la autoevaluación', destino: 'Evaluar' },
};

export function Ruta({ navigation }) {
  const rec = useCarga(() => api.get('/recursos'));
  const prog = useCarga(() => api.get('/progreso'));
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(null);

  const ciclo = prog.data?.ciclo_actual || 'planifica';
  const fase = CICLO[ciclo];
  const lista = (rec.data || []).filter((r) => (r.titulo + r.dimension).toLowerCase().includes(q.toLowerCase()));

  const consultar = async (r) => {
    try { await api.post(`/recursos/${r.id}/usar`); } catch (e) {}
    setSel(null);
    Alert.alert('¡Recurso consultado! 📚', 'Aplícalo en tu próxima actividad.');
  };

  const Fase = ({ k, icono, titulo }) => {
    const activo = ciclo === k;
    return (
      <View style={{ flex: 1, alignItems: 'center' }}>
        <View style={[s.fase, activo ? { backgroundColor: C.verde } : { backgroundColor: '#E5E7EB' }]}>
          <Ionicons name={icono} size={24} color={activo ? '#fff' : '#9CA3AF'} />
        </View>
        <Text style={{ fontSize: 12, marginTop: 4, color: activo ? C.verde : C.gris, fontWeight: activo ? '800' : '500' }}>{titulo}</Text>
      </View>
    );
  };

  return (
    <Pagina refresh={rec}>
      <Card>
        <Text style={s.tit}>Tu Progreso en el Ciclo</Text>
        <View style={{ flexDirection: 'row', marginBottom: 14 }}>
          <Fase k="planifica" icono="flag-outline" titulo="Planifica" />
          <Fase k="ejecuta" icono="play-outline" titulo="Ejecuta" />
          <Fase k="reflexiona" icono="bulb-outline" titulo="Reflexiona" />
        </View>
        <View style={{ backgroundColor: '#ECFDF5', borderRadius: 14, padding: 14 }}>
          <Text style={{ fontWeight: '800', color: C.verdeOsc, fontSize: 16 }}>🚀 {fase.t}</Text>
          <Text style={{ color: C.gris, marginVertical: 6 }}>{fase.d}</Text>
          <Boton titulo={fase.ir} chico onPress={() => navigation.navigate(fase.destino)} style={{ alignSelf: 'flex-start' }} />
        </View>
      </Card>

      <Text style={s.seccion}>Recursos y Estrategias</Text>
      <TextInput style={[s.input, { marginBottom: 12, backgroundColor: '#fff' }]} placeholder="🔍 Buscar recursos…" placeholderTextColor="#9CA3AF" value={q} onChangeText={setQ} />
      {!rec.data ? <Cargando error={rec.error} onReintentar={rec.cargar} /> : lista.map((r) => (
        <TouchableOpacity key={r.id} style={s.recurso} activeOpacity={0.85} onPress={() => setSel(r)}>
          <View style={[s.recIcono, { backgroundColor: DIMS[r.dimension]?.bg }]}><Ionicons name={r.icono} size={24} color={DIMS[r.dimension]?.color} /></View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={{ fontWeight: '800', fontSize: 16, color: C.texto }}>{r.titulo}</Text>
            <Text style={{ color: C.gris, fontSize: 13, marginVertical: 3 }} numberOfLines={2}>{r.descripcion}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Chip dim={r.dimension} /><Text style={{ color: '#9CA3AF', fontSize: 12 }}>⏱ {r.minutos} min</Text></View>
          </View>
        </TouchableOpacity>
      ))}

      <Modal visible={!!sel} transparent animationType="slide" onRequestClose={() => setSel(null)}>
        <View style={s.modalFondo}>
          <View style={s.modal}>
            {sel && (
              <>
                <Text style={{ fontSize: 20, fontWeight: '800', color: C.texto }}>{sel.titulo}</Text>
                <View style={{ marginVertical: 8 }}><Chip dim={sel.dimension} /></View>
                <Text style={{ color: C.texto, lineHeight: 21 }}>{sel.descripcion}</Text>
                <Text style={{ color: C.gris, marginVertical: 10 }}>⏱ Tiempo estimado: {sel.minutos} min</Text>
                <Boton titulo="Marcar como consultado" onPress={() => consultar(sel)} />
                <Boton titulo="Cerrar" variante="borde" color="#D1D5DB" style={{ marginTop: 8 }} onPress={() => setSel(null)} />
              </>
            )}
          </View>
        </View>
      </Modal>
    </Pagina>
  );
}

const s = StyleSheet.create({
  tit: { fontSize: 17, fontWeight: '800', color: C.texto, marginBottom: 10 },
  seccion: { fontSize: 17, fontWeight: '800', color: C.texto, marginVertical: 8 },
  input: { borderWidth: 1, borderColor: C.borde, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11, fontSize: 15, color: C.texto, backgroundColor: '#FAFAFA' },
  opcion: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, borderWidth: 1, borderColor: C.borde, backgroundColor: '#fff' },
  sesionBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 12, borderRadius: 14, borderWidth: 1.5, borderColor: C.teal, borderStyle: 'dashed', marginBottom: 12 },
  act: { backgroundColor: '#fff', borderRadius: 16, padding: 14, marginBottom: 12, ...sombra },
  paso: { flexDirection: 'row', alignItems: 'center', paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  sugPaso: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 10, padding: 10, marginBottom: 6 },
  modalFondo: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 24 },
  modal: { backgroundColor: '#fff', borderRadius: 20, padding: 20 },
  fase: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center' },
  recurso: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 16, padding: 14, marginBottom: 12, ...sombra },
  recIcono: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
