import { Router } from 'express';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { env } from '../config/env';
import { auth } from '../middlewares/auth';
import { HttpError, wrap } from '../middlewares/error';
import { sendResetEmail } from '../services/mailer';

const registerSchema = z.object({ name: z.string().min(2), email: z.string().email(), password: z.string().min(8).max(72) });
const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1) });
const sign = (id: string) => jwt.sign({ sub: id }, env.JWT_SECRET, { expiresIn: '7d' });
export const authRouter = Router();

authRouter.post('/register', wrap(async (req, res) => {
  const d = registerSchema.parse(req.body);
  const email = d.email.toLowerCase();
  if (await prisma.user.findUnique({ where: { email } })) throw new HttpError(409, 'E-mail já cadastrado');
  const user = await prisma.user.create({ data: { name: d.name, email, passwordHash: await bcrypt.hash(d.password, 12) } });
  res.status(201).json({ token: sign(user.id), user: { id: user.id, name: user.name, email } });
}));

authRouter.post('/login', wrap(async (req, res) => {
  const d = loginSchema.parse(req.body);
  const user = await prisma.user.findUnique({ where: { email: d.email.toLowerCase() } });
  if (!user || !(await bcrypt.compare(d.password, user.passwordHash))) throw new HttpError(401, 'Credenciais inválidas');
  res.json({ token: sign(user.id), user: { id: user.id, name: user.name, email: user.email } });
}));

authRouter.get('/me', auth, wrap(async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.userId }, select: { id: true, name: true, email: true } });
  if (!user) throw new HttpError(401, 'Usuário não encontrado');
  res.json(user);
}));

const sha = (t: string) => crypto.createHash('sha256').update(t).digest('hex');

// Resposta sempre igual: não revela se o e-mail existe. Só o hash do token é salvo no banco.
authRouter.post('/forgot', wrap(async (req, res) => {
  const { email } = z.object({ email: z.string().email() }).parse(req.body);
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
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

authRouter.post('/reset', wrap(async (req, res) => {
  const d = z.object({ token: z.string().min(10), password: z.string().min(8).max(72) }).parse(req.body);
  const rec = await prisma.passwordResetToken.findUnique({ where: { tokenHash: sha(d.token) } });
  if (!rec || rec.usedAt || rec.expiresAt < new Date()) throw new HttpError(400, 'Link inválido ou expirado');
  await prisma.$transaction([
    prisma.user.update({ where: { id: rec.userId }, data: { passwordHash: await bcrypt.hash(d.password, 12) } }),
    prisma.passwordResetToken.update({ where: { id: rec.id }, data: { usedAt: new Date() } }),
  ]);
  res.json({ message: 'Senha redefinida com sucesso' });
}));
