import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { BarChart3, CalendarDays, CalendarPlus, Flag, Home, LogOut, LucideIcon, MessageSquare, MoreHorizontal, Plus, ShoppingBag, Target, UserPlus, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Modal from './Modal';

const nav = [
  { to: '/', label: 'Dashboard', icon: Home }, { to: '/clientes', label: 'Clientes', icon: Users }, { to: '/atendimentos', label: 'Atendimentos', icon: MessageSquare },
  { to: '/oportunidades', label: 'Oportunidades', icon: Target }, { to: '/vendas', label: 'Vendas', icon: ShoppingBag }, { to: '/agenda', label: 'Agenda', icon: CalendarDays }, { to: '/metas', label: 'Metas', icon: Flag }, { to: '/relatorios', label: 'Relatórios', icon: BarChart3 },
];
const quick = [
  { to: '/clientes?novo=1', label: 'Novo cliente', icon: UserPlus }, { to: '/atendimentos?novo=1', label: 'Novo atendimento', icon: MessageSquare },
  { to: '/vendas?novo=1', label: 'Nova venda', icon: ShoppingBag }, { to: '/oportunidades?novo=1', label: 'Nova oportunidade', icon: Target }, { to: '/agenda?novo=1', label: 'Novo compromisso', icon: CalendarPlus },
];
const Row = ({ label, icon: Icon, onClick, danger }: { label: string; icon: LucideIcon; onClick: () => void; danger?: boolean }) => (
  <button onClick={onClick} className={`flex w-full items-center gap-3 rounded-xl p-3 text-left transition hover:bg-navy active:scale-[.98] ${danger ? 'text-red-400' : ''}`}>
    <span className="grid h-10 w-10 place-items-center rounded-full bg-navy text-accent"><Icon size={18} className={danger ? 'text-red-400' : ''} /></span>{label}</button>
);
const tab = ({ isActive }: { isActive: boolean }) => `flex flex-col items-center gap-0.5 py-2 text-[11px] transition ${isActive ? 'text-accent' : 'text-slate-500'}`;

export default function Layout() {
  const { user, logout } = useAuth();
  const go = useNavigate();
  const loc = useLocation();
  const [sheet, setSheet] = useState<null | 'new' | 'more'>(null);
  const to = (p: string) => { setSheet(null); go(p); };
  return (
    <div className="min-h-screen lg:flex">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-line bg-card p-4 lg:flex">
        <span className="mb-6 px-2 text-lg font-bold tracking-tight">CRM<span className="text-accent">.</span>Vendas</span>
        <button className="btn mb-4 w-full" onClick={() => setSheet('new')}><Plus size={16} />Novo</button>
        <nav className="flex-1 space-y-1">{nav.map(({ to: t, label, icon: Icon }) => (
          <NavLink key={t} to={t} end={t === '/'} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition ${isActive ? 'bg-navy text-accent' : 'text-slate-400 hover:bg-navy/60 hover:text-slate-200'}`}><Icon size={17} />{label}</NavLink>))}</nav>
        <div className="border-t border-line pt-3"><p className="truncate px-2 text-sm">{user?.name}</p><p className="truncate px-2 text-xs text-slate-500">{user?.email}</p>
          <button onClick={logout} className="btn-ghost mt-3 w-full"><LogOut size={15} />Sair</button></div>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-line bg-bg/90 px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))] backdrop-blur lg:hidden">
          <span className="font-bold">CRM<span className="text-accent">.</span>Vendas</span>
          <span className="grid h-8 w-8 place-items-center rounded-full bg-navy text-sm font-semibold text-accent">{user?.name?.[0]?.toUpperCase()}</span>
        </header>
        <main className="mx-auto max-w-6xl p-4 pb-28 sm:p-6 lg:pb-8"><div key={loc.pathname} className="anim-rise"><Outlet /></div></main>
      </div>
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 items-center border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        <NavLink to="/" end className={tab}><Home size={20} />Início</NavLink>
        <NavLink to="/clientes" className={tab}><Users size={20} />Clientes</NavLink>
        <button onClick={() => setSheet('new')} aria-label="Criar novo" className="mx-auto -mt-6 grid h-14 w-14 place-items-center rounded-full bg-accent text-bg shadow-lg shadow-accent/30 transition active:scale-90"><Plus size={26} /></button>
        <NavLink to="/agenda" className={tab}><CalendarDays size={20} />Agenda</NavLink>
        <button onClick={() => setSheet('more')} className={tab({ isActive: false })}><MoreHorizontal size={20} />Mais</button>
      </nav>
      {sheet === 'new' && <Modal title="Criar novo" onClose={() => setSheet(null)}>{quick.map((q) => <Row key={q.to} label={q.label} icon={q.icon} onClick={() => to(q.to)} />)}</Modal>}
      {sheet === 'more' && <Modal title="Mais opções" onClose={() => setSheet(null)}>
        {nav.slice(2).filter((n) => n.to !== '/agenda').map((n) => <Row key={n.to} label={n.label} icon={n.icon} onClick={() => to(n.to)} />)}
        <Row label="Sair da conta" icon={LogOut} danger onClick={logout} /></Modal>}
    </div>
  );
}
