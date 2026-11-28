import axios from 'axios';
export const api = axios.create({ baseURL: `${import.meta.env.VITE_API_URL ?? ''}/api` });
api.interceptors.request.use((c) => { const t = localStorage.getItem('token'); if (t) c.headers.Authorization = `Bearer ${t}`; return c; });
api.interceptors.response.use((r) => r, (e) => {
  if (e.response?.status === 401 && !location.pathname.startsWith('/login') && !location.pathname.startsWith('/cadastro') && !location.pathname.startsWith('/esqueci') && !location.pathname.startsWith('/redefinir')) { localStorage.removeItem('token'); location.href = '/login'; }
  return Promise.reject(e);
});
export const errMsg = (e: any) => e?.response?.data?.error ?? 'Erro de conexão com o servidor';
export const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
