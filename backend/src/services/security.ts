// Regras puras de segurança, sem dependências, para poderem ser testadas isoladamente.
export const TERMS_VERSION = '2027-01-01';
export const MAX_LIST_LIMIT = 1000;

export function parsePagination(query: Record<string, unknown>): { limit: number; offset: number } {
  const rawLimit = Number(query.limit);
  const rawOffset = Number(query.offset);
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(Math.floor(rawLimit), MAX_LIST_LIMIT) : MAX_LIST_LIMIT;
  const offset = Number.isFinite(rawOffset) && rawOffset > 0 ? Math.floor(rawOffset) : 0;
  return { limit, offset };
}

export function isSafeFilterValue(value: string): boolean {
  return value.length > 0 && value.length <= 64 && /^[A-Za-z0-9_-]+$/.test(value);
}

// Total da venda calculado em centavos no servidor; rejeita valores fora do Decimal(12,2).
export function saleTotal(items: { quantity: number; unitPrice: number }[]): number {
  const cents = items.reduce((sum, item) => sum + Math.round(item.quantity * item.unitPrice * 100), 0);
  if (!Number.isFinite(cents) || cents < 0 || cents > 999999999999) throw new RangeError('Total da venda fora do limite permitido');
  return cents / 100;
}

export interface EnvValues {
  NODE_ENV: string;
  DATABASE_URL: string;
  JWT_SECRET: string;
  CORS_ORIGIN: string;
  APP_URL: string;
  PORT: number;
}

const PLACEHOLDERS = ['troque-por', 'change-me', 'changeme', 'example', 'segredo-longo'];

export function validateEnvValues(env: EnvValues): string[] {
  const errors: string[] = [];
  if (!/^postgres(ql)?:\/\//.test(env.DATABASE_URL)) errors.push('DATABASE_URL deve ser uma URL PostgreSQL');
  if (!Number.isInteger(env.PORT) || env.PORT < 1 || env.PORT > 65535) errors.push('PORT fora do intervalo válido');
  for (const [name, value] of [['CORS_ORIGIN', env.CORS_ORIGIN], ['APP_URL', env.APP_URL]] as const) {
    let url: URL | null = null;
    try { url = new URL(value); } catch { errors.push(`${name} deve ser uma URL válida`); }
    if (value === '*') errors.push(`${name} não pode ser curinga`);
    if (env.NODE_ENV === 'production' && url) {
      if (url.protocol !== 'https:') errors.push(`${name} deve usar HTTPS em produção`);
      if (['localhost', '127.0.0.1'].includes(url.hostname)) errors.push(`${name} não pode apontar para localhost em produção`);
    }
  }
  if (env.NODE_ENV === 'production') {
    if (env.JWT_SECRET.length < 32) errors.push('JWT_SECRET deve ter ao menos 32 caracteres em produção');
    if (PLACEHOLDERS.some((p) => env.JWT_SECRET.toLowerCase().includes(p))) errors.push('JWT_SECRET de exemplo não pode ser usado em produção');
  }
  return errors;
}
