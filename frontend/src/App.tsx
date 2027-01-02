import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import Customers from './pages/Customers';
import Attendances from './pages/Attendances';
import Opportunities from './pages/Opportunities';
import Sales from './pages/Sales';
import Agenda from './pages/Agenda';
import Reports from './pages/Reports';
import Goals from './pages/Goals';
import { Forgot, Reset } from './pages/Recovery';
import { Privacy, Terms } from './pages/Legal';
import CustomerDetail from './pages/CustomerDetail';

function Protected() {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex min-h-screen items-center justify-center"><Loader2 className="animate-spin text-accent" /></div>;
  return user ? <Layout /> : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <BrowserRouter><AuthProvider><Routes>
      <Route path="/login" element={<Auth />} /><Route path="/cadastro" element={<Auth />} /><Route path="/esqueci-senha" element={<Forgot />} /><Route path="/redefinir-senha" element={<Reset />} />
      <Route path="/privacidade" element={<Privacy />} /><Route path="/termos" element={<Terms />} />
      <Route element={<Protected />}><Route path="/" element={<Dashboard />} /><Route path="/clientes" element={<Customers />} /><Route path="/clientes/:id" element={<CustomerDetail />} /><Route path="/vendas" element={<Sales />} /><Route path="/agenda" element={<Agenda />} /><Route path="/metas" element={<Goals />} /><Route path="/relatorios" element={<Reports />} /><Route path="/atendimentos" element={<Attendances />} /><Route path="/oportunidades" element={<Opportunities />} /></Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes></AuthProvider></BrowserRouter>
  );
}
