import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import dayjs, { Dayjs } from 'dayjs';
import 'dayjs/locale/pt-br';
import { ChevronLeft, ChevronRight, Loader2, Plus, Trash2, UserRound } from 'lucide-react';
import { api, errMsg } from '../services/api';
import { CalEvent, Customer } from '../types';
import { EVENT_TYPE } from '../constants';
import Modal, { Field } from '../components/Modal';
dayjs.locale('pt-br');

type View = 'month' | 'week' | 'day';
const overdue = (e: CalEvent) => !e.done && dayjs(e.startsAt).isBefore(dayjs());
const chipCls = (e: CalEvent) => (e.done ? 'bg-slate-700/40 text-slate-500 line-through' : overdue(e) ? 'bg-red-500/15 text-red-300' : 'bg-accent/15 text-accent');

export default function Agenda() {
  const [view, setView] = useState<View>('month');
  const [cur, setCur] = useState(dayjs());
  const [events, setEvents] = useState<CalEvent[] | null>(null);
  const [late, setLate] = useState(0);
  const [error, setError] = useState('');
  const [modal, setModal] = useState<{ ev: CalEvent | null; date: Dayjs } | null>(null);
  const from = view === 'month' ? cur.startOf('month').startOf('week') : cur.startOf(view as any);
  const to = view === 'month' ? cur.endOf('month').endOf('week') : cur.endOf(view as any);
  const key = `${view}${cur.format('YYYY-MM-DD')}`;
  const load = useCallback(() => {
    api.get(`/events/range/${from.toISOString()}/${to.toISOString()}`).then((r) => setEvents(r.data)).catch((e) => setError(errMsg(e)));
    api.get('/events/status/overdue').then((r) => setLate(r.data.length)).catch(() => {});
  }, [key]); // eslint-disable-line
  useEffect(() => { setEvents(null); load(); }, [load]);
  const step = (n: number) => setCur(cur.add(n, view as any));
  const days: Dayjs[] = [];
  for (let d = from; d.isBefore(to); d = d.add(1, 'day')) days.push(d);
  const on = (d: Dayjs) => (events ?? []).filter((e) => dayjs(e.startsAt).isSame(d, 'day'));
  const toggle = async (e: CalEvent) => { try { await api.put(`/events/${e.id}`, { done: !e.done }); load(); } catch (x) { setError(errMsg(x)); } };
  const title = view === 'month' ? cur.format('MMMM [de] YYYY') : view === 'week' ? `${from.format('DD/MM')} – ${to.format('DD/MM/YYYY')}` : cur.format('dddd, DD [de] MMMM');
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-bold">Agenda</h1><button className="btn" onClick={() => setModal({ ev: null, date: cur })}><Plus size={16} />Novo compromisso</button></div>
      {late > 0 && <p className="rounded-lg bg-red-500/10 p-2 text-sm text-red-300">Você tem {late} compromisso(s) atrasado(s).</p>}
      <div className="flex flex-wrap items-center gap-2">
        <button className="btn-ghost p-2" onClick={() => step(-1)} aria-label="Anterior"><ChevronLeft size={16} /></button>
        <button className="btn-ghost" onClick={() => setCur(dayjs())}>Hoje</button>
        <button className="btn-ghost p-2" onClick={() => step(1)} aria-label="Próximo"><ChevronRight size={16} /></button>
        <span className="mx-2 font-medium capitalize">{title}</span>
        <div className="ml-auto flex overflow-hidden rounded-lg border border-line text-sm">
          {(['month', 'week', 'day'] as View[]).map((v) => <button key={v} onClick={() => setView(v)} className={`px-3 py-1.5 ${view === v ? 'bg-navy text-accent' : 'text-slate-400'}`}>{{ month: 'Mês', week: 'Semana', day: 'Dia' }[v]}</button>)}
        </div>
      </div>
      {error && <p className="text-sm text-red-400">{error}</p>}
      {!events ? <Loader2 className="animate-spin text-accent" /> : view === 'month' ? (
        <div className="overflow-x-auto"><div className="grid min-w-[640px] grid-cols-7 gap-px overflow-hidden rounded-xl border border-line bg-line">
          {days.slice(0, 7).map((d) => <div key={d.day()} className="bg-card p-2 text-center text-xs capitalize text-slate-400">{d.format('ddd')}</div>)}
          {days.map((d) => (
            <div key={d.format()} className={`min-h-[96px] cursor-pointer bg-card p-1.5 ${d.month() !== cur.month() ? 'opacity-40' : ''}`} onClick={() => { setCur(d); setView('day'); }}>
              <span className={`text-xs ${d.isSame(dayjs(), 'day') ? 'rounded bg-accent px-1.5 font-bold text-bg' : 'text-slate-400'}`}>{d.date()}</span>
              <div className="mt-1 space-y-1">
                {on(d).slice(0, 3).map((e) => <button key={e.id} onClick={(x) => { x.stopPropagation(); setModal({ ev: e, date: d }); }} className={`block w-full truncate rounded px-1 text-left text-[11px] ${chipCls(e)}`}>{dayjs(e.startsAt).format('HH:mm')} {e.title}</button>)}
                {on(d).length > 3 && <p className="text-[11px] text-slate-500">+{on(d).length - 3}</p>}
              </div>
            </div>))}
        </div></div>
      ) : (
        <div className={view === 'week' ? 'grid gap-3 md:grid-cols-2 lg:grid-cols-4' : 'space-y-3'}>
          {days.map((d) => (
            <div key={d.format()} className="card">
              <p className={`mb-2 text-sm font-medium capitalize ${d.isSame(dayjs(), 'day') ? 'text-accent' : ''}`}>{d.format('ddd, DD/MM')}</p>
              {on(d).length === 0 ? <p className="text-xs text-slate-600">Sem compromissos</p> : on(d).map((e) => (
                <div key={e.id} className="flex items-start gap-2 border-b border-line py-2 text-sm last:border-0">
                  <input type="checkbox" checked={e.done} onChange={() => toggle(e)} className="mt-1" aria-label="Concluído" />
                  <button className="min-w-0 flex-1 text-left" onClick={() => setModal({ ev: e, date: d })}>
                    <span className={`block truncate ${e.done ? 'text-slate-500 line-through' : overdue(e) ? 'text-red-300' : ''}`}>{e.title}</span>
                    <span className="text-xs text-slate-500">{dayjs(e.startsAt).format('HH:mm')} · {EVENT_TYPE[e.type]}{e.customer && ` · ${e.customer.name}`}</span>
                  </button>
                </div>))}
            </div>))}
        </div>)}
      {modal && <EventModal ev={modal.ev} date={modal.date} onClose={() => setModal(null)} onSaved={() => { setModal(null); load(); }} />}
    </div>
  );
}

const schema = z.object({ title: z.string().min(1, 'Informe o título'), type: z.string(), customerId: z.string(), startsAt: z.string().min(1, 'Informe data e hora'), description: z.string(), done: z.boolean() });
type F = z.infer<typeof schema>;

function EventModal({ ev, date, onClose, onSaved }: { ev: CalEvent | null; date: Dayjs; onClose: () => void; onSaved: () => void }) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [error, setError] = useState('');
  useEffect(() => { api.get('/customers').then((r) => setCustomers(r.data)); }, []);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<F>({
    resolver: zodResolver(schema),
    defaultValues: ev ? { title: ev.title, type: ev.type, customerId: ev.customerId ?? '', startsAt: dayjs(ev.startsAt).format('YYYY-MM-DDTHH:mm'), description: ev.description ?? '', done: ev.done }
      : { title: '', type: 'LEMBRETE', customerId: '', startsAt: date.hour(9).minute(0).format('YYYY-MM-DDTHH:mm'), description: '', done: false },
  });
  const submit = async (d: F) => {
    setError('');
    const body = { title: d.title, type: d.type, customerId: d.customerId || null, startsAt: new Date(d.startsAt).toISOString(), description: d.description || null, done: d.done };
    try { ev ? await api.put(`/events/${ev.id}`, body) : await api.post('/events', body); onSaved(); } catch (e) { setError(errMsg(e)); }
  };
  const del = async () => { if (ev && confirm('Excluir este compromisso?')) try { await api.delete(`/events/${ev.id}`); onSaved(); } catch (e) { setError(errMsg(e)); } };
  return (
    <Modal title={ev ? 'Editar compromisso' : 'Novo compromisso'} onClose={onClose}>
      <form onSubmit={handleSubmit(submit)} className="space-y-3">
        <Field label="Título" error={errors.title?.message}><input className="input" {...register('title')} /></Field>
        <Field label="Tipo"><select className="input" {...register('type')}>{Object.entries(EVENT_TYPE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <Field label="Cliente (opcional)"><select className="input" {...register('customerId')}><option value="">—</option>{customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
        <Field label="Data e horário" error={errors.startsAt?.message}><input type="datetime-local" className="input" {...register('startsAt')} /></Field>
        <Field label="Descrição"><textarea rows={2} className="input" {...register('description')} /></Field>
        {ev && <label className="flex items-center gap-2 text-sm"><input type="checkbox" {...register('done')} />Concluído</label>}
        {ev?.customerId && <Link to={`/clientes/${ev.customerId}`} className="btn-ghost w-full justify-center"><UserRound size={15} />Abrir cadastro e histórico do cliente</Link>}
        {error && <p className="rounded-lg bg-red-500/10 p-2 text-sm text-red-400">{error}</p>}
        <div className="flex gap-2"><button className="btn flex-1" disabled={isSubmitting}>{isSubmitting && <Loader2 size={15} className="animate-spin" />}Salvar</button>{ev && <button type="button" onClick={del} className="btn-ghost text-red-400" aria-label="Excluir"><Trash2 size={15} /></button>}</div>
      </form>
    </Modal>
  );
}
