import { ReactNode, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import dayjs from 'dayjs';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { api, brl, errMsg } from '../services/api';
import { ATT_STATUS, OPP_STATUS } from '../constants';

export default function CustomerDetail() {
  const { id } = useParams();
  const [c, setC] = useState<any>(null);
  const [error, setError] = useState('');
  useEffect(() => { api.get(`/customers/${id}`).then((r) => setC(r.data)).catch((e) => setError(errMsg(e))); }, [id]);
  if (error) return <p className="text-red-400">{error}</p>;
  if (!c) return <Loader2 className="animate-spin text-accent" />;
  const Sec = ({ t, empty, children }: { t: string; empty: boolean; children: ReactNode }) => (
    <div className="card"><p className="mb-2 text-sm text-slate-400">{t}</p>{empty ? <p className="text-sm text-slate-600">Nenhum registro.</p> : children}</div>);
  return (
    <div className="space-y-4">
      <Link to="/clientes" className="inline-flex items-center gap-1 text-sm text-slate-400 hover:text-accent"><ArrowLeft size={14} />Clientes</Link>
      <div className="card"><h1 className="text-xl font-bold">{c.name}</h1>
        <p className="text-sm text-slate-400">{c.phone}{c.email && ` · ${c.email}`}{c.source && ` · Origem: ${c.source}`}</p>
        <p className="text-xs text-slate-500">Cliente desde {dayjs(c.createdAt).format('DD/MM/YYYY')}{c.nextContact && ` · Próximo contato: ${dayjs(c.nextContact).format('DD/MM/YYYY')}`}</p>
        {c.notes && <p className="mt-2 text-sm">{c.notes}</p>}</div>
      <Sec t="Histórico de atendimentos" empty={!c.attendances.length}>{c.attendances.map((a: any) => (
        <div key={a.id} className="border-b border-line py-2 text-sm last:border-0"><p>{a.description}</p><p className="text-xs text-slate-500">{dayjs(a.occurredAt).format('DD/MM/YYYY HH:mm')} · {ATT_STATUS[a.status]}{a.interestIn && ` · ${a.interestIn}`}</p></div>))}</Sec>
      <Sec t="Histórico de compras" empty={!c.sales.length}>{c.sales.map((s: any) => (
        <div key={s.id} className="flex justify-between border-b border-line py-2 text-sm last:border-0"><span>{s.items.map((i: any) => `${i.quantity}× ${i.name}`).join(', ')}<span className="block text-xs text-slate-500">{dayjs(s.soldAt).format('DD/MM/YYYY')} · {s.status}</span></span><span className={s.status === 'CANCELADA' ? 'text-slate-500 line-through' : 'text-accent'}>{brl(Number(s.total))}</span></div>))}</Sec>
      <Sec t="Oportunidades" empty={!c.opportunities.length}>{c.opportunities.map((o: any) => (
        <div key={o.id} className="flex justify-between border-b border-line py-2 text-sm last:border-0"><span>{o.product}<span className="block text-xs text-slate-500">{OPP_STATUS[o.status]}</span></span><span>{brl(Number(o.estimatedValue))}</span></div>))}</Sec>
    </div>
  );
}
