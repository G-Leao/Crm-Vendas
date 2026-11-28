import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { auth } from '../middlewares/auth';
import { HttpError, wrap } from '../middlewares/error';

const schema = z.object({
  name: z.string().min(2),
  phone: z.string().transform((v) => v.replace(/\D/g, '')).pipe(z.string().min(8)),
  email: z.string().email().or(z.literal('')).nullish().transform((v) => v || null),
  source: z.string().nullish().transform((v) => v || null),
  notes: z.string().nullish().transform((v) => v || null),
  nextContact: z.coerce.date().nullish(),
});
export const customersRouter = Router();
customersRouter.use(auth);

customersRouter.get('/', wrap(async (req, res) => {
  const q = String(req.query.q ?? '').trim();
  res.json(await prisma.customer.findMany({
    where: { userId: req.userId, ...(q && { OR: [{ name: { contains: q, mode: 'insensitive' } }, { phone: { contains: q.replace(/\D/g, '') || q } }] }) },
    orderBy: { name: 'asc' },
  }));
}));

customersRouter.get('/by-phone/:phone', wrap(async (req, res) => {
  const phone = req.params.phone.replace(/\D/g, '');
  res.json(await prisma.customer.findUnique({ where: { userId_phone: { userId: req.userId, phone } } }));
}));

customersRouter.post('/', wrap(async (req, res) => {
  const d = schema.parse(req.body);
  if (await prisma.customer.findUnique({ where: { userId_phone: { userId: req.userId, phone: d.phone } } }))
    throw new HttpError(409, 'Já existe um cliente com este telefone');
  res.status(201).json(await prisma.customer.create({ data: { ...d, userId: req.userId } }));
}));

customersRouter.get('/:id', wrap(async (req, res) => {
  const c = await prisma.customer.findFirst({
    where: { id: req.params.id, userId: req.userId },
    include: { attendances: { orderBy: { occurredAt: 'desc' } }, sales: { orderBy: { soldAt: 'desc' }, include: { items: true } }, interests: true, opportunities: true },
  });
  if (!c) throw new HttpError(404, 'Cliente não encontrado');
  res.json(c);
}));

customersRouter.put('/:id', wrap(async (req, res) => {
  const d = schema.partial().parse(req.body);
  const r = await prisma.customer.updateMany({ where: { id: req.params.id, userId: req.userId }, data: d });
  if (!r.count) throw new HttpError(404, 'Cliente não encontrado');
  res.json(await prisma.customer.findFirst({ where: { id: req.params.id, userId: req.userId } }));
}));

customersRouter.delete('/:id', wrap(async (req, res) => {
  let r;
  try { r = await prisma.customer.deleteMany({ where: { id: req.params.id, userId: req.userId } }); }
  catch (e: any) {
    if (e.code === 'P2003') throw new HttpError(409, 'Este cliente possui vendas registradas. Exclua as vendas antes de removê-lo.');
    throw e;
  }
  if (!r.count) throw new HttpError(404, 'Cliente não encontrado');
  res.status(204).end();
}));
