# Deploy

## 0. Antes de tudo — gere as migrations
O repositório ainda não tem a pasta `backend/prisma/migrations`. Rode **uma vez** no seu computador:
`cd backend && npx prisma migrate dev --name init` e **commite** a pasta gerada. O deploy usa `prisma migrate deploy`, que só aplica migrations existentes.

## 1. Banco PostgreSQL
Use um Postgres gerenciado (Neon, Supabase, Railway, Render). Copie a connection string para `DATABASE_URL`.

## 2. Backend (Railway, Render, Fly…)
- Root: `backend` · Build: `npm install && npm run build` · Release/pré-start: `npm run migrate:deploy` · Start: `npm start`
- Variáveis: `DATABASE_URL`, `JWT_SECRET` (gere com `openssl rand -hex 32`), `CORS_ORIGIN` (URL exata do frontend, sem barra final), `APP_URL` (mesma URL do frontend), `NODE_ENV=production`
- Teste: `GET https://SEU-BACKEND/api/health`

## 3. Frontend (Vercel ou Netlify)
- Root: `frontend` · Build: `npm run build` · Saída: `dist`
- Variável: `VITE_API_URL=https://SEU-BACKEND` (sem `/api`, sem barra final)
- O `vercel.json` e o `public/_redirects` já fazem o fallback das rotas do React Router.

## 4. Pendências antes de usar com clientes reais
- **E-mail de recuperação de senha:** em produção o envio está desativado até você plugar um provedor em `backend/src/services/mailer.ts`.
- Nunca rode o seed em produção.
- Sessão em `localStorage` (JWT de 7 dias, sem revogação); a troca de senha não derruba sessões já abertas.
- Faça backup do banco (a maioria dos provedores gerenciados oferece).
