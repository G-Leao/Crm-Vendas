import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import dayjs from 'dayjs';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { api, brl, errMsg } from '../services/api';
import { Customer, Opportunity } from '../types';
import { OPP_STATUS, PRIORITY } from '../constants';
import Modal, { Field } from '../components/Modal';

const schema = z.object({
  customerId: z.string().min(1, 'Selecione o cliente'), product: z.string().min(1, 'Informe o produto'),
  estimatedValue: z.string().refine((v) => v !== '' && Number(v) >= 0, 'Valor inválido'),
  expectedDate: z.string(), priority: z.string(), status: z.string(), notes: z.string(),
});
type F = z.infer<typeof schema>;
const prioColor: Record<string, string> = { ALTA: 'text-red-400', MEDIA: 'text-amber-300', BAIXA: 'text-slate-400' };

export default function Opportunities() {
  const [list, setList] = useState<Opportunity[] | null>(null);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<Opportunity | 'new' | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const load = useCallback(() => api.get('/opportunities').then((r) => setList(r.data)).catch((e) => setError(errMsg(e))), []);
  useEffect(() => { load(); }, [load]);
  const move = async (id: string, status: string) => {
    setList((l) => l && l.map((o) => (o.id === id ? { ...o, status } : o)));
    try { await api.put(`/opportunities/${id}`, { status }); } catch (e) { setError(errMsg(e)); load(); }
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-bold">Oportunidades</h1><button className="btn" onClick={() => setEditing('new')}><Plus size={16} />Nova oportunidade</button></div>
      {error && <p className="text-sm text-red-400">{error}</p>}
      {!list ? <Loader2 className="animate-spin text-accent" /> : (
        <div className="flex gap-3 overflow-x-auto pb-3">
          {Object.entries(OPP_STATUS).map(([st, label]) => {
            const items = list.filter((o) => o.status === st);
            return (
              <div key={st} className="w-72 shrink-0 rounded-xl border border-line bg-navy/30 p-3" onDragOver={(e) => e.preventDefault()} onDrop={() => { if (dragId) move(dragId, st); setDragId(null); }}>
                <div className="mb-3 flex justify-between text-sm"><span className="font-medium">{label}</span><span className="text-slate-400">{items.length} · {brl(items.reduce((s, o) => s + Number(o.estimatedValue), 0))}</span></div>
                <div className="space-y-2">
                  {items.map((o) => (
                    <div key={o.id} draggable onDragStart={() => setDragId(o.id)} className="card cursor-grab space-y-1 p-3 active:cursor-grabbing">
                      <button className="block w-full text-left" onClick={() => setEditing(o)}>
                        <p className="text-sm font-medium">{o.product}</p><p className="text-xs text-slate-400">{o.customer.name}</p>
                        <p className="mt-1 text-sm text-accent">{brl(Number(o.estimatedValue))}</p>
                        <p className="text-xs"><span className={prioColor[o.priority]}>{PRIORITY[o.priority]}</span>{o.expectedDate && <span className="text-slate-500"> · {dayjs(o.expectedDate).format('DD/MM/YY')}</span>}</p>
                      </button>
                      <select className="input py-1 text-xs" value={o.status} onChange={(e) => move(o.id, e.target.value)} aria-label="Mover para">{Object.entries(OPP_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
                    </div>))}
                  {items.length === 0 && <p className="py-4 text-center text-xs text-slate-600">Vazio</p>}
                </div>
              </div>);
          })}
        </div>)}
      {editing && <OppModal opp={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />}
    </div>
  );
}

function OppModal({ opp, onClose, onSaved }: { opp: Opportunity | null; onClose: () => void; onSaved: () => void }) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [error, setError] = useState('');
  useEffect(() => { api.get('/customers').then((r) => setCustomers(r.data)); }, []);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<F>({
    resolver: zodResolver(schema),
    defaultValues: opp ? { customerId: opp.customerId, product: opp.product, estimatedValue: String(opp.estimatedValue), expectedDate: opp.expectedDate ? dayjs(opp.expectedDate).format('YYYY-MM-DD') : '', priority: opp.priority, status: opp.status, notes: opp.notes ?? '' }
      : { customerId: '', product: '', estimatedValue: '', expectedDate: '', priority: 'MEDIA', status: 'NOVA', notes: '' },
  });
  const submit = async (d: F) => {
    setError('');
    const body = { ...d, estimatedValue: Number(d.estimatedValue), expectedDate: d.expectedDate ? new Date(d.expectedDate + 'T12:00:00').toISOString() : null, notes: d.notes || null };
    try { opp ? await api.put(`/opportunities/${opp.id}`, body) : await api.post('/opportunities', body); onSaved(); } catch (e) { setError(errMsg(e)); }
  };
  const del = async () => { if (opp && confirm('Excluir esta oportunidade?')) { try { await api.delete(`/opportunities/${opp.id}`); onSaved(); } catch (e) { setError(errMsg(e)); } } };
  return (
    <Modal title={opp ? 'Editar oportunidade' : 'Nova oportunidade'} onClose={onClose}>
      <form onSubmit={handleSubmit(submit)} className="space-y-3">
        <Field label="Cliente" error={errors.customerId?.message}><select className="input" {...register('customerId')}><option value="">Selecione…</option>{customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
        <Field label="Produto de interesse" error={errors.product?.message}><input className="input" {...register('product')} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Valor estimado (R$)" error={errors.estimatedValue?.message}><input type="number" step="0.01" className="input" {...register('estimatedValue')} /></Field>
          <Field label="Data prevista"><input type="date" className="input" {...register('expectedDate')} /></Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Prioridade"><select className="input" {...register('priority')}>{Object.entries(PRIORITY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
          <Field label="Status"><select className="input" {...register('status')}>{Object.entries(OPP_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        </div>
        <Field label="Observações"><textarea rows={2} className="input" {...register('notes')} /></Field>
        {error && <p className="rounded-lg bg-red-500/10 p-2 text-sm text-red-400">{error}</p>}
        <div className="flex gap-2"><button className="btn flex-1" disabled={isSubmitting}>{isSubmitting && <Loader2 size={15} className="animate-spin" />}Salvar</button>{opp && <button type="button" onClick={del} className="btn-ghost text-red-400" aria-label="Excluir"><Trash2 size={15} /></button>}</div>
      </form>
    </Modal>
  );
}
