import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { errMsg } from '../services/api';

const schema = z.object({
  name: z.string().min(2, 'Informe seu nome').optional(),
  email: z.string().email('E-mail inválido'),
  password: z.string().min(8, 'Mínimo de 8 caracteres'),
  acceptTerms: z.boolean().optional(),
});
type F = z.infer<typeof schema>;

export default function Auth() {
  const isRegister = useLocation().pathname === '/cadastro';
  const { user, login, register: signUp } = useAuth();
  const nav = useNavigate();
  const [error, setError] = useState('');
  const registerSchema = schema.required({ name: true }).refine((d) => d.acceptTerms === true, { path: ['acceptTerms'], message: 'É preciso aceitar os Termos de Uso e a Política de Privacidade' });
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<F>({ resolver: zodResolver(isRegister ? registerSchema : schema) as any });
  if (user) return <Navigate to="/" replace />;
  const submit = async (d: F) => {
    setError('');
    try { isRegister ? await signUp(d.name!, d.email, d.password) : await login(d.email, d.password); nav('/'); }
    catch (e) { setError(errMsg(e)); }
  };
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <form onSubmit={handleSubmit(submit)} className="card w-full max-w-sm space-y-4 p-6">
        <h1 className="text-xl font-bold">CRM<span className="text-accent">.</span>Vendas</h1>
        <p className="text-sm text-slate-400">{isRegister ? 'Crie sua conta' : 'Acesse sua conta'}</p>
        {isRegister && <div><input className="input" placeholder="Nome" autoComplete="name" {...register('name')} /><p className="mt-1 text-xs text-red-400">{errors.name?.message}</p></div>}
        <div><input className="input" type="email" placeholder="E-mail" autoComplete="email" {...register('email')} /><p className="mt-1 text-xs text-red-400">{errors.email?.message}</p></div>
        <div><input className="input" type="password" placeholder="Senha" autoComplete={isRegister ? 'new-password' : 'current-password'} {...register('password')} /><p className="mt-1 text-xs text-red-400">{errors.password?.message}</p></div>
        {isRegister && (
          <div>
            <label className="flex items-start gap-2 text-xs text-slate-400">
              <input type="checkbox" className="mt-0.5" {...register('acceptTerms')} />
              <span>Li e aceito os <Link className="text-accent" to="/termos" target="_blank">Termos de Uso</Link> e a <Link className="text-accent" to="/privacidade" target="_blank">Política de Privacidade</Link>.</span>
            </label>
            <p className="mt-1 text-xs text-red-400">{errors.acceptTerms?.message}</p>
          </div>
        )}
        {error && <p className="rounded-lg bg-red-500/10 p-2 text-sm text-red-400">{error}</p>}
        <button className="btn w-full" disabled={isSubmitting}>{isSubmitting && <Loader2 size={15} className="animate-spin" />}{isRegister ? 'Criar conta' : 'Entrar'}</button>
        {!isRegister && <Link to="/esqueci-senha" className="block text-center text-xs text-slate-400 hover:text-accent">Esqueci minha senha</Link>}
        <p className="text-center text-sm text-slate-400">{isRegister ? <>Já tem conta? <Link className="text-accent" to="/login">Entrar</Link></> : <>Novo por aqui? <Link className="text-accent" to="/cadastro">Criar conta</Link></>}</p>
        <p className="text-center text-xs text-slate-500"><Link className="hover:text-accent" to="/privacidade">Privacidade</Link> · <Link className="hover:text-accent" to="/termos">Termos</Link></p>
      </form>
    </div>
  );
}
