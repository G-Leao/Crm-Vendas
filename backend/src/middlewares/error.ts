import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';
export class HttpError extends Error { constructor(public status: number, message: string) { super(message); } }
export const wrap = (fn: (req: Request, res: Response) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction) => fn(req, res).catch(next);
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) return res.status(400).json({ error: 'Dados inválidos', details: err.flatten().fieldErrors });
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') return res.status(409).json({ error: 'Já existe um registro com estes dados' });
    if (err.code === 'P2003') return res.status(409).json({ error: 'Registro vinculado a outros dados' });
    if (err.code === 'P2025') return res.status(404).json({ error: 'Não encontrado' });
  }
  console.error(err);
  res.status(500).json({ error: 'Erro interno' });
}
