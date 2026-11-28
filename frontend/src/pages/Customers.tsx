import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import dayjs from 'dayjs';
import { Link } from 'react-router-dom';
import { Loader2, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { api, errMsg } from '../services/api';
import { Customer } from '../types';

const schema = z.object({
  name: z.string().min(2, 'Informe o nome'),
  phone: z.string().refine((v) => v.replace(/\D/g, '').length >= 8, 'Telefone inválido'),
  email: z.string().email('E-mail inválido').or(z.literal('')),
  source: z.string(), notes: z.string(),
});
type F = z.infer<typeof schema>;
const empty: F = { name: '', phone: '', email: '', source: '', notes: '' };

export default function Customers() {
  const [list, setList] = useState<Customer[] | null>(null);
  const [q, setQ] = useState('');
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<Customer | 'new' | null>(null);
  const load = useCallback(() => api.get('/customers', { params: { q } }).then((r) => setList(r.data)).catch((e) => setError(errMsg(e))), [q]);
  useEffect(() => { const t = setTimeout(load, 300); return () => clearTimeout(t); }, [load]);
  const remove = async (c: Customer) => {
    if (!confirm(`Excluir ${c.name}? O histórico de atendimentos também será removido.`)) return;
    try { await api.delete(`/customers/${c.id}`); load(); } catch (e) { setError(errMsg(e)); }
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Clientes</h1>
        <button className="btn" onClick={() => setEditing('new')}><Plus size={16} />Novo cliente</button>
      </div>
      <div className="relative"><Search size={16} className="absolute left-3 top-2.5 text-slate-500" /><input className="input pl-9" placeholder="Buscar por nome ou telefone" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      {error && <p className="text-sm text-red-400">{error}</p>}
      {!list ? <Loader2 className="animate-spin text-accent" /> : list.length === 0 ? <p className="card text-sm text-slate-400">{q ? 'Nenhum cliente encontrado.' : 'Você ainda não cadastrou clientes.'}</p> : (
        <div className="grid gap-3 sm:grid-cols-2">
          {list.map((c) => (
            <div key={c.id} className="card flex items-start justify-between gap-2">
              <div className="min-w-0"><Link to={`/clientes/${c.id}`} className="block truncate font-medium hover:text-accent">{c.name}</Link><p className="text-sm text-slate-400">{c.phone}{c.email && ` · ${c.email}`}</p>
                {c.nextContact && <p className="mt-1 text-xs text-accent">Retorno: {dayjs(c.nextContact).format('DD/MM/YYYY')}</p>}</div>
              <div className="flex shrink-0 gap-1"><button className="btn-ghost p-2" onClick={() => setEditing(c)} aria-label="Editar"><Pencil size={14} /></button><button className="btn-ghost p-2 text-red-400" onClick={() => remove(c)} aria-label="Excluir"><Trash2 size={14} /></button></div>
            </div>))}
        </div>)}
      {editing && <CustomerModal customer={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />}
    </div>
  );
}

function CustomerModal({ customer, onClose, onSaved }: { customer: Customer | null; onClose: () => void; onSaved: () => void }) {
  const [error, setError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<F>({
    resolver: zodResolver(schema),
    defaultValues: customer ? { name: customer.name, phone: customer.phone, email: customer.email ?? '', source: customer.source ?? '', notes: customer.notes ?? '' } : empty,
  });
  const submit = async (d: F) => {
    setError('');
    const body = { ...d, email: d.email || null, source: d.source || null, notes: d.notes || null };
    try { customer ? await api.put(`/customers/${customer.id}`, body) : await api.post('/customers', body); onSaved(); }
    catch (e) { setError(errMsg(e)); }
  };
  const field = (name: keyof F, label: string) => (
    <div><label className="mb-1 block text-xs text-slate-400">{label}</label><input className="input" {...register(name)} /><p className="mt-1 text-xs text-red-400">{errors[name]?.message}</p></div>);
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <form onSubmit={handleSubmit(submit)} onClick={(e) => e.stopPropagation()} className="card max-h-[90vh] w-full max-w-md space-y-3 overflow-y-auto rounded-b-none p-5 sm:rounded-b-xl">
        <div className="flex items-center justify-between"><h2 className="font-semibold">{customer ? 'Editar cliente' : 'Novo cliente'}</h2><button type="button" onClick={onClose} aria-label="Fechar"><X size={18} /></button></div>
        {field('name', 'Nome completo')}{field('phone', 'Telefone')}{field('email', 'E-mail (opcional)')}{field('source', 'Origem do contato (opcional)')}
        <div><label className="mb-1 block text-xs text-slate-400">Observações</label><textarea rows={3} className="input" {...register('notes')} /></div>
        {error && <p className="rounded-lg bg-red-500/10 p-2 text-sm text-red-400">{error}</p>}
        <button className="btn w-full" disabled={isSubmitting}>{isSubmitting && <Loader2 size={15} className="animate-spin" />}Salvar</button>
      </form>
    </div>
  );
}
