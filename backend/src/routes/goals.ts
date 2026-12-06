import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { auth } from '../middlewares/auth';
import { HttpError, wrap } from '../middlewares/error';
import { buildMonthView, monthRangeUtc, toLocalYmd } from '../services/goals';

type Kind = 'PROFISSIONAL' | 'PESSOAL';
const kinds: Record<string, Kind> = { profissional: 'PROFISSIONAL', pessoal: 'PESSOAL' };
const cents = (v: unknown) => Math.round(Number(v) * 100);
const ym = z.object({ year: z.coerce.number().int().min(2000).max(2100), month: z.coerce.number().int().min(1).max(12) });

// Conta só vendas CONCLUÍDAS (mesma regra do faturamento no dashboard); canceladas e pendentes ficam de fora.
const salesIn = (userId: string, from: Date, to: Date) =>
  prisma.sale.findMany({ where: { userId, status: 'CONCLUIDA', soldAt: { gte: from, lt: to } }, select: { soldAt: true, total: true } });

export const goalsRouter = Router();
goalsRouter.use(auth);

goalsRouter.get('/', wrap(async (req, res) => {
  const today = toLocalYmd(new Date());
  const { year, month } = ym.parse({ year: req.query.year ?? today.slice(0, 4), month: req.query.month ?? today.slice(5, 7) });
  const { from, to } = monthRangeUtc(year, month);
  const [rows, sales] = await Promise.all([prisma.goal.findMany({ where: { userId: req.userId, year, month } }), salesIn(req.userId, from, to)]);
  const amounts: Partial<Record<Kind, number>> = {};
  for (const g of rows) amounts[g.kind as Kind] = cents(g.amount);
  res.json({ ...buildMonthView(year, month, amounts, sales.map((s) => ({ soldAt: s.soldAt, total: cents(s.total) })), today), today });
}));

// Histórico dos últimos N meses (padrão 6), do mais recente para o mais antigo
goalsRouter.get('/history', wrap(async (req, res) => {
  const n = z.coerce.number().int().min(1).max(24).default(6).parse(req.query.months);
  const today = toLocalYmd(new Date());
  let y = Number(today.slice(0, 4)), m = Number(today.slice(5, 7));
  const list: { year: number; month: number }[] = [];
  for (let i = 0; i < n; i++) { list.push({ year: y, month: m }); m--; if (m === 0) { m = 12; y--; } }
  const first = list[list.length - 1], last = list[0];
  const [goals, sales] = await Promise.all([
    prisma.goal.findMany({ where: { userId: req.userId, OR: list } }),
    salesIn(req.userId, monthRangeUtc(first.year, first.month).from, monthRangeUtc(last.year, last.month).to),
  ]);
  res.json(list.map(({ year, month }) => {
    const key = `${year}-${String(month).padStart(2, '0')}`;
    const realizedCents = sales.filter((s) => toLocalYmd(s.soldAt).startsWith(key)).reduce((a, s) => a + cents(s.total), 0);
    const g = (k: Kind) => { const r = goals.find((x) => x.year === year && x.month === month && x.kind === k); if (!r) return null; const a = cents(r.amount); return { amountCents: a, achievedPct: a ? Math.round((realizedCents / a) * 10000) / 100 : 0 }; };
    return { year, month, realizedCents, goals: { PROFISSIONAL: g('PROFISSIONAL'), PESSOAL: g('PESSOAL') } };
  }));
}));

// Cada tipo de meta é gravado de forma independente (editar uma nunca altera a outra)
goalsRouter.put('/:kind', wrap(async (req, res) => {
  const kind = kinds[req.params.kind];
  if (!kind) throw new HttpError(404, 'Tipo de meta inválido');
  const d = ym.extend({ amount: z.coerce.number().positive('Informe um valor maior que zero').max(99999999.99) }).parse(req.body);
  const amount = Math.round(d.amount * 100) / 100;
  const g = await prisma.goal.upsert({
    where: { userId_year_month_kind: { userId: req.userId, year: d.year, month: d.month, kind } },
    create: { userId: req.userId, year: d.year, month: d.month, kind, amount },
    update: { amount },
  });
  res.json({ kind: g.kind, year: g.year, month: g.month, amountCents: cents(g.amount) });
}));
