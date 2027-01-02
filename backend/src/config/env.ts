import 'dotenv/config';
import { z } from 'zod';
import { validateEnvValues } from '../services/security';

const parsed = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(16),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  APP_URL: z.string().default('http://localhost:5173'),
  PORT: z.coerce.number().default(3333),
}).parse(process.env);

const errors = validateEnvValues(parsed);
if (errors.length) throw new Error(`Configuração inválida: ${errors.join('; ')}`);

export const env = parsed;
