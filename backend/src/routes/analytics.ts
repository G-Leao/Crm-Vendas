import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { auth } from '../middlewares/auth';
import { wrap } from '../middlewares/error';

const OPEN = ['NOVA', 'EM_NEGOCIACAO', 'AGUARDANDO_RETORNO'] as const;
const range = (f?: Date, t?: Date) => (f || t ? { ...(f && { gte: f }), ...(t && { lte: t }) } : undefined);
const num = (v: unknown) => Number(v ?? 0);

// Métricas do período. Venda cancelada nunca entra no faturamento.
// Conversão = oportunidades concluídas / total de oportunidades criadas no período.
async function summary(userId: string, from?: Date, to?: Date) {
  const sold = { userId, status: 'CONCLUIDA' as const, soldAt: range(from, to) };
  const created = { userId, createdAt: range(from, to) };
  const [attendances, sales, opps, won, lost, open] = await Promise.all([
    prisma.attendance.count({ where: { userId, occurredAt: range(from, to) } }),
    prisma.sale.aggregate({ where: sold, _count: true, _sum: { total: true } }),
    prisma.opportunity.count({ where: created }),
    prisma.opportunity.count({ where: { ...created, status: 'CONCLUIDA' } }),
    prisma.opportunity.count({ where: { ...created, status: 'PERDIDA' } }),
    prisma.opportunity.aggregate({ where: { ...created, status: { in: [...OPEN] } }, _count: true, _sum: { estimatedValue: true } }),
  ]);
  const revenue = num(sales._sum.total);
  return {
    attendances, salesCount: sales._count, revenue,
    avgTicket: sales._count ? revenue / sales._count : 0,
    conversionRate: opps ? (won / opps) * 100 : 0,
    openOpportunities: open._count, openOpportunitiesValue: num(open._sum.estimatedValue),
    lostOpportunities: lost,
  };
}

async function monthly(userId: string, from: Date, to: Date) {
  const [sales, att] = await Promise.all([
    prisma.$queryRaw<{ month: string; revenue: number; sales: number }[]>`
      SELECT to_char(date_trunc('month', "soldAt"), 'YYYY-MM') AS month,
             COALESCE(SUM("total"), 0)::float AS revenue, COUNT(*)::int AS sales
      FROM "Sale" WHERE "userId" = ${userId} AND "status"::text = 'CONCLUIDA'
        AND "soldAt" >= ${from} AND "soldAt" <= ${to} GROUP BY 1 ORDER BY 1`,
    prisma.$queryRaw<{ month: string; attendances: number }[]>`
      SELECT to_char(date_trunc('month', "occurredAt"), 'YYYY-MM') AS month, COUNT(*)::int AS attendances
      FROM "Attendance" WHERE "userId" = ${userId} AND "occurredAt" >= ${from} AND "occurredAt" <= ${to}
      GROUP BY 1 ORDER BY 1`,
  ]);
  const map = new Map<string, { month: string; revenue: number; sales: number; attendances: number }>();
  for (const s of sales) map.set(s.month, { month: s.month, revenue: s.revenue, sales: s.sales, attendances: 0 });
  for (const a of att) map.set(a.month, { ...(map.get(a.month) ?? { month: a.month, revenue: 0, sales: 0 }), attendances: a.attendances });
  return [...map.values()].sort((a, b) => a.month.localeCompare(b.month));
}

export const analyticsRouter = Router();
analyticsRouter.use(auth);

analyticsRouter.get('/dashboard', wrap(async (req, res) => {
  const userId = req.userId;
  const now = new Date();
  const from = new Date(now.getFullYear(), now.getMonth() - 11, 1);
  const [customers, totals, series, byStatus, upcoming, followUps] = await Promise.all([
    prisma.customer.count({ where: { userId } }),
    summary(userId),
    monthly(userId, from, now),
    prisma.opportunity.groupBy({ by: ['status'], where: { userId }, _count: true, _sum: { estimatedValue: true } }),
    prisma.calendarEvent.findMany({ where: { userId, done: false, startsAt: { gte: now } }, orderBy: { startsAt: 'asc' }, take: 5, include: { customer: { select: { id: true, name: true } } } }),
    prisma.customer.findMany({ where: { userId, nextContact: { lte: now } }, orderBy: { nextContact: 'asc' }, take: 10, select: { id: true, name: true, phone: true, nextContact: true } }),
  ]);
  res.json({
    customers, ...totals, monthly: series,
    opportunitiesByStatus: byStatus.map((b) => ({ status: b.status, count: b._count, value: num(b._sum.estimatedValue) })),
    upcomingEvents: upcoming, customersNeedingFollowUp: followUps,
  });
}));

const MAX_RANGE_MS = 5 * 366 * 864e5;
const q = z.object({
  from: z.coerce.date(), to: z.coerce.date(),
  compareFrom: z.coerce.date().optional(), compareTo: z.coerce.date().optional(),
}).refine((d) => d.from <= d.to && d.to.getTime() - d.from.getTime() <= MAX_RANGE_MS, { message: 'Período inválido ou maior que 5 anos' })
  .refine((d) => (!d.compareFrom && !d.compareTo) || (!!d.compareFrom && !!d.compareTo && d.compareFrom <= d.compareTo && d.compareTo.getTime() - d.compareFrom.getTime() <= MAX_RANGE_MS),
    { message: 'Período de comparação inválido' });

analyticsRouter.get('/reports', wrap(async (req, res) => {
  const { from, to, compareFrom, compareTo } = q.parse(req.query);
  const userId = req.userId;
  const [current, evolution, topProducts, topInterests] = await Promise.all([
    summary(userId, from, to),
    monthly(userId, from, to),
    prisma.$queryRaw<{ name: string; quantity: number; revenue: number }[]>`
      SELECT si."name", SUM(si."quantity")::int AS quantity, SUM(si."quantity" * si."unitPrice")::float AS revenue
      FROM "SaleItem" si JOIN "Sale" s ON s."id" = si."saleId"
      WHERE s."userId" = ${userId} AND s."status"::text = 'CONCLUIDA' AND s."soldAt" >= ${from} AND s."soldAt" <= ${to}
      GROUP BY si."name" ORDER BY quantity DESC LIMIT 10`,
    prisma.attendance.groupBy({ by: ['interestIn'], where: { userId, interestIn: { not: null }, occurredAt: { gte: from, lte: to } }, _count: true, orderBy: { _count: { interestIn: 'desc' } }, take: 10 }),
  ]);
  const previous = compareFrom && compareTo ? await summary(userId, compareFrom, compareTo) : null;
  res.json({
    current, previous, evolution, topProducts,
    mostRequested: topInterests.map((i) => ({ name: i.interestIn, count: i._count })),
  });
}));
