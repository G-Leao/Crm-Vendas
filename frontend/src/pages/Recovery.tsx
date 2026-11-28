import { ReactNode, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useSearchParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { api, errMsg } from '../services/api';

const Shell = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="flex min-h-screen items-center justify-center p-4"><div className="card w-full max-w-sm space-y-4 p-6">
    <h1 className="text-xl font-bold">{title}</h1>{children}
    <Link to="/login" className="block text-center text-sm text-accent">Voltar ao login</Link></div></div>
);

export function Forgot() {
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<{ email: string }>({ resolver: zodResolver(z.object({ email: z.string().email('E-mail inválido') })) });
  const submit = async (d: { email: string }) => { setError(''); try { setMsg((await api.post('/auth/forgot', d)).data.message); } catch (e) { setError(errMsg(e)); } };
  return (
    <Shell title="Recuperar senha">
      {msg ? <p className="rounded-lg bg-accent/10 p-3 text-sm text-accent">{msg}</p> : (
        <form onSubmit={handleSubmit(submit)} className="space-y-4">
          <p className="text-sm text-slate-400">Informe seu e-mail para receber o link de redefinição.</p>
          <div><input className="input" type="email" placeholder="E-mail" {...register('email')} /><p className="mt-1 text-xs text-red-400">{errors.email?.message}</p></div>
          {error && <p className="rounded-lg bg-red-500/10 p-2 text-sm text-red-400">{error}</p>}
          <button className="btn w-full" disabled={isSubmitting}>{isSubmitting && <Loader2 size={15} className="animate-spin" />}Enviar link</button>
        </form>)}
    </Shell>
  );
}

const resetSchema = z.object({ password: z.string().min(8, 'Mínimo de 8 caracteres'), confirm: z.string() }).refine((d) => d.password === d.confirm, { path: ['confirm'], message: 'As senhas não coincidem' });
type R = z.infer<typeof resetSchema>;

export function Reset() {
  const token = useSearchParams()[0].get('token') ?? '';
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<R>({ resolver: zodResolver(resetSchema) });
  const submit = async (d: R) => { setError(''); try { await api.post('/auth/reset', { token, password: d.password }); setDone(true); } catch (e) { setError(errMsg(e)); } };
  return (
    <Shell title="Nova senha">
      {!token ? <p className="text-sm text-red-400">Link inválido.</p> : done ? <p className="rounded-lg bg-accent/10 p-3 text-sm text-accent">Senha redefinida. Já pode entrar com a nova senha.</p> : (
        <form onSubmit={handleSubmit(submit)} className="space-y-4">
          <div><input className="input" type="password" placeholder="Nova senha" {...register('password')} /><p className="mt-1 text-xs text-red-400">{errors.password?.message}</p></div>
          <div><input className="input" type="password" placeholder="Confirmar senha" {...register('confirm')} /><p className="mt-1 text-xs text-red-400">{errors.confirm?.message}</p></div>
          {error && <p className="rounded-lg bg-red-500/10 p-2 text-sm text-red-400">{error}</p>}
          <button className="btn w-full" disabled={isSubmitting}>{isSubmitting && <Loader2 size={15} className="animate-spin" />}Redefinir senha</button>
        </form>)}
    </Shell>
  );
}
