import { ReactNode } from 'react';
import { Link } from 'react-router-dom';

function Shell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mx-auto min-h-screen max-w-3xl p-4 sm:p-8">
      <Link to="/login" className="text-sm text-accent">Voltar</Link>
      <h1 className="mb-1 mt-4 text-2xl font-bold">{title}</h1>
      <p className="mb-6 text-xs text-slate-500">Versão 2027-01-01. Texto informativo, sem revisão jurídica.</p>
      <div className="card space-y-4 p-6 text-sm leading-relaxed text-slate-300">{children}</div>
    </div>
  );
}

const H = ({ children }: { children: ReactNode }) => <h2 className="pt-2 font-semibold text-slate-100">{children}</h2>;

export function Privacy() {
  return (
    <Shell title="Política de Privacidade">
      <H>Quais dados são tratados</H>
      <p>Dados da sua conta (nome, e-mail e senha protegida por hash) e os dados que você cadastra para gerenciar suas vendas: clientes (nome, telefone, e-mail, origem e anotações), atendimentos, oportunidades, vendas, compromissos e metas. Não há coleta de dados de navegação para publicidade e nenhum cookie de rastreamento é usado; a sessão fica no armazenamento local do seu navegador.</p>
      <H>Finalidade e base legal</H>
      <p>Os dados são usados somente para operar o CRM da sua conta, com base na execução do serviço que você solicita ao criar a conta e no seu aceite destes termos. Os dados dos clientes que você cadastra são tratados por você, que deve ter base legal própria para registrá-los; o sistema apenas os armazena e organiza para o seu uso.</p>
      <H>Compartilhamento e operadores</H>
      <p>Os dados ficam nos provedores de hospedagem e banco de dados contratados para operar a aplicação. Não vendemos dados nem os compartilhamos para marketing. Nenhum serviço de inteligência artificial recebe os seus dados.</p>
      <H>Retenção e exclusão</H>
      <p>Os dados permanecem enquanto a conta existir. Você pode excluir registros a qualquer momento e excluir a conta inteira, o que apaga também todos os dados vinculados. Tokens de redefinição de senha expiram em 1 hora e só o hash deles é guardado. Cópias de segurança do provedor de banco podem reter dados por período limitado após a exclusão, conforme a política desse provedor.</p>
      <H>Seus direitos</H>
      <p>Você pode acessar e exportar todos os dados da sua conta em formato JSON pela rota de exportação da API, corrigir os dados nas telas do sistema e excluir a conta. Para pedidos sobre dados pessoais, use o canal de contato do responsável pelo sistema.</p>
      <H>Conta de demonstração</H>
      <p>A conta demo é pública e compartilhada: qualquer pessoa pode ver o que for cadastrado nela. Nunca insira dados reais de clientes na demonstração.</p>
      <H>Segurança</H>
      <p>Senhas são guardadas com hash bcrypt, o acesso exige autenticação, cada conta só enxerga os próprios dados e sessões podem ser revogadas ao sair ou trocar a senha. Nenhum sistema é totalmente imune a incidentes; se houver incidente com dados pessoais, os titulares afetados serão comunicados conforme a LGPD.</p>
    </Shell>
  );
}

export function Terms() {
  return (
    <Shell title="Termos de Uso">
      <H>O serviço</H>
      <p>O CRM de Vendas é uma ferramenta de organização comercial para registrar clientes, atendimentos, oportunidades, vendas, compromissos e metas. Não há cobrança, planos pagos, cupons ou processamento de pagamentos dentro do sistema: valores de vendas são apenas registros informados por você.</p>
      <H>Sua conta</H>
      <p>Você é responsável por manter a senha em sigilo e por tudo o que for feito com a sua conta. Não cadastre dados de terceiros sem base legal, nem conteúdo ilícito. A conta de demonstração é pública e não deve receber dados reais.</p>
      <H>Disponibilidade</H>
      <p>O serviço é oferecido como está, sem garantia de disponibilidade contínua. Faça exportações periódicas dos seus dados pela rota de exportação da API.</p>
      <H>Encerramento</H>
      <p>Você pode excluir a conta a qualquer momento, o que apaga os dados vinculados. Contas usadas de forma abusiva podem ser suspensas.</p>
      <H>Alterações</H>
      <p>Estes termos podem mudar; a versão aceita no cadastro fica registrada na sua conta e mudanças relevantes serão comunicadas no próprio sistema.</p>
    </Shell>
  );
}
