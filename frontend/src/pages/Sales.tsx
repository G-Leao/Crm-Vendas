import { useCallback, useEffect, useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import dayjs from 'dayjs';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { api, brl, errMsg } from '../services/api';
import { Customer, Sale } from '../types';
import { PAYMENTS, SALE_STATUS } from '../constants';
import Modal, { Field } from '../components/Modal';

const num = (msg: string, min: number, int = false) => z.string().refine((v) => v !== '' && Number(v) >= min && (!int || Number.isInteger(Number(v))), msg);
const schema = z.object({
  customerId: z.string().min(1, 'Selecione o cliente'), soldAt: z.string().min(1, 'Informe a data'), paymentMethod: z.string(), status: z.string(), notes: z.string(),
  items: z.array(z.object({ name: z.string().min(1, 'Produto'), quantity: num('Qtd', 1, true), unitPrice: num('Valor', 0) })).min(1),
});
type F = z.infer<typeof schema>;

export default function Sales() {
  const [list, setList] = useState<Sale[] | null>(null);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const load = useCallback(() => api.get('/sales').then((r) => setList(r.data)).catch((e) => setError(errMsg(e))), []);
  useEffect(() => { load(); }, [load]);
  const setStatus = async (s: Sale, status: string) => { try { await api.patch(`/sales/${s.id}/status`, { status }); load(); } catch (e) { setError(errMsg(e)); } };
  const remove = async (s: Sale) => { if (confirm('Excluir esta venda?')) try { await api.delete(`/sales/${s.id}`); load(); } catch (e) { setError(errMsg(e)); } };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-bold">Vendas</h1><button className="btn" onClick={() => setOpen(true)}><Plus size={16} />Nova venda</button></div>
      {error && <p className="text-sm text-red-400">{error}</p>}
      {!list ? <Loader2 className="animate-spin text-accent" /> : list.length === 0 ? <p className="card text-sm text-slate-400">Nenhuma venda registrada.</p> : (
        <div className="space-y-3">{list.map((s) => (
          <div key={s.id} className="card">
            <div className="flex items-start justify-between gap-2">
              <div><p className="font-medium">{s.customer.name}</p><p className="text-xs text-slate-400">{dayjs(s.soldAt).format('DD/MM/YYYY')}{s.paymentMethod && ` · ${s.paymentMethod}`}</p></div>
              <p className={`font-semibold ${s.status === 'CANCELADA' ? 'text-slate-500 line-through' : 'text-accent'}`}>{brl(Number(s.total))}</p>
            </div>
            <p className="mt-2 text-sm text-slate-300">{s.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}</p>
            {s.notes && <p className="mt-1 text-xs text-slate-400">{s.notes}</p>}
            <div className="mt-3 flex items-center gap-2">
              <select className="input w-auto py-1 text-xs" value={s.status} onChange={(e) => setStatus(s, e.target.value)}>{Object.entries(SALE_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
              <button onClick={() => remove(s)} className="ml-auto text-red-400" aria-label="Excluir"><Trash2 size={15} /></button>
            </div>
          </div>))}</div>)}
      {open && <SaleModal onClose={() => setOpen(false)} onSaved={() => { setOpen(false); load(); }} />}
    </div>
  );
}

function SaleModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [error, setError] = useState('');
  useEffect(() => { api.get('/customers').then((r) => setCustomers(r.data)); }, []);
  const { register, control, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm<F>({
    resolver: zodResolver(schema),
    defaultValues: { customerId: '', soldAt: dayjs().format('YYYY-MM-DD'), paymentMethod: 'Pix', status: 'CONCLUIDA', notes: '', items: [{ name: '', quantity: '1', unitPrice: '' }] },
  });
  const { fields, append, remove } = useFieldArray({ control, name: 'items' });
  const total = (watch('items') ?? []).reduce((s, i) => s + (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0), 0);
  const submit = async (d: F) => {
    setError('');
    try {
      await api.post('/sales', { customerId: d.customerId, soldAt: new Date(d.soldAt + 'T12:00:00').toISOString(), paymentMethod: d.paymentMethod || undefined, status: d.status, notes: d.notes || undefined,
        items: d.items.map((i) => ({ name: i.name, quantity: Number(i.quantity), unitPrice: Number(i.unitPrice) })) });
      onSaved();
    } catch (e) { setError(errMsg(e)); }
  };
  return (
    <Modal title="Nova venda" onClose={onClose}>
      <form onSubmit={handleSubmit(submit)} className="space-y-3">
        <Field label="Cliente" error={errors.customerId?.message}><select className="input" {...register('customerId')}><option value="">Selecione…</option>{customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
        <div className="space-y-2"><p className="text-xs text-slate-400">Produtos vendidos</p>
          {fields.map((f, i) => (
            <div key={f.id} className="grid grid-cols-[1fr_52px_84px_auto] items-start gap-2">
              <input className="input" placeholder="Produto" {...register(`items.${i}.name`)} /><input className="input px-2" inputMode="numeric" {...register(`items.${i}.quantity`)} />
              <input className="input px-2" inputMode="decimal" placeholder="R$" {...register(`items.${i}.unitPrice`)} />
              <button type="button" disabled={fields.length === 1} onClick={() => remove(i)} className="p-2 text-red-400 disabled:opacity-30" aria-label="Remover item"><Trash2 size={14} /></button>
            </div>))}
          {errors.items && <p className="text-xs text-red-400">Preencha produto, quantidade (inteira) e valor de cada item.</p>}
          <button type="button" className="btn-ghost text-xs" onClick={() => append({ name: '', quantity: '1', unitPrice: '' })}><Plus size={13} />Adicionar produto</button>
        </div>
        <p className="text-right text-sm">Total: <span className="font-semibold text-accent">{brl(total)}</span></p>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Data da venda" error={errors.soldAt?.message}><input type="date" className="input" {...register('soldAt')} /></Field>
          <Field label="Pagamento"><select className="input" {...register('paymentMethod')}>{PAYMENTS.map((p) => <option key={p}>{p}</option>)}</select></Field>
        </div>
        <Field label="Status"><select className="input" {...register('status')}>{Object.entries(SALE_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <Field label="Observações"><textarea rows={2} className="input" {...register('notes')} /></Field>
        {error && <p className="rounded-lg bg-red-500/10 p-2 text-sm text-red-400">{error}</p>}
        <button className="btn w-full" disabled={isSubmitting}>{isSubmitting && <Loader2 size={15} className="animate-spin" />}Registrar venda</button>
      </form>
    </Modal>
  );
}
