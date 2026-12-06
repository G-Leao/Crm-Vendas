import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { env } from './config/env';
import { errorHandler } from './middlewares/error';
import { authRouter } from './routes/auth';
import { customersRouter } from './routes/customers';
import { goalsRouter } from './routes/goals';
import { analyticsRouter } from './routes/analytics';
import { attendancesRouter, opportunitiesRouter, eventsRouter, salesRouter } from './routes/modules';

export const app = express();
app.set('trust proxy', 1); // atrás de proxy (Render/Railway): rate limit enxerga o IP real
app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGIN }));
app.use(express.json({ limit: '1mb' }));
app.use(rateLimit({ windowMs: 15 * 60_000, limit: 300 }));
app.use('/api/auth', rateLimit({ windowMs: 15 * 60_000, limit: 20 }), authRouter);
app.use('/api/customers', customersRouter);
app.use('/api/attendances', attendancesRouter);
app.use('/api/opportunities', opportunitiesRouter);
app.use('/api/events', eventsRouter);
app.use('/api/sales', salesRouter);
app.use('/api/goals', goalsRouter);
app.use('/api/analytics', analyticsRouter);
app.get('/api/health', (_q, r) => r.json({ ok: true }));
app.use(errorHandler);
