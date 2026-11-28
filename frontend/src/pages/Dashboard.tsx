import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import dayjs from 'dayjs';
import 'dayjs/locale/pt-br';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Loader2 } from 'lucide-react';
import { api, brl, errMsg } from '../services/api';
import { OPP_STATUS } from '../constants';
import { Dashboard as D } from '../types';
dayjs.locale('pt-br');

const tip = { contentStyle: { background: '#0a1325', border: '1px solid #16233b', borderRadius: 8, fontSize: 12 } };

export default function Dashboard() {
  const [d, setD] = useState<D | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { api.get('/analytics/dashboard').then((r) => setD(r.data)).catch((e) => setError(errMsg(e))); }, []);
  if (error) return <p className="text-red-400">{error}</p>;
  if (!d) return <Loader2 className="animate-spin text-accent" />;
  const series = d.monthly.map((m) => ({ ...m, label: dayjs(m.month + '-01').format('MMM/YY') }));
  const kpis = [
    ['Clientes', d.customers], ['Atendimentos', d.attendances], ['Vendas', d.salesCount], ['Faturamento', brl(d.revenue)],
    ['Conversão', `${d.conversionRate.toFixed(1)}%`], ['Oportunidades abertas', `${d.openOpportunities} · ${brl(d.openOpportunitiesValue)}`],
  ];
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {kpis.map(([l, v]) => <div key={l as string} className="card"><p className="text-xs text-slate-400">{l}</p><p className="mt-1 text-lg font-semibold sm:text-xl">{v}</p></div>)}
      </div>
      {series.length === 0 ? <p className="card text-sm text-slate-400">Os gráficos aparecem assim que você registrar atendimentos e vendas.</p> : (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="card"><p className="mb-3 text-sm text-slate-400">Faturamento mensal</p>
            <ResponsiveContainer width="100%" height={220}><AreaChart data={series}><CartesianGrid stroke="#16233b" vertical={false} /><XAxis dataKey="label" stroke="#64748b" fontSize={11} /><YAxis stroke="#64748b" fontSize={11} /><Tooltip {...tip} formatter={(v) => brl(Number(v))} /><Area dataKey="revenue" name="Faturamento" stroke="#22d3ee" fill="#22d3ee22" /></AreaChart></ResponsiveContainer></div>
          <div className="card"><p className="mb-3 text-sm text-slate-400">Atendimentos e vendas por mês</p>
            <ResponsiveContainer width="100%" height={220}><BarChart data={series}><CartesianGrid stroke="#16233b" vertical={false} /><XAxis dataKey="label" stroke="#64748b" fontSize={11} /><YAxis allowDecimals={false} stroke="#64748b" fontSize={11} /><Tooltip {...tip} /><Bar dataKey="attendances" name="Atendimentos" fill="#22d3ee" radius={[4, 4, 0, 0]} /><Bar dataKey="sales" name="Vendas" fill="#3b82f6" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div>
        </div>
      )}
      <div className="card"><p className="mb-3 text-sm text-slate-400">Oportunidades por etapa</p>
        <ResponsiveContainer width="100%" height={200}><BarChart data={d.opportunitiesByStatus.map((b) => ({ ...b, label: OPP_STATUS[b.status] }))}><CartesianGrid stroke="#16233b" vertical={false} /><XAxis dataKey="label" interval={0} stroke="#64748b" fontSize={10} /><YAxis allowDecimals={false} stroke="#64748b" fontSize={11} /><Tooltip {...tip} /><Bar dataKey="count" name="Oportunidades" fill="#22d3ee" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card"><p className="mb-3 text-sm text-slate-400">Próximos compromissos</p>
          {d.upcomingEvents.length === 0 ? <p className="text-sm text-slate-500">Nenhum compromisso agendado.</p> : d.upcomingEvents.map((e) => (
            <div key={e.id} className="flex justify-between border-b border-line py-2 text-sm last:border-0"><span>{e.title}</span><span className="text-slate-400">{dayjs(e.startsAt).format('DD/MM HH:mm')}</span></div>))}</div>
        <div className="card"><p className="mb-3 text-sm text-slate-400">Clientes que precisam de retorno</p>
          {d.customersNeedingFollowUp.length === 0 ? <p className="text-sm text-slate-500">Nenhum retorno pendente.</p> : d.customersNeedingFollowUp.map((c) => (
            <Link key={c.id} to={`/clientes/${c.id}`} className="flex justify-between border-b border-line py-2 text-sm last:border-0 hover:text-accent"><span>{c.name}</span><span className="text-red-400">{dayjs(c.nextContact).format('DD/MM')}</span></Link>))}</div>
      </div>
    </div>
  );
}
