import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
declare global { namespace Express { interface Request { userId: string } } }

// Além da assinatura, confere a versão da sessão no banco: sair, trocar ou
// redefinir a senha incrementa tokenVersion e revoga os tokens anteriores.
export async function auth(req: Request, res: Response, next: NextFunction) {
  const h = req.headers.authorization;
  if (!h?.startsWith('Bearer ')) return res.status(401).json({ error: 'Não autenticado' });
  try {
    const payload = jwt.verify(h.slice(7), env.JWT_SECRET, { algorithms: ['HS256'] }) as { sub: string; tv?: number };
    const user = await prisma.user.findUnique({ where: { id: payload.sub }, select: { tokenVersion: true } });
    if (!user || user.tokenVersion !== (typeof payload.tv === 'number' ? payload.tv : 0)) {
      return res.status(401).json({ error: 'Sessão revogada ou expirada' });
    }
    req.userId = payload.sub;
    next();
  } catch { res.status(401).json({ error: 'Token inválido ou expirado' }); }
}
