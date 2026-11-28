import { useEffect, useState } from 'react';
import dayjs from 'dayjs';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Loader2 } from 'lucide-react';
import { api, brl, errMsg } from '../services/api';

interface Sum { attendances: number; salesCount: number; revenue: number; avgTicket: number; conversionRate: number; openOpportunities: number; lostOpportunities: number }
interface Report { current: Sum; previous: Sum | null; evolution: { month: string; revenue: number; sales: number; attendances: number }[]; topProducts: { name: string; quantity: number; revenue: number }[]; mostRequested: { name: string; count: number }[] }
const tip = { contentStyle: { background: '#0a1325', border: '1px solid #16233b', borderRadius: 8, fontSize: 12 } };
const fmt = 'YYYY-MM-DD';
const presets: [string, () => [string, string]][] = [
  ['Este mês', () => [dayjs().startOf('month').format(fmt), dayjs().format(fmt)]],
  ['Mês passado', () => [dayjs().subtract(1, 'month').startOf('month').format(fmt), dayjs().subtract(1, 'month').endOf('month').format(fmt)]],
  ['Últimos 3 meses', () => [dayjs().subtract(2, 'month').startOf('month').format(fmt), dayjs().format(fmt)]],
  ['Este ano', () => [dayjs().startOf('year').format(fmt), dayjs().format(fmt)]],
];

export default function Reports() {
  const [from, setFrom] = useState(presets[2][1]()[0]);
  const [to, setTo] = useState(presets[2][1]()[1]);
  const [compare, setCompare] = useState(true);
  const [r, setR] = useState<Report | null>(null);
  const [error, setError] = useState('');
  const invalid = !from || !to || from > to;
  useEffect(() => {
    if (invalid) return;
    setR(null); setError('');
    const days = dayjs(to).diff(dayjs(from), 'day') + 1;
    const params: Record<string, string> = { from: dayjs(from).startOf('day').toISOString(), to: dayjs(to).endOf('day').toISOString() };
    if (compare) { params.compareFrom = dayjs(from).subtract(days, 'day').startOf('day').toISOString(); params.compareTo = dayjs(from).subtract(1, 'day').endOf('day').toISOString(); }
    api.get('/analytics/reports', { params }).then((x) => setR(x.data)).catch((e) => setError(errMsg(e)));
  }, [from, to, compare, invalid]);

  const delta = (cur: number, prev?: number, lowerIsBetter = false) => {
    if (prev == null) return null;
    if (prev === 0) return <span className="text-xs text-slate-500">{cur === 0 ? '0%' : 'novo'}</span>;
    const p = ((cur - prev) / prev) * 100;
    const good = lowerIsBetter ? p <= 0 : p >= 0;
    return <span className={`text-xs ${good ? 'text-emerald-400' : 'text-red-400'}`}>{p >= 0 ? '▲' : '▼'} {Math.abs(p).toFixed(1)}%</span>;
  };
  const evo = r?.evolution.map((m) => ({ ...m, label: dayjs(m.month + '-01').format('MM/YY') })) ?? [];
  const metrics: [string, string, number, keyof Sum, boolean?][] = r ? [
    ['Atendimentos', String(r.current.attendances), r.current.attendances, 'attendances'], ['Vendas', String(r.current.salesCount), r.current.salesCount, 'salesCount'],
    ['Faturamento', brl(r.current.revenue), r.current.revenue, 'revenue'], ['Ticket médio', brl(r.current.avgTicket), r.current.avgTicket, 'avgTicket'],
    ['Taxa de conversão', `${r.current.conversionRate.toFixed(1)}%`, r.current.conversionRate, 'conversionRate'], ['Oportunidades abertas', String(r.current.openOpportunities), r.current.openOpportunities, 'openOpportunities'],
    ['Oportunidades perdidas', String(r.current.lostOpportunities), r.current.lostOpportunities, 'lostOpportunities', true],
  ] : [];
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Relatórios</h1>
      <div className="card space-y-3">
        <div className="flex flex-wrap gap-2">{presets.map(([l, fn]) => <button key={l} className="btn-ghost text-xs" onClick={() => { const [a, b] = fn(); setFrom(a); setTo(b); }}>{l}</button>)}</div>
        <div className="flex flex-wrap items-center gap-3">
          <input type="date" className="input w-auto" value={from} onChange={(e) => setFrom(e.target.value)} /><span className="text-slate-500">até</span><input type="date" className="input w-auto" value={to} onChange={(e) => setTo(e.target.value)} />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={compare} onChange={(e) => setCompare(e.target.checked)} />Comparar com período anterior</label>
        </div>
        {invalid && <p className="text-xs text-red-400">A data inicial deve ser anterior à final.</p>}
      </div>
      {error && <p className="text-red-400">{error}</p>}
      {!r && !error && !invalid && <Loader2 className="animate-spin text-accent" />}
      {r && (<>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{metrics.map(([l, v, n, k, inv]) => (
          <div key={l} className="card"><p className="text-xs text-slate-400">{l}</p><p className="mt-1 text-lg font-semibold">{v}</p>{delta(n, r.previous?.[k], inv)}</div>))}</div>
        {evo.length === 0 ? <p className="card text-sm text-slate-400">Sem dados no período selecionado.</p> : (
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="card"><p className="mb-3 text-sm text-slate-400">Evolução mensal — faturamento</p><ResponsiveContainer width="100%" height={220}><BarChart data={evo}><CartesianGrid stroke="#16233b" vertical={false} /><XAxis dataKey="label" stroke="#64748b" fontSize={11} /><YAxis stroke="#64748b" fontSize={11} /><Tooltip {...tip} formatter={(v) => brl(Number(v))} /><Bar dataKey="revenue" name="Faturamento" fill="#22d3ee" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div>
            <div className="card"><p className="mb-3 text-sm text-slate-400">Atendimentos e vendas</p><ResponsiveContainer width="100%" height={220}><BarChart data={evo}><CartesianGrid stroke="#16233b" vertical={false} /><XAxis dataKey="label" stroke="#64748b" fontSize={11} /><YAxis allowDecimals={false} stroke="#64748b" fontSize={11} /><Tooltip {...tip} /><Bar dataKey="attendances" name="Atendimentos" fill="#22d3ee" radius={[4, 4, 0, 0]} /><Bar dataKey="sales" name="Vendas" fill="#3b82f6" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div>
          </div>)}
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="card"><p className="mb-2 text-sm text-slate-400">Produtos mais vendidos</p>{r.topProducts.length === 0 ? <p className="text-sm text-slate-600">Sem vendas no período.</p> : r.topProducts.map((p) => <div key={p.name} className="flex justify-between border-b border-line py-2 text-sm last:border-0"><span>{p.name}</span><span className="text-slate-400">{p.quantity} un · {brl(p.revenue)}</span></div>)}</div>
          <div className="card"><p className="mb-2 text-sm text-slate-400">Produtos mais procurados (atendimentos)</p>{r.mostRequested.length === 0 ? <p className="text-sm text-slate-600">Sem atendimentos com interesse registrado.</p> : r.mostRequested.map((p) => <div key={p.name} className="flex justify-between border-b border-line py-2 text-sm last:border-0"><span>{p.name}</span><span className="text-slate-400">{p.count}×</span></div>)}</div>
        </div>
      </>)}
    </div>
  );
}
