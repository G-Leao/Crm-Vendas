import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import dayjs from 'dayjs';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { api, errMsg } from '../services/api';
import { Attendance, Customer } from '../types';
import { ATT_STATUS } from '../constants';
import Modal, { Field } from '../components/Modal';

const schema = z.object({
  customerId: z.string().min(1, 'Selecione o cliente'), occurredAt: z.string().min(1, 'Informe data e hora'),
  interestIn: z.string(), description: z.string().min(1, 'Descreva o atendimento'), notes: z.string(), status: z.string(),
  interestLevel: z.string(), purchaseProbability: z.string(), result: z.string(), needsFollowUp: z.boolean(), followUpAt: z.string(),
}).refine((d) => !d.needsFollowUp || !!d.followUpAt, { path: ['followUpAt'], message: 'Informe a data do retorno' });
type F = z.infer<typeof schema>;

export default function Attendances() {
  const [list, setList] = useState<Attendance[] | null>(null);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const load = useCallback(() => api.get('/attendances', { params: status ? { status } : {} }).then((r) => setList(r.data)).catch((e) => setError(errMsg(e))), [status]);
  useEffect(() => { load(); }, [load]);
  const remove = async (a: Attendance) => {
    if (!confirm('Excluir este atendimento?')) return;
    try { await api.delete(`/attendances/${a.id}`); load(); } catch (e) { setError(errMsg(e)); }
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-bold">Atendimentos</h1><button className="btn" onClick={() => setOpen(true)}><Plus size={16} />Novo atendimento</button></div>
      <select className="input sm:w-64" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">Todos os status</option>{Object.entries(ATT_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      {error && <p className="text-sm text-red-400">{error}</p>}
      {!list ? <Loader2 className="animate-spin text-accent" /> : list.length === 0 ? <p className="card text-sm text-slate-400">Nenhum atendimento registrado.</p> : (
        <div className="space-y-3">{list.map((a) => (
          <div key={a.id} className="card">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0"><p className="font-medium">{a.customer.name}</p><p className="text-xs text-slate-400">{dayjs(a.occurredAt).format('DD/MM/YYYY HH:mm')}{a.interestIn && ` · ${a.interestIn}`}</p></div>
              <div className="flex items-center gap-2"><span className="rounded-full bg-navy px-2 py-0.5 text-xs text-accent">{ATT_STATUS[a.status]}</span><button onClick={() => remove(a)} className="text-red-400" aria-label="Excluir"><Trash2 size={14} /></button></div>
            </div>
            <p className="mt-2 text-sm">{a.description}</p>
            {a.notes && <p className="mt-1 text-xs text-slate-400">{a.notes}</p>}
            <p className="mt-2 text-xs text-slate-500">{a.interestLevel != null && `Interesse ${a.interestLevel}/5`}{a.purchaseProbability != null && ` · Probabilidade ${a.purchaseProbability}%`}{a.needsFollowUp && ' · Requer retorno'}</p>
          </div>))}</div>)}
      {open && <AttendanceModal onClose={() => setOpen(false)} onSaved={() => { setOpen(false); load(); }} />}
    </div>
  );
}

function AttendanceModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [error, setError] = useState('');
  useEffect(() => { api.get('/customers').then((r) => setCustomers(r.data)); }, []);
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm<F>({
    resolver: zodResolver(schema),
    defaultValues: { customerId: '', occurredAt: dayjs().format('YYYY-MM-DDTHH:mm'), interestIn: '', description: '', notes: '', status: 'EM_ATENDIMENTO', interestLevel: '', purchaseProbability: '', result: '', needsFollowUp: false, followUpAt: '' },
  });
  const submit = async (d: F) => {
    setError('');
    try {
      await api.post('/attendances', {
        customerId: d.customerId, occurredAt: new Date(d.occurredAt).toISOString(), interestIn: d.interestIn || undefined, description: d.description,
        notes: d.notes || undefined, status: d.status, interestLevel: d.interestLevel ? Number(d.interestLevel) : undefined,
        purchaseProbability: d.purchaseProbability ? Number(d.purchaseProbability) : undefined, result: d.result || undefined,
        needsFollowUp: d.needsFollowUp, followUpAt: d.needsFollowUp ? new Date(d.followUpAt).toISOString() : undefined,
      });
      onSaved();
    } catch (e) { setError(errMsg(e)); }
  };
  return (
    <Modal title="Novo atendimento" onClose={onClose}>
      <form onSubmit={handleSubmit(submit)} className="space-y-3">
        <Field label="Cliente" error={errors.customerId?.message}><select className="input" {...register('customerId')}><option value="">Selecione…</option>{customers.map((c) => <option key={c.id} value={c.id}>{c.name} — {c.phone}</option>)}</select></Field>
        {customers.length === 0 && <p className="text-xs text-slate-500">Cadastre um cliente primeiro em “Clientes”.</p>}
        <Field label="Data e horário" error={errors.occurredAt?.message}><input type="datetime-local" className="input" {...register('occurredAt')} /></Field>
        <Field label="Produto ou categoria de interesse"><input className="input" {...register('interestIn')} /></Field>
        <Field label="Descrição" error={errors.description?.message}><textarea rows={3} className="input" {...register('description')} /></Field>
        <Field label="Observações"><textarea rows={2} className="input" {...register('notes')} /></Field>
        <Field label="Status"><select className="input" {...register('status')}>{Object.entries(ATT_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Nível de interesse"><select className="input" {...register('interestLevel')}><option value="">—</option>{[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}</select></Field>
          <Field label="Prob. de compra"><select className="input" {...register('purchaseProbability')}><option value="">—</option>{[0, 10, 25, 50, 75, 90, 100].map((n) => <option key={n} value={n}>{n}%</option>)}</select></Field>
        </div>
        <Field label="Resultado do atendimento"><input className="input" {...register('result')} /></Field>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" {...register('needsFollowUp')} />Necessita retorno (cria compromisso na agenda)</label>
        {watch('needsFollowUp') && <Field label="Data do retorno" error={errors.followUpAt?.message}><input type="datetime-local" className="input" {...register('followUpAt')} /></Field>}
        {error && <p className="rounded-lg bg-red-500/10 p-2 text-sm text-red-400">{error}</p>}
        <button className="btn w-full" disabled={isSubmitting}>{isSubmitting && <Loader2 size={15} className="animate-spin" />}Registrar</button>
      </form>
    </Modal>
  );
}
