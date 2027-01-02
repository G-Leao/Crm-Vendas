import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';
import { User } from '../types';

interface Ctx { user: User | null; loading: boolean; login: (e: string, p: string) => Promise<void>; register: (n: string, e: string, p: string) => Promise<void>; logout: () => void }
const AuthCtx = createContext<Ctx>(null!);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(!!localStorage.getItem('token'));
  useEffect(() => {
    if (!localStorage.getItem('token')) return;
    api.get('/auth/me').then((r) => setUser(r.data)).catch(() => localStorage.removeItem('token')).finally(() => setLoading(false));
  }, []);
  const done = (d: { token: string; user: User }) => { localStorage.setItem('token', d.token); setUser(d.user); };
  return (
    <AuthCtx.Provider value={{
      user, loading,
      login: async (email, password) => done((await api.post('/auth/login', { email, password })).data),
      register: async (name, email, password) => done((await api.post('/auth/register', { name, email, password, acceptTerms: true })).data),
      // Revoga a sessão no servidor antes de limpar o navegador (melhor esforço).
      logout: () => { api.post('/auth/logout').catch(() => {}); localStorage.removeItem('token'); setUser(null); },
    }}>{children}</AuthCtx.Provider>
  );
}
