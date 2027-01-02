import { Router } from 'express';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { env } from '../config/env';
import { auth } from '../middlewares/auth';
import { HttpError, wrap } from '../middlewares/error';
import { sendResetEmail } from '../services/mailer';
import { TERMS_VERSION } from '../services/security';

const email = z.string().trim().max(254).email();
const password = z.string().min(8).max(72);
const registerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email,
  password,
  acceptTerms: z.literal(true, { errorMap: () => ({ message: 'É preciso aceitar os Termos de Uso e a Política de Privacidade' }) }),
});
const loginSchema = z.object({ email, password: z.string().min(1).max(72) });
const sign = (id: string, tv: number) => jwt.sign({ sub: id, tv }, env.JWT_SECRET, { expiresIn: '7d', algorithm: 'HS256' });
// Hash fictício: login de e-mail inexistente gasta o mesmo tempo de um login real.
const DUMMY_HASH = '$2b$12$C6UzMDM.H6dfI/f/IKcEeO7ZBJkVvJ0kVvJ0kVvJ0kVvJ0kVvJ0kV';
export const authRouter = Router();

const limiter = (limit: number, skipSuccessfulRequests = false) => rateLimit({
  windowMs: 15 * 60_000, limit, skipSuccessfulRequests,
  handler: (_req, res) => res.status(429).json({ error: 'Muitas tentativas. Aguarde alguns minutos e tente de novo.' }),
});

authRouter.post('/register', limiter(10), wrap(async (req, res) => {
  const d = registerSchema.parse(req.body);
  const mail = d.email.toLowerCase();
  if (await prisma.user.findUnique({ where: { email: mail } })) throw new HttpError(409, 'Não foi possível concluir o cadastro com estes dados');
  const user = await prisma.user.create({
    data: { name: d.name, email: mail, passwordHash: await bcrypt.hash(d.password, 12), termsAcceptedAt: new Date(), termsVersion: TERMS_VERSION },
  });
  res.status(201).json({ token: sign(user.id, user.tokenVersion), user: { id: user.id, name: user.name, email: mail } });
}));

authRouter.post('/login', limiter(10, true), wrap(async (req, res) => {
  const d = loginSchema.parse(req.body);
  const user = await prisma.user.findUnique({ where: { email: d.email.toLowerCase() } });
  const ok = await bcrypt.compare(d.password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) throw new HttpError(401, 'Credenciais inválidas');
  res.json({ token: sign(user.id, user.tokenVersion), user: { id: user.id, name: user.name, email: user.email } });
}));

authRouter.get('/me', auth, wrap(async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.userId }, select: { id: true, name: true, email: true } });
  if (!user) throw new HttpError(401, 'Usuário não encontrado');
  res.json(user);
}));

// Sair revoga todas as sessões da conta (tokenVersion), não só a do navegador atual.
authRouter.post('/logout', auth, wrap(async (req, res) => {
  await prisma.user.update({ where: { id: req.userId }, data: { tokenVersion: { increment: 1 } } });
  res.status(204).end();
}));

authRouter.post('/change-password', auth, limiter(10), wrap(async (req, res) => {
  const d = z.object({ currentPassword: z.string().min(1).max(72), newPassword: password }).parse(req.body);
  const user = await prisma.user.findUnique({ where: { id: req.userId } });
  if (!user || !(await bcrypt.compare(d.currentPassword, user.passwordHash))) throw new HttpError(401, 'Senha atual incorreta');
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await bcrypt.hash(d.newPassword, 12), tokenVersion: { increment: 1 } },
  });
  res.json({ token: sign(updated.id, updated.tokenVersion) });
}));

// Portabilidade e acesso (LGPD): exporta todos os dados da própria conta, sem segredos.
authRouter.get('/me/export', auth, wrap(async (req, res) => {
  const userId = req.userId;
  const [user, customers, attendances, opportunities, sales, events, goals, products] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { id: true, name: true, email: true, createdAt: true, termsAcceptedAt: true, termsVersion: true } }),
    prisma.customer.findMany({ where: { userId }, include: { interests: true } }),
    prisma.attendance.findMany({ where: { userId } }),
    prisma.opportunity.findMany({ where: { userId } }),
    prisma.sale.findMany({ where: { userId }, include: { items: true } }),
    prisma.calendarEvent.findMany({ where: { userId } }),
    prisma.goal.findMany({ where: { userId } }),
    prisma.product.findMany({ where: { userId } }),
  ]);
  res.setHeader('Content-Disposition', 'attachment; filename="meus-dados-crm-vendas.json"');
  res.json({ exportedAt: new Date().toISOString(), user, customers, attendances, opportunities, sales, events, goals, products });
}));

// Exclusão da conta e de todos os dados vinculados, com confirmação por senha.
authRouter.delete('/me', auth, limiter(5), wrap(async (req, res) => {
  const d = z.object({ password: z.string().min(1).max(72) }).parse(req.body);
  const user = await prisma.user.findUnique({ where: { id: req.userId } });
  if (!user || !(await bcrypt.compare(d.password, user.passwordHash))) throw new HttpError(401, 'Senha incorreta');
  await prisma.$transaction([
    prisma.sale.deleteMany({ where: { userId: user.id } }),
    prisma.user.delete({ where: { id: user.id } }),
  ]);
  res.status(204).end();
}));

const sha = (t: string) => crypto.createHash('sha256').update(t).digest('hex');

// Resposta sempre igual: não revela se o e-mail existe. Só o hash do token é salvo no banco.
authRouter.post('/forgot', limiter(5), wrap(async (req, res) => {
  const { email: mail } = z.object({ email }).parse(req.body);
  const user = await prisma.user.findUnique({ where: { email: mail.toLowerCase() } });
  if (user) {
    const token = crypto.randomBytes(32).toString('hex');
    await prisma.$transaction([
      prisma.passwordResetToken.deleteMany({ where: { userId: user.id } }),
      prisma.passwordResetToken.create({ data: { userId: user.id, tokenHash: sha(token), expiresAt: new Date(Date.now() + 3600_000) } }),
    ]);
    await sendResetEmail(user.email, `${env.APP_URL}/redefinir-senha?token=${token}`);
  }
  res.json({ message: 'Se o e-mail estiver cadastrado, enviaremos as instruções.' });
}));

authRouter.post('/reset', limiter(10), wrap(async (req, res) => {
  const d = z.object({ token: z.string().min(10).max(200), password }).parse(req.body);
  const rec = await prisma.passwordResetToken.findUnique({ where: { tokenHash: sha(d.token) } });
  if (!rec || rec.usedAt || rec.expiresAt < new Date()) throw new HttpError(400, 'Link inválido ou expirado');
  // Reivindica o token de forma atômica: uso simultâneo do mesmo link só passa uma vez.
  const claimed = await prisma.passwordResetToken.updateMany({ where: { id: rec.id, usedAt: null }, data: { usedAt: new Date() } });
  if (!claimed.count) throw new HttpError(400, 'Link inválido ou expirado');
  await prisma.user.update({
    where: { id: rec.userId },
    data: { passwordHash: await bcrypt.hash(d.password, 12), tokenVersion: { increment: 1 } },
  });
  res.json({ message: 'Senha redefinida com sucesso' });
}));
