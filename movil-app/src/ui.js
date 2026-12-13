import React, { useCallback, useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, RefreshControl, ActivityIndicator, StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import Svg, { Circle, Path, Rect, Polygon, G } from 'react-native-svg';
import { C, DIMS, sombra } from './theme';

// ---------------------------------------------------------------- utilidades
const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

export const fmtMin = (m) => `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`;

export function fmtFecha(f) {
  if (!f) return 'Sin fecha';
  const [y, m, d] = String(f).slice(0, 10).split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return `${DIAS[dt.getDay()]}, ${d} de ${MESES[m - 1]}`;
}

// Fecha local en formato YYYY-MM-DD, sumando n días a hoy
export function fechaMas(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const estaVencida = (f) => !!f && String(f).slice(0, 10) < fechaMas(0);

export function hace(iso) {
  const min = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (min < 1) return 'Hace un momento';
  if (min < 60) return `Hace ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `Hace ${h} ${h === 1 ? 'hora' : 'horas'}`;
  const d = Math.round(h / 24);
  return `Hace ${d} ${d === 1 ? 'día' : 'días'}`;
}

// ---------------------------------------------------------------- carga de datos
// Carga datos de la API cada vez que la pantalla recibe el foco. "fn" no debe depender de estados.
export function useCarga(fn) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const cargar = useCallback(async () => {
    try { setError(null); setData(await fn()); } catch (e) { setError(e.message); }
  }, []); // eslint-disable-line

  useFocusEffect(useCallback(() => { cargar(); }, [cargar]));

  const refrescar = async () => { setRefreshing(true); await cargar(); setRefreshing(false); };
  return { data, error, cargar, refrescar, refreshing, setData };
}

// ---------------------------------------------------------------- contenedores
export function Screen({ children, refresh, bg = C.fondo, style, scroll = true }) {
  const contenido = scroll ? (
    <ScrollView
      contentContainerStyle={[{ padding: 18, paddingBottom: 40 }, style]}
      keyboardShouldPersistTaps="handled"
      refreshControl={refresh ? <RefreshControl refreshing={refresh.refreshing} onRefresh={refresh.refrescar} tintColor={C.verde} /> : undefined}
    >
      {children}
    </ScrollView>
  ) : <View style={[{ flex: 1, padding: 18 }, style]}>{children}</View>;
  return <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: bg }}>{contenido}</SafeAreaView>;
}

// Pantallas dentro del stack (ya tienen barra superior nativa)
export function Pagina({ children, refresh, style, scroll = true }) {
  const contenido = scroll ? (
    <ScrollView
      contentContainerStyle={[{ padding: 18, paddingBottom: 40 }, style]}
      keyboardShouldPersistTaps="handled"
      refreshControl={refresh ? <RefreshControl refreshing={refresh.refreshing} onRefresh={refresh.refrescar} tintColor={C.verde} /> : undefined}
    >
      {children}
    </ScrollView>
  ) : <View style={[{ flex: 1, padding: 18 }, style]}>{children}</View>;
  return <View style={{ flex: 1, backgroundColor: C.fondo }}>{contenido}</View>;
}

export const Card = ({ children, style }) => <View style={[s.card, style]}>{children}</View>;

export function Encabezado({ titulo, sub, derecha }) {
  return (
    <View style={s.encabezado}>
      <View style={{ flex: 1 }}>
        <Text style={s.titulo}>{titulo}</Text>
        {!!sub && <Text style={s.sub}>{sub}</Text>}
      </View>
      {derecha}
    </View>
  );
}

export const Seccion = ({ children, icono }) => (
  <Text style={s.seccion}>{children}</Text>
);

export function Cargando({ error, onReintentar }) {
  if (error) {
    return (
      <Card style={{ alignItems: 'center' }}>
        <Text style={{ color: C.rojo, textAlign: 'center', marginBottom: 10 }}>{error}</Text>
        {onReintentar && <Boton titulo="Reintentar" onPress={onReintentar} chico />}
      </Card>
    );
  }
  return <ActivityIndicator color={C.verde} size="large" style={{ marginTop: 40 }} />;
}

// ---------------------------------------------------------------- elementos
export function Boton({ titulo, onPress, disabled, variante = 'lleno', chico, cargando, style, color }) {
  const lleno = variante === 'lleno';
  const bg = disabled ? '#D1D5DB' : (color || C.verde);
  return (
    <TouchableOpacity
      activeOpacity={0.8} onPress={onPress} disabled={disabled || cargando}
      style={[s.boton, chico && { paddingVertical: 8, paddingHorizontal: 14 },
        lleno ? { backgroundColor: bg } : { borderWidth: 2, borderColor: disabled ? '#D1D5DB' : (color || C.cian), backgroundColor: '#fff' }, style]}
    >
      {cargando
        ? <ActivityIndicator color={lleno ? '#fff' : C.teal} />
        : <Text style={[s.botonTxt, !lleno && { color: C.texto }, chico && { fontSize: 13 }]}>{titulo}</Text>}
    </TouchableOpacity>
  );
}

export function Chip({ dim, texto, color, bg }) {
  const d = DIMS[dim];
  return (
    <View style={[s.chip, { backgroundColor: bg || d?.bg || '#E5E7EB' }]}>
      <Text style={[s.chipTxt, { color: color || d?.color || C.gris }]}>{texto || d?.label}</Text>
    </View>
  );
}

export function Barra({ pct = 0, color = C.verde, alto = 7, fondo = '#E5E7EB' }) {
  return (
    <View style={{ height: alto, backgroundColor: fondo, borderRadius: alto, overflow: 'hidden' }}>
      <View style={{ width: `${Math.min(100, Math.max(0, pct))}%`, height: '100%', backgroundColor: color, borderRadius: alto }} />
    </View>
  );
}

export function Anillo({ pct = 0, size = 110, grosor = 13 }) {
  const r = (size - grosor) / 2;
  const c = 2 * Math.PI * r;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="#E5E7EB" strokeWidth={grosor} fill="none" />
        <Circle
          cx={size / 2} cy={size / 2} r={r} stroke={C.verde} strokeWidth={grosor} fill="none"
          strokeDasharray={`${(c * pct) / 100} ${c}`} strokeLinecap="round"
          rotation="-90" origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>
      <View style={{ position: 'absolute', alignItems: 'center' }}>
        <Text style={{ fontSize: 24, fontWeight: '800', color: C.texto }}>{pct}%</Text>
        <Text style={{ fontSize: 11, color: C.gris }}>Completado</Text>
      </View>
    </View>
  );
}

export function Vacio({ texto }) {
  return <Text style={{ color: C.gris, textAlign: 'center', marginVertical: 18 }}>{texto}</Text>;
}

// ---------------------------------------------------------------- ilustraciones
export function Logo({ size = 90 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Path d="M50 5 L90 20 V50 C90 75 70 90 50 97 C30 90 10 75 10 50 V20 Z" fill="#CFEFE9" stroke={C.teal} strokeWidth="4" strokeLinejoin="round" />
      <Path d="M28 38 Q39 33 50 40 Q61 33 72 38 V66 Q61 61 50 68 Q39 61 28 66 Z" fill="#fff" stroke={C.teal} strokeWidth="3.5" strokeLinejoin="round" />
      <Path d="M50 40 V68" stroke={C.teal} strokeWidth="3.5" />
    </Svg>
  );
}

export function Montana({ width = 300 }) {
  return (
    <Svg width={width} height={width * 0.62} viewBox="0 0 300 186">
      <Circle cx="235" cy="45" r="26" fill="#FCD34D" />
      <G stroke="#FCD34D" strokeWidth="4" strokeLinecap="round">
        <Path d="M235 8 V0 M235 82 V90 M198 45 H190 M272 45 H280 M209 19 L203 13 M261 71 L267 77 M261 19 L267 13 M209 71 L203 77" />
      </G>
      <Polygon points="0,186 85,52 170,186" fill="#34D399" />
      <Polygon points="90,186 175,34 290,186" fill="#10B981" />
      <Polygon points="175,34 150,78 168,70 180,88 196,68 208,78" fill="#ECFDF5" />
      <Polygon points="85,52 68,84 82,76 92,90 104,72" fill="#ECFDF5" />
      <Rect x="0" y="170" width="300" height="16" fill="#6EE7B7" />
    </Svg>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: '#fff', borderRadius: 18, padding: 16, marginBottom: 14, ...sombra },
  encabezado: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  titulo: { fontSize: 26, fontWeight: '800', color: C.texto },
  sub: { color: C.gris, marginTop: 2, fontSize: 14 },
  seccion: { fontSize: 17, fontWeight: '700', color: C.texto, marginBottom: 10, marginTop: 4 },
  boton: { borderRadius: 14, paddingVertical: 14, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center' },
  botonTxt: { color: '#fff', fontWeight: '700', fontSize: 16 },
  chip: { alignSelf: 'flex-start', borderRadius: 8, paddingHorizontal: 9, paddingVertical: 3 },
  chipTxt: { fontSize: 11, fontWeight: '700' },
});
