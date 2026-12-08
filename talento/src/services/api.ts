import axios from 'axios';

import { linkBackend } from '../validation/url';

export const API_URL = (linkBackend || 'http://localhost:4010').replace(/\/$/, '');

const api = axios.create({ baseURL: API_URL, headers: { 'Content-Type': 'application/json' } });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('talento.token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    const status = error?.response?.status;
    const code = error?.response?.data?.code;
    // Sesión vencida o cuenta suspendida: limpiamos y mandamos al login (salvo en el propio login).
    if (status === 401 && !String(error?.config?.url || '').includes('/auth/login')) {
      localStorage.removeItem('talento.token');
      localStorage.removeItem('talento.user');
      if (!location.pathname.startsWith('/entrar')) location.href = '/entrar?expirada=1';
    }
    if (code) error.code = code;
    return Promise.reject(error);
  },
);

/** Mensaje legible de un error de la API (class-validator devuelve arrays). */
export function errorMessage(e: unknown, fallback = 'Algo salió mal. Intenta de nuevo.'): string {
  const data = (e as any)?.response?.data;
  const m = data?.message;
  if (Array.isArray(m)) return m[0] || fallback;
  if (typeof m === 'string') return m;
  if ((e as any)?.code === 'ERR_NETWORK') return 'No se pudo conectar con el servidor.';
  return fallback;
}

export default api;
