# CRM Comercial Individual — Etapa 1 (backend base)

## Rodar
1. Crie o banco: `createdb crm` (PostgreSQL 14+)
2. `cd backend && cp .env.example .env` (ajuste DATABASE_URL e JWT_SECRET)
3. `npm install && npx prisma migrate dev --name init`
4. `npm run dev` → http://localhost:3333/api/health

## Pronto
- Schema Prisma completo (todas as entidades, userId em tudo, índices, enums)
- Auth (register/login/me): bcrypt + JWT, rate limit, Helmet, CORS, erros centralizados
- CRUD de clientes com isolamento por userId e checagem de telefone duplicado

## Etapa 2
- Atendimentos (com followUpAt cria retorno na agenda), oportunidades, vendas (total calculado no servidor), agenda (intervalo e atrasados)

## Etapa 3
- GET /api/analytics/dashboard e /api/analytics/reports?from=&to=&compareFrom=&compareTo= (vendas canceladas fora do faturamento)

## Próximas etapas
Dashboard + Relatórios → Frontend → Seed → Deploy #Dashboard/Relatórios → Frontend → Seed → Deploy

## Etapa 4 — Frontend (base)
`cd frontend && npm install && npm run dev` → http://localhost:5173 (proxy /api → :3333).
Pronto: login/cadastro, rotas protegidas, layout responsivo escuro, Dashboard com gráficos reais, Clientes (CRUD + busca).
Etapa 5: Atendimentos (cria retorno na agenda) e Oportunidades (Kanban com arrastar e soltar + seletor para celular).
Etapa 6: Vendas (itens dinâmicos, cancelar/alterar status), Agenda (mês/semana/dia, atrasados, concluir) e ficha do cliente com histórico completo.
Etapa 7: Relatórios (período, atalhos, comparação com período anterior, top produtos) e seed.
Etapa 8: recuperação de senha (token com hash, expira em 1h, uso único) e DEPLOY.md.
Pendente: recuperação de senha.

## Seed de demonstração (opcional)
`cd backend && npm run seed` cria `demo@crm.local` / `demo12345` com dados prefixados por [DEMO]. Não use em produção.
