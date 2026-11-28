import 'dotenv/config';
import { z } from 'zod';
export const env = z.object({
  DATABASE_URL: z.string(),
  JWT_SECRET: z.string().min(16),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  APP_URL: z.string().default('http://localhost:5173'),
  PORT: z.coerce.number().default(3333),
}).parse(process.env);
