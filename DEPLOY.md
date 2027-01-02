# Deploy

## 1. Banco PostgreSQL
Use um Postgres gerenciado (Neon, Supabase, Railway, Render). Copie a connection string para `DATABASE_URL`. Ative o backup automático do provedor e teste uma restauração.

## 2. Backend (Railway, Render, Fly…)
- Root: `backend` · Build: `npm install && npm run build` · Release/pré-start: `npm run migrate:deploy` · Start: `npm start`
- Variáveis: `DATABASE_URL`, `JWT_SECRET` (gere com `openssl rand -hex 32`; em produção precisa de ao menos 32 caracteres), `CORS_ORIGIN` (URL exata do frontend, sem barra final), `APP_URL` (mesma URL do frontend), `NODE_ENV=production`
- Em produção a API recusa subir com segredo de exemplo, origem curinga ou URLs sem HTTPS/localhost.
- Teste: `GET https://SEU-BACKEND/api/health` (verifica também o banco; 503 se ele não responder)

## 3. Frontend (Vercel ou Netlify)
- Root: `frontend` · Build: `npm run build` · Saída: `dist`
- Variável: `VITE_API_URL=https://SEU-BACKEND` (sem `/api`, sem barra final)
- O `vercel.json` faz o fallback das rotas do React Router e aplica os cabeçalhos de segurança; o `public/_redirects` cobre o Netlify.

## 4. Antes de usar com clientes reais
- **E-mail de recuperação de senha:** em produção o envio está desativado até você plugar um provedor em `backend/src/services/mailer.ts`.
- Seed de demonstração é bloqueado em produção; só roda com `ALLOW_DEMO_SEED=1`, para a demo pública. Nunca insira dados reais na conta demo.
- Sessão JWT de 7 dias no `localStorage`, com revogação ao sair, trocar ou redefinir a senha.
- Nunca versione credenciais reais, nem em `.env.example`. Se alguma já foi versionada, troque a senha correspondente.
- Veja `SECURITY.md` para backup, logs, monitoramento e resposta a incidentes.
