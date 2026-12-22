# CRM de Vendas

<p align="center">
  <strong>Relacionamentos melhores. Vendas mais inteligentes.</strong>
</p>

<p align="center">
  Uma plataforma de gestão comercial desenvolvida para organizar clientes, acompanhar oportunidades e transformar relacionamentos em resultados.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Status-Online-22C55E?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Frontend-React-61DAFB?style=for-the-badge&logo=react&logoColor=black" />
  <img src="https://img.shields.io/badge/Backend-Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" />
  <img src="https://img.shields.io/badge/Database-PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" />
</p>

<p align="center">
  <a href="https://crm-vendas-virid.vercel.app/"><strong>Acessar a aplicação</strong></a><br>
  Conta demo: <code>demo@crmvendas.dev</code> · senha <code>Demo@2026</code>
</p>

---

## Sobre o projeto

O **CRM de Vendas** é uma aplicação web desenvolvida para auxiliar profissionais comerciais no gerenciamento de clientes, organização de atendimentos e acompanhamento de resultados individuais.

A proposta é oferecer um ambiente centralizado no qual cada vendedor possa registrar informações importantes sobre seus clientes, acompanhar oportunidades de negócio e visualizar seu desempenho comercial.

O sistema busca simplificar a rotina de vendas, reduzir a perda de informações e proporcionar maior controle sobre o relacionamento com cada cliente.

## Funcionalidades

Funcionalidades implementadas:

- [x] Estrutura inicial do projeto.
- [x] Configuração inicial do ambiente de desenvolvimento.
- [x] Modelagem inicial do banco de dados.
- [x] Autenticação de usuários.
- [x] Dashboard comercial.
- [x] Cadastro e gerenciamento de clientes.
- [x] Registro de telefones e informações de contato.
- [x] Histórico de atendimentos.
- [x] Anotações sobre interesses e necessidades dos clientes.
- [x] Acompanhamento de oportunidades de venda.
- [x] Indicadores de desempenho individual.
- [x] Metas comerciais.
- [x] Calendário de compromissos e retornos.
- [x] Vendas e relatórios comerciais.
- [ ] Lembretes de acompanhamento de clientes.

## Tecnologias

### Frontend
- React
- JavaScript
- Vite
- CSS

### Backend
- Node.js
- Express
- TypeScript

### Banco de dados
- PostgreSQL
- Prisma ORM

### Ferramentas
- Git
- GitHub
- VS Code

## Estrutura do projeto

A aplicação utiliza uma arquitetura separada entre frontend e backend, permitindo a evolução independente das camadas da aplicação.

```text
CRM DE VENDAS/
│
├── backend/
│   ├── prisma/
│   ├── src/
│   ├── .env
│   └── package.json
│
├── frontend/
│   ├── src/
│   ├── public/
│   └── package.json
│
└── README.md
```

## Executando localmente

### 1. Pré-requisitos

- Node.js
- npm
- PostgreSQL

### 2. Clone o repositório

```bash
git clone https://github.com/G-Leao/Crm-Vendas.git
cd Crm-Vendas
```

### 3. Configure o backend

```bash
cd backend
npm install
```

Crie o arquivo `.env` e configure a conexão com o PostgreSQL:

```env
DATABASE_URL="postgresql://USUARIO:SENHA@localhost:5432/crm_de_vendas"
```

### 4. Configure o banco de dados

```bash
npx prisma migrate dev
npx prisma generate
```

### 5. Inicie o backend

```bash
npm run dev
```

### 6. Inicie o frontend

Em outro terminal:

```bash
cd frontend
npm install
npm run dev
```

Acesse o endereço disponibilizado pelo Vite, normalmente:

```text
http://localhost:5173
```

## Roadmap

| Etapa | Objetivo |
|---|---|
| 01 | Estrutura e configuração inicial |
| 02 | Autenticação e gerenciamento de contas |
| 03 | Cadastro e gestão de clientes |
| 04 | Histórico de relacionamentos e atendimentos |
| 05 | Dashboard e indicadores comerciais |
| 06 | Metas e acompanhamento de desempenho |
| 07 | Calendário e lembretes inteligentes |
| 08 | Evolução para uma plataforma SaaS |

## Metas comerciais

- API: `GET /api/goals?year=&month=`, `GET /api/goals/history` e `PUT /api/goals/profissional|pessoal`.
- Testes: `cd backend && npm test`.
- Após atualizar: execute `npx prisma migrate dev --name add_goals` em `backend`.

## Visão do produto

A visão de longo prazo é transformar o CRM de Vendas em uma plataforma SaaS voltada à produtividade comercial.

A aplicação poderá evoluir para oferecer diferentes planos de assinatura, gestão individual de contas, acompanhamento de indicadores e ferramentas que ajudem profissionais a manter relacionamentos comerciais mais organizados e eficientes.

## Desenvolvedor

**Gustavo Leão**

Estudante de Engenharia de Software e desenvolvedor Front-end.

- GitHub: [@G-Leao](https://github.com/G-Leao)
- LinkedIn: [Gustavo Leão](https://linkedin.com/in/Gustavo-leaodev)
- Portfolio: [gustavol.vercel.app](https://gustavol.vercel.app)

---

<p align="center">
  Desenvolvido com dedicação e propósito.
  <br />
  <strong>CRM de Vendas — Organize. Relacione. Venda.</strong>
</p>
