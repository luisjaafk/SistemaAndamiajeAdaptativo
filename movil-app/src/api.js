import * as SecureStore from 'expo-secure-store';
import { API_URL } from './config';

let token = null;
let alCerrarSesion = null; // se llama si el servidor responde 401

export const onSesionExpirada = (fn) => { alCerrarSesion = fn; };

export async function guardarToken(t) {
  token = t;
  if (t) await SecureStore.setItemAsync('token', t);
  else await SecureStore.deleteItemAsync('token');
}

export async function cargarToken() {
  token = await SecureStore.getItemAsync('token');
  return token;
}

// Función base: hace la petición HTTP y convierte errores en mensajes legibles
async function pedir(metodo, ruta, cuerpo) {
  let res;
  try {
    res = await fetch(API_URL + ruta, {
      method: metodo,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
      },
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    });
  } catch (e) {
    throw new Error('No se pudo conectar con el servidor. Revisa que el backend esté encendido y que el celular esté en la misma red Wi-Fi.');
  }
  const datos = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && token && alCerrarSesion) alCerrarSesion();
    // Laravel devuelve { message, errors: { campo: [mensaje] } }
    const primerError = datos?.errors ? Object.values(datos.errors)[0]?.[0] : null;
    throw new Error(primerError || datos?.message || 'Ocurrió un error (' + res.status + ').');
  }
  return datos;
}

export const api = {
  get: (r) => pedir('GET', r),
  post: (r, b) => pedir('POST', r, b || {}),
  put: (r, b) => pedir('PUT', r, b || {}),
  patch: (r, b) => pedir('PATCH', r, b || {}),
  del: (r) => pedir('DELETE', r),
};
