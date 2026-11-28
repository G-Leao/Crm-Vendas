import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
declare global { namespace Express { interface Request { userId: string } } }
export function auth(req: Request, res: Response, next: NextFunction) {
  const h = req.headers.authorization;
  if (!h?.startsWith('Bearer ')) return res.status(401).json({ error: 'Não autenticado' });
  try {
    req.userId = (jwt.verify(h.slice(7), env.JWT_SECRET) as { sub: string }).sub;
    next();
  } catch { res.status(401).json({ error: 'Token inválido ou expirado' }); }
}
