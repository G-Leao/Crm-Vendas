import { FormEvent, useCallback, useEffect, useState } from 'react';
import dayjs from 'dayjs';
import 'dayjs/locale/pt-br';
import { ChevronLeft, ChevronRight, Clock, Equal, Flag, Loader2, Pencil, TrendingDown, TrendingUp } from 'lucide-react';
import { api, brl, errMsg } from '../services/api';
import { ListSkeleton } from '../components/Skeleton';
import Modal, { Field } from '../components/Modal';
dayjs.locale('pt-br');

type Kind = 'PROFISSIONAL' | 'PESSOAL';
type St = 'ACIMA' | 'DENTRO' | 'ABAIXO' | 'FUTURO';
interface Week { percentBp: number; expectedCents: number; realizedCents: number; diffCents: number; achievedPct: number; status: St }
interface GoalV { amountCents: number; achievedPct: number; diffCents: number; weeks: Week[] }
interface View { year: number; month: number; realizedCents: number; periods: { index: number; start: string; end: string; days: number; state: string }[]; goals: Record<Kind, GoalV | null> }
interface Hist { year: number; month: number; realizedCents: number; goals: Record<Kind, { amountCents: number; achievedPct: number } | null> }

const KINDS: Kind[] = ['PROFISSIONAL', 'PESSOAL'];
const NAME: Record<Kind, string> = { PROFISSIONAL: 'Meta profissional', PESSOAL: 'Meta pessoal' };
const ST = {
  ACIMA: { t: 'Acima da meta', c: 'bg-emerald-400/10 text-emerald-400', Icon: TrendingUp },
  DENTRO: { t: 'Dentro da meta', c: 'bg-accent/10 text-accent', Icon: Equal },
  ABAIXO: { t: 'Abaixo da meta', c: 'bg-amber-300/10 text-amber-300', Icon: TrendingDown },
  FUTURO: { t: 'Em breve', c: 'bg-navy text-slate-400', Icon: Clock },
};
const m = (c: number) => brl(c / 100);
const parseMoney = (v: string) => { const s = v.replace(/[^\d.,]/g, ''); return Number(s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s); };

function Progress({ pct, tone }: { pct: number; tone: string }) {
  return <div className="h-2 overflow-hidden rounded-full bg-navy"><div className={`h-full rounded-full transition-all duration-700 ${tone}`} style={{ width: `${Math.min(pct, 100)}%` }} /></div>;
}
const tone = (p: number) => (p >= 100 ? 'bg-emerald-400' : 'bg-accent');
const gap = (diff: number) => (diff >= 0 ? `Superou em ${m(diff)}` : `Faltam ${m(-diff)}`);

export default function Goals() {
  const [cur, setCur] = useState(dayjs().startOf('month'));
  const [mode, setMode] = useState<'both' | Kind>('both');
  const [v, setV] = useState<View | null>(null);
  const [hist, setHist] = useState<Hist[]>([]);
  const [today, setToday] = useState('');
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<Kind | null>(null);
  const load = useCallback(() => {
    setError('');
    api.get('/goals', { params: { year: cur.year(), month: cur.month() + 1 } }).then((r) => { setV(r.data); setToday(r.data.today); }).catch((e) => setError(errMsg(e)));
    api.get('/goals/history', { params: { months: 6 } }).then((r) => setHist(r.data)).catch(() => {});
  }, [cur]);
  useEffect(() => { setV(null); load(); }, [load]);
  const kinds = mode === 'both' ? KINDS : [mode];
  const pro = v?.goals.PROFISSIONAL, per = v?.goals.PESSOAL;
  const maxHist = Math.max(1, ...hist.map((h) => h.realizedCents));
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3"><h1 className="text-2xl font-bold">Metas</h1>
        <div className="flex items-center gap-1">
          <button className="btn-ghost p-2.5" onClick={() => setCur(cur.subtract(1, 'month'))} aria-label="Mês anterior"><ChevronLeft size={16} /></button>
          <span className="min-w-[8.5rem] text-center text-sm font-medium capitalize">{cur.format('MMMM [de] YYYY')}</span>
          <button className="btn-ghost p-2.5" onClick={() => setCur(cur.add(1, 'month'))} aria-label="Próximo mês"><ChevronRight size={16} /></button></div></div>
      <div className="grid grid-cols-3 overflow-hidden rounded-xl border border-line text-sm">
        {([['both', 'Ambas'], ['PROFISSIONAL', 'Profissional'], ['PESSOAL', 'Pessoal']] as const).map(([k, l]) => (
          <button key={k} onClick={() => setMode(k)} className={`py-2.5 transition ${mode === k ? 'bg-navy text-accent' : 'text-slate-400'}`}>{l}</button>))}</div>
      {error && <p className="text-sm text-red-400">{error}</p>}
      {!v ? <ListSkeleton n={3} /> : (<>
        <div className="card"><p className="text-xs text-slate-400">Total vendido no mês</p><p className="mt-1 text-2xl font-semibold">{m(v.realizedCents)}</p>
          {pro && per && <p className="mt-1 text-xs text-slate-400">A meta pessoal está {m(per.amountCents - pro.amountCents)} acima da profissional ({(((per.amountCents / pro.amountCents) - 1) * 100).toFixed(1)}%).</p>}</div>
        <div className={`stagger grid gap-3 ${kinds.length > 1 ? 'sm:grid-cols-2' : ''}`}>{kinds.map((k) => { const g = v.goals[k]; return (
          <div key={k} className="card space-y-3">
            <div className="flex items-center justify-between"><p className="flex items-center gap-2 text-sm text-slate-400"><Flag size={14} className="text-accent" />{NAME[k]}</p>
              <button className="btn-ghost px-2.5 py-1.5 text-xs" onClick={() => setEditing(k)}>{g ? <><Pencil size={13} />Editar</> : 'Definir'}</button></div>
            {g ? (<><p className="text-xl font-semibold">{m(g.amountCents)}</p><Progress pct={g.achievedPct} tone={tone(g.achievedPct)} />
              <div className="flex justify-between text-xs"><span className="text-slate-400">{g.achievedPct.toFixed(1)}% cumprido</span><span className={g.diffCents >= 0 ? 'text-emerald-400' : 'text-slate-300'}>{gap(g.diffCents)}</span></div></>)
              : <p className="text-sm text-slate-500">Nenhuma meta definida para este mês.</p>}
          </div>); })}</div>
        <h2 className="text-sm text-slate-400">Detalhamento semanal</h2>
        <div className="stagger space-y-3">{v.periods.map((p, i) => (
          <div key={p.index} className={`card space-y-3 ${p.state === 'ATUAL' ? 'border-accent/60' : ''}`}>
            <div className="flex items-start justify-between"><div><p className="font-medium">Semana {i + 1}{p.state === 'ATUAL' && <span className="ml-2 rounded-full bg-accent/10 px-2 py-0.5 text-[11px] text-accent">em andamento</span>}</p>
              <p className="text-xs text-slate-400">{dayjs(p.start).format('DD/MM')} a {dayjs(p.end).format('DD/MM')} · {dayjs(p.start).format('ddd')} a {dayjs(p.end).format('ddd')} · {p.days} {p.days > 1 ? 'dias' : 'dia'}</p></div>
              <p className="text-xs text-slate-400">{((pro ?? per)?.weeks[i].percentBp ?? 0) / 100}% da meta</p></div>
            {kinds.map((k) => { const w = v.goals[k]?.weeks[i]; if (!w) return <p key={k} className="text-xs text-slate-600">{NAME[k]}: não definida</p>; const s = ST[w.status]; return (
              <div key={k} className="space-y-1.5 border-t border-line pt-3">
                <div className="flex items-center justify-between text-xs"><span className="text-slate-400">{kinds.length > 1 && `${NAME[k]} · `}Esperado {m(w.expectedCents)}</span>
                  <span className={`flex items-center gap-1 rounded-full px-2 py-0.5 ${s.c}`}><s.Icon size={12} />{s.t}</span></div>
                <Progress pct={w.achievedPct} tone={tone(w.achievedPct)} />
                <div className="flex justify-between text-xs"><span>Realizado {m(w.realizedCents)} ({w.achievedPct.toFixed(0)}%)</span>
                  {w.status !== 'FUTURO' && <span className={w.diffCents >= 0 ? 'text-emerald-400' : 'text-slate-300'}>{gap(w.diffCents)}</span>}</div>
              </div>); })}
          </div>))}</div>
      </>)}
      <h2 className="text-sm text-slate-400">Histórico e evolução</h2>
      <div className="card space-y-3">{hist.map((h) => (
        <button key={`${h.year}-${h.month}`} onClick={() => setCur(dayjs(new Date(h.year, h.month - 1, 1)))} className="block w-full space-y-1.5 text-left">
          <div className="flex justify-between text-sm"><span className="capitalize">{dayjs(new Date(h.year, h.month - 1, 1)).format('MMM/YY')}</span><span>{m(h.realizedCents)}</span></div>
          <Progress pct={(h.realizedCents / maxHist) * 100} tone="bg-accent/70" />
          <div className="flex gap-3 text-[11px] text-slate-400">{KINDS.map((k) => <span key={k}>{k === 'PROFISSIONAL' ? 'Prof.' : 'Pess.'}: {h.goals[k] ? `${h.goals[k]!.achievedPct.toFixed(0)}% de ${m(h.goals[k]!.amountCents)}` : 'sem meta'}</span>)}</div>
        </button>))}{hist.length === 0 && <p className="text-sm text-slate-500">Sem histórico ainda.</p>}</div>
      {editing && <GoalModal kind={editing} year={cur.year()} month={cur.month() + 1} current={v?.goals[editing]?.amountCents} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />}
    </div>
  );
}

function GoalModal({ kind, year, month, current, onClose, onSaved }: { kind: Kind; year: number; month: number; current?: number; onClose: () => void; onSaved: () => void }) {
  const [val, setVal] = useState(current ? (current / 100).toFixed(2).replace('.', ',') : '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const amount = parseMoney(val);
    if (!(amount > 0)) return setError('Informe um valor maior que zero');
    setBusy(true); setError('');
    try { await api.put(`/goals/${kind.toLowerCase()}`, { year, month, amount }); onSaved(); } catch (x) { setError(errMsg(x)); setBusy(false); }
  };
  return (
    <Modal title={`${NAME[kind]} — ${dayjs(new Date(year, month - 1, 1)).format('MMMM/YYYY')}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <Field label="Valor da meta do mês (R$)"><input className="input" inputMode="decimal" autoFocus placeholder="100.000,00" value={val} onChange={(e) => setVal(e.target.value)} /></Field>
        <p className="text-xs text-slate-500">Alterar esta meta não afeta a {kind === 'PESSOAL' ? 'profissional' : 'pessoal'}. As semanas são calculadas automaticamente.</p>
        {error && <p className="rounded-xl bg-red-500/10 p-3 text-sm text-red-400">{error}</p>}
        <button className="btn w-full" disabled={busy}>{busy && <Loader2 size={15} className="animate-spin" />}Salvar meta</button>
      </form>
    </Modal>
  );
}
