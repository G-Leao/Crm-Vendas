# Segurança e privacidade

## Como o sistema protege os dados

- Senhas com hash bcrypt (custo 12); tokens de redefinição guardados só como hash SHA-256, com validade de 1 hora e uso único.
- Sessão JWT (HS256, 7 dias) com versão de sessão no banco: sair, trocar ou redefinir a senha revoga os tokens anteriores.
- Toda consulta é escopada pelo usuário autenticado; registros de outra conta respondem como não encontrados.
- Validação de entrada com limites de tamanho e de valor; total da venda calculado no servidor, em centavos.
- Rate limit global e mais restrito nas rotas de autenticação; cabeçalhos de segurança na API (Helmet) e no frontend (CSP e afins no `vercel.json`); respostas da API sem cache.
- Em produção, a API recusa subir com segredo fraco ou de exemplo, origem curinga ou URLs sem HTTPS.
- Listagens têm teto de 1000 registros por página (`?limit=` e `?offset=`).

## Direitos do titular (LGPD)

- Exportação completa dos dados da conta: `GET /api/auth/me/export` (JSON, sem segredos).
- Exclusão da conta e de todos os dados vinculados: `DELETE /api/auth/me` com confirmação por senha.
- Aceite dos Termos e da Política de Privacidade registrado no cadastro, com data e versão.
- Páginas públicas: `/privacidade` e `/termos` no frontend.

## Operação

- Backup: usar o backup automático do provedor de banco e testar a restauração periodicamente. Sem teste de restauração, backup é só uma promessa.
- Logs: a API registra apenas nome e código de erros internos, sem corpo de requisição nem dados de clientes. Retenção de logs segue o provedor de hospedagem.
- Monitoramento: `GET /api/health` verifica também o banco e responde 503 se ele não responder; apontar um monitor externo para essa rota.
- Dependências: Dependabot semanal para backend e frontend; revisar e mergear as atualizações.
- Segredos: nunca versionar `.env` nem credenciais reais em arquivos de exemplo. Se um segredo vazar no histórico, trocar a credencial é obrigatório; apagar o arquivo não basta.
- Seed de demonstração: bloqueado em produção salvo com `ALLOW_DEMO_SEED=1`. A conta demo é pública; nunca inserir dados reais nela.

## Incidentes

1. Conter: revogar sessões (trocar `JWT_SECRET` derruba todos os tokens), suspender a conta afetada se houver.
2. Avaliar quais dados e titulares foram afetados, sem apagar evidências.
3. Comunicar titulares afetados e a ANPD quando a LGPD exigir, com o que aconteceu, quais dados e o que foi feito.
4. Corrigir a causa, registrar o ocorrido e revisar esta página.

## Pendências conhecidas

- Provedor de e-mail de recuperação de senha ainda não plugado em produção (`backend/src/services/mailer.ts`).
- Sessão no `localStorage`: um XSS no frontend poderia ler o token. A CSP reduz o risco; migrar para cookie `httpOnly` com proteção CSRF é evolução futura.
- Textos legais sem revisão jurídica e sem canal formal de encarregado (DPO) definido.
