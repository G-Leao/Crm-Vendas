import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { BarChart3, CalendarDays, LayoutDashboard, LogOut, Menu, MessageSquare, ShoppingBag, Target, Users, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const nav = [{ to: '/', label: 'Dashboard', icon: LayoutDashboard }, { to: '/clientes', label: 'Clientes', icon: Users }, { to: '/atendimentos', label: 'Atendimentos', icon: MessageSquare }, { to: '/oportunidades', label: 'Oportunidades', icon: Target }, { to: '/vendas', label: 'Vendas', icon: ShoppingBag }, { to: '/agenda', label: 'Agenda', icon: CalendarDays }, { to: '/relatorios', label: 'Relatórios', icon: BarChart3 }];

export default function Layout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-screen lg:flex">
      <aside className={`fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-line bg-card p-4 transition-transform lg:static lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="mb-8 flex items-center justify-between px-2">
          <span className="text-lg font-bold tracking-tight">CRM<span className="text-accent">.</span>Vendas</span>
          <button className="lg:hidden" onClick={() => setOpen(false)} aria-label="Fechar menu"><X size={18} /></button>
        </div>
        <nav className="flex-1 space-y-1">
          {nav.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/'} onClick={() => setOpen(false)}
              className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${isActive ? 'bg-navy text-accent' : 'text-slate-400 hover:bg-navy/60 hover:text-slate-200'}`}>
              <Icon size={17} />{label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-line pt-3">
          <p className="truncate px-2 text-sm">{user?.name}</p>
          <p className="truncate px-2 text-xs text-slate-500">{user?.email}</p>
          <button onClick={logout} className="btn-ghost mt-3 w-full justify-center"><LogOut size={15} />Sair</button>
        </div>
      </aside>
      {open && <div className="fixed inset-0 z-20 bg-black/60 lg:hidden" onClick={() => setOpen(false)} />}
      <div className="min-w-0 flex-1">
        <header className="flex items-center gap-3 border-b border-line p-4 lg:hidden">
          <button onClick={() => setOpen(true)} aria-label="Abrir menu"><Menu size={20} /></button><span className="font-bold">CRM<span className="text-accent">.</span>Vendas</span>
        </header>
        <main className="mx-auto max-w-6xl p-4 sm:p-6"><Outlet /></main>
      </div>
    </div>
  );
}
