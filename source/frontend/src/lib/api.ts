// src/lib/api.ts
import axios, { AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
import { getToken } from './session';
import { pushToast } from './toast';

export const api = axios.create({
  baseURL: 'http://localhost:3000',
});

api.interceptors.request.use((cfg: InternalAxiosRequestConfig) => {
  const t = getToken();
  if (t) {
    // Uisti sa, že headers je typu AxiosHeaders
    if (!cfg.headers) {
      cfg.headers = new AxiosHeaders();
    } else if (!(cfg.headers instanceof AxiosHeaders)) {
      cfg.headers = new AxiosHeaders(cfg.headers);
    }
    (cfg.headers as AxiosHeaders).set('Authorization', `Bearer ${t}`);
  }
  return cfg;
});

api.interceptors.response.use(
  (resp) => resp,
  (error) => {
    try {
      const msg = error?.response?.data?.message || error?.message || 'Neznáma chyba';
      pushToast(`❌ ${msg}`, 'error');
    } catch {}
    return Promise.reject(error);
  }
);


// malý wrapper: keď 404/ENOTFOUND → skúsi mock
export async function getOrMock<T>(path: string, mock: () => T | Promise<T>, config?: any): Promise<T> {
  try {
    const r = await api.get(path, config);
    return r.data as T;
  } catch (e: any) {
    if (e?.response?.status === 404 || e?.code === 'ERR_NETWORK') {
      return await mock();
    }
    throw e;
  }
}
export async function postJSON<T>(path: string, body: any): Promise<T> {
  const r = await api.post(path, body);
  return r.data as T;
}
export async function del<T>(path: string): Promise<T> {
  const r = await api.delete(path);
  return r.data as T;
}
