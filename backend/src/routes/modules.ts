import { z } from 'zod';
import { Router } from 'express';
import { prisma } from '../config/prisma';
import { auth } from '../middlewares/auth';
import { HttpError, wrap } from '../middlewares/error';
import { assertCustomer, crud } from './crud';

const date = z.coerce.date();

// Atendimentos — com followUpAt cria automaticamente o retorno na agenda
export const attendancesRouter = crud({
  model: 'attendance', orderBy: { occurredAt: 'desc' }, filters: ['customerId', 'status'],
  include: { customer: { select: { id: true, name: true } } },
  schema: z.object({
    customerId: z.string().uuid(), occurredAt: date, interestIn: z.string().optional(),
    description: z.string().min(1), notes: z.string().optional(),
    interestLevel: z.number().int().min(1).max(5).optional(),
    purchaseProbability: z.number().int().min(0).max(100).optional(),
    result: z.string().optional(), needsFollowUp: z.boolean().default(false),
    status: z.enum(['NOVO_CONTATO', 'EM_ATENDIMENTO', 'INTERESSADO', 'AGUARDANDO_DECISAO', 'VENDA_REALIZADA', 'SEM_INTERESSE']).default('NOVO_CONTATO'),
    followUpAt: date.optional(),
  }),
  afterCreate: async (userId, a, raw) => {
    if (!raw.followUpAt) return;
    const c = await prisma.customer.findUnique({ where: { id: a.customerId } });
    await prisma.$transaction([
      prisma.calendarEvent.create({ data: { userId, customerId: a.customerId, type: 'RETORNO_CLIENTE', title: `Retorno: ${c?.name ?? 'cliente'}`, description: a.interestIn ?? undefined, startsAt: raw.followUpAt } }),
      prisma.customer.update({ where: { id: a.customerId }, data: { nextContact: raw.followUpAt } }),
    ]);
  },
});

export const opportunitiesRouter = crud({
  model: 'opportunity', orderBy: { createdAt: 'desc' }, filters: ['status', 'customerId'],
  include: { customer: { select: { id: true, name: true } } },
  schema: z.object({
    customerId: z.string().uuid(), product: z.string().min(1), estimatedValue: z.coerce.number().min(0),
    expectedDate: date.nullish(), priority: z.enum(['BAIXA', 'MEDIA', 'ALTA']).default('MEDIA'),
    status: z.enum(['NOVA', 'EM_NEGOCIACAO', 'AGUARDANDO_RETORNO', 'CONCLUIDA', 'PERDIDA']).default('NOVA'),
    notes: z.string().nullish(),
  }),
});

export const eventsRouter = crud({
  model: 'calendarEvent', orderBy: { startsAt: 'asc' }, filters: ['customerId', 'type'],
  // Ao concluir um retorno, o cliente deixa de aparecer em "precisam de retorno"
  afterUpdate: async (userId, id) => {
    const e = await prisma.calendarEvent.findFirst({ where: { id, userId } });
    if (e?.done && e.type === 'RETORNO_CLIENTE' && e.customerId)
      await prisma.customer.updateMany({ where: { id: e.customerId, userId, nextContact: { lte: e.startsAt } }, data: { nextContact: null } });
  },
  include: { customer: { select: { id: true, name: true } } },
  schema: z.object({
    customerId: z.string().uuid().nullish(),
    type: z.enum(['RETORNO_CLIENTE', 'OPORTUNIDADE_FUTURA', 'REUNIAO', 'ATENDIMENTO_AGENDADO', 'LEMBRETE']),
    title: z.string().min(1), description: z.string().nullish(), startsAt: date, endsAt: date.optional(), done: z.boolean().default(false),
  }),
});
// Eventos em intervalo (visões dia/semana/mês) e atrasados
eventsRouter.get('/range/:from/:to', auth, wrap(async (req, res) => {
  res.json(await prisma.calendarEvent.findMany({
    where: { userId: req.userId, startsAt: { gte: new Date(req.params.from), lte: new Date(req.params.to) } },
    include: { customer: { select: { id: true, name: true } } }, orderBy: { startsAt: 'asc' },
  }));
}));
eventsRouter.get('/status/overdue', auth, wrap(async (req, res) => {
  res.json(await prisma.calendarEvent.findMany({ where: { userId: req.userId, done: false, startsAt: { lt: new Date() } }, orderBy: { startsAt: 'asc' } }));
}));

// Vendas — total calculado no servidor a partir dos itens
const saleSchema = z.object({
  customerId: z.string().uuid(), soldAt: date, paymentMethod: z.string().optional(), notes: z.string().optional(),
  status: z.enum(['PENDENTE', 'CONCLUIDA', 'CANCELADA']).default('CONCLUIDA'),
  items: z.array(z.object({ name: z.string().min(1), quantity: z.number().int().min(1), unitPrice: z.coerce.number().min(0) })).min(1),
});
export const salesRouter = Router();
salesRouter.use(auth);
salesRouter.get('/', wrap(async (req, res) => {
  res.json(await prisma.sale.findMany({ where: { userId: req.userId }, include: { items: true, customer: { select: { id: true, name: true } } }, orderBy: { soldAt: 'desc' } }));
}));
salesRouter.post('/', wrap(async (req, res) => {
  const d = saleSchema.parse(req.body);
  await assertCustomer(req.userId, d.customerId);
  const total = d.items.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
  const { items, ...rest } = d;
  res.status(201).json(await prisma.sale.create({ data: { ...rest, total, userId: req.userId, items: { create: items } }, include: { items: true } }));
}));
salesRouter.patch('/:id/status', wrap(async (req, res) => {
  const { status } = z.object({ status: saleSchema.shape.status }).parse(req.body);
  const n = await prisma.sale.updateMany({ where: { id: req.params.id, userId: req.userId }, data: { status } });
  if (!n.count) throw new HttpError(404, 'Venda não encontrada');
  res.json({ ok: true });
}));
salesRouter.delete('/:id', wrap(async (req, res) => {
  const n = await prisma.sale.deleteMany({ where: { id: req.params.id, userId: req.userId } });
  if (!n.count) throw new HttpError(404, 'Venda não encontrada');
  res.status(204).end();
}));
