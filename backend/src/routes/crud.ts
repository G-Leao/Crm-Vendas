import { Router } from 'express';
import { ZodTypeAny } from 'zod';
import { prisma } from '../config/prisma';
import { auth } from '../middlewares/auth';
import { HttpError, wrap } from '../middlewares/error';
import { isSafeFilterValue, parsePagination } from '../services/security';

export async function assertCustomer(userId: string, customerId?: string | null) {
  if (!customerId) return;
  if (!(await prisma.customer.count({ where: { id: customerId, userId } }))) throw new HttpError(404, 'Cliente não encontrado');
}

interface Opts {
  model: string; schema: ZodTypeAny; include?: object; orderBy?: object;
  filters?: string[];
  afterUpdate?: (userId: string, id: string) => Promise<void>;
  afterCreate?: (userId: string, created: any, raw: any) => Promise<void>;
}

// CRUD genérico: toda operação é escopada por userId (isolamento entre usuários).
// Listagens têm teto de 1000 registros por página (?limit=&offset=).
export function crud(o: Opts) {
  const m = () => (prisma as any)[o.model];
  const r = Router();
  r.use(auth);
  r.get('/', wrap(async (req, res) => {
    const where: any = { userId: req.userId };
    for (const f of o.filters ?? []) {
      const value = req.query[f];
      if (value === undefined) continue;
      if (typeof value !== 'string' || !isSafeFilterValue(value)) throw new HttpError(400, 'Filtro inválido');
      where[f] = value;
    }
    const { limit, offset } = parsePagination(req.query as Record<string, unknown>);
    res.json(await m().findMany({ where, include: o.include, orderBy: o.orderBy, take: limit, skip: offset }));
  }));
  r.post('/', wrap(async (req, res) => {
    const raw = o.schema.parse(req.body) as any;
    await assertCustomer(req.userId, raw.customerId);
    const { followUpAt, ...data } = raw;
    const created = await m().create({ data: { ...data, userId: req.userId } });
    await o.afterCreate?.(req.userId, created, raw);
    res.status(201).json(created);
  }));
  r.get('/:id', wrap(async (req, res) => {
    const row = await m().findFirst({ where: { id: req.params.id, userId: req.userId }, include: o.include });
    if (!row) throw new HttpError(404, 'Não encontrado');
    res.json(row);
  }));
  r.put('/:id', wrap(async (req, res) => {
    const { followUpAt, ...data } = (o.schema as any).partial().parse(req.body);
    await assertCustomer(req.userId, data.customerId);
    const n = await m().updateMany({ where: { id: req.params.id, userId: req.userId }, data });
    if (!n.count) throw new HttpError(404, 'Não encontrado');
    await o.afterUpdate?.(req.userId, req.params.id);
    res.json(await m().findFirst({ where: { id: req.params.id, userId: req.userId } }));
  }));
  r.delete('/:id', wrap(async (req, res) => {
    const n = await m().deleteMany({ where: { id: req.params.id, userId: req.userId } });
    if (!n.count) throw new HttpError(404, 'Não encontrado');
    res.status(204).end();
  }));
  return r;
}
