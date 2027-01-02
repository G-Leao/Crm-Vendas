import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { env } from './config/env';
import { prisma } from './config/prisma';
import { errorHandler } from './middlewares/error';
import { authRouter } from './routes/auth';
import { customersRouter } from './routes/customers';
import { goalsRouter } from './routes/goals';
import { analyticsRouter } from './routes/analytics';
import { attendancesRouter, opportunitiesRouter, eventsRouter, salesRouter } from './routes/modules';

export const app = express();
app.set('trust proxy', 1); // atrás de proxy (Render/Railway): rate limit enxerga o IP real
app.disable('x-powered-by');
app.use(helmet());
app.use(cors({
  origin: env.CORS_ORIGIN,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  maxAge: 600,
}));
app.use(express.json({ limit: '256kb' }));
app.use('/api', (_req, res, next) => { res.setHeader('Cache-Control', 'no-store'); next(); });
app.use(rateLimit({
  windowMs: 15 * 60_000, limit: 300,
  handler: (_req, res) => res.status(429).json({ error: 'Muitas requisições. Aguarde alguns minutos.' }),
}));
app.use('/api/auth', authRouter);
app.use('/api/customers', customersRouter);
app.use('/api/attendances', attendancesRouter);
app.use('/api/opportunities', opportunitiesRouter);
app.use('/api/events', eventsRouter);
app.use('/api/sales', salesRouter);
app.use('/api/goals', goalsRouter);
app.use('/api/analytics', analyticsRouter);
app.get('/api/health', async (_q, r) => {
  try { await prisma.$queryRaw`SELECT 1`; r.json({ ok: true }); }
  catch { r.status(503).json({ ok: false }); }
});
app.use(errorHandler);
