// Lógica pura de metas (sem banco): calendário em semanas segunda–domingo, distribuição e desempenho.
// Valores monetários em centavos (inteiros) para a soma fechar exatamente.
export const TZ_OFFSET_HOURS = -3; // America/Sao_Paulo (sem horário de verão desde 2019)
const BASE = [15, 20, 30, 25, 10]; // distribuição-base para 5 períodos

export interface Period { index: number; startDay: number; endDay: number; days: number; start: string; end: string }
export type GoalStatus = 'ACIMA' | 'DENTRO' | 'ABAIXO' | 'FUTURO';

const pad = (n: number) => String(n).padStart(2, '0');
export const ymd = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;
export const toLocalYmd = (d: Date) => new Date(d.getTime() + TZ_OFFSET_HOURS * 3600e3).toISOString().slice(0, 10);
export const monthRangeUtc = (y: number, m: number) => ({
  from: new Date(Date.UTC(y, m - 1, 1, -TZ_OFFSET_HOURS)),
  to: new Date(Date.UTC(y, m, 1, -TZ_OFFSET_HOURS)), // exclusivo
});

// Períodos do mês: cada semana vai de segunda a domingo, cortada pelo início e pelo fim do mês.
export function monthPeriods(year: number, month: number): Period[] {
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const out: Period[] = [];
  for (let start = 1; start <= last; ) {
    const dow = (new Date(Date.UTC(year, month - 1, start)).getUTCDay() + 6) % 7; // 0 = segunda
    const end = Math.min(last, start + (6 - dow));
    out.push({ index: out.length, startDay: start, endDay: end, days: end - start + 1, start: ymd(year, month, start), end: ymd(year, month, end) });
    start = end + 1;
  }
  return out;
}

// Curva-base interpolada: pontos em (i+0.5)/5, então 5 períodos reproduzem a tabela exata.
function curve(x: number): number {
  const pos = x * BASE.length - 0.5;
  if (pos <= 0) return BASE[0];
  if (pos >= BASE.length - 1) return BASE[BASE.length - 1];
  const i = Math.floor(pos);
  return BASE[i] + (BASE[i + 1] - BASE[i]) * (pos - i);
}

// Percentuais em centésimos de ponto percentual (10000 = 100%). A soma é sempre exatamente 10000.
export function distributionBp(periods: Period[]): number[] {
  const n = periods.length;
  if (n === BASE.length) return BASE.map((p) => p * 100);
  // Outros tamanhos: reamostra a curva-base e reduz o peso de períodos com menos de 7 dias.
  const w = periods.map((p, i) => curve((i + 0.5) / n) * (Math.min(p.days, 7) / 7));
  const sum = w.reduce((a, b) => a + b, 0);
  const bp = w.map((v) => Math.round((v / sum) * 10000));
  bp[n - 1] = 10000 - bp.slice(0, -1).reduce((a, b) => a + b, 0);
  return bp;
}

// Divide a meta em centavos; a diferença de arredondamento fica no último período.
export function splitCents(total: number, bp: number[]): number[] {
  const out = bp.map((b) => Math.round((total * b) / 10000));
  out[out.length - 1] = total - out.slice(0, -1).reduce((a, b) => a + b, 0);
  return out;
}

export function statusOf(realized: number, expected: number, state: string): GoalStatus {
  if (state === 'FUTURO') return 'FUTURO';
  return realized > expected ? 'ACIMA' : realized === expected ? 'DENTRO' : 'ABAIXO';
}

export interface SaleLite { soldAt: Date; total: number } // total em centavos
export function realizedByPeriod(periods: Period[], sales: SaleLite[]): number[] {
  const acc = periods.map(() => 0);
  for (const s of sales) {
    const day = Number(toLocalYmd(s.soldAt).slice(8, 10));
    const p = periods.find((x) => day >= x.startDay && day <= x.endDay);
    if (p) acc[p.index] += s.total;
  }
  return acc;
}

const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 10000) / 100 : 0);

export function buildMonthView(year: number, month: number, goals: { PROFISSIONAL?: number; PESSOAL?: number }, sales: SaleLite[], todayYmd: string) {
  const periods = monthPeriods(year, month);
  const bp = distributionBp(periods);
  const realized = realizedByPeriod(periods, sales);
  const state = periods.map((p) => (todayYmd < p.start ? 'FUTURO' : todayYmd <= p.end ? 'ATUAL' : 'PASSADO'));
  const realizedCents = realized.reduce((a, b) => a + b, 0);
  const view = (amount?: number) => {
    if (amount == null) return null;
    const exp = splitCents(amount, bp);
    return {
      amountCents: amount, achievedPct: pct(realizedCents, amount), diffCents: realizedCents - amount,
      weeks: periods.map((_, i) => ({ percentBp: bp[i], expectedCents: exp[i], realizedCents: realized[i], diffCents: realized[i] - exp[i], achievedPct: pct(realized[i], exp[i]), status: statusOf(realized[i], exp[i], state[i]) })),
    };
  };
  return {
    year, month, realizedCents,
    periods: periods.map((p, i) => ({ index: p.index, start: p.start, end: p.end, days: p.days, state: state[i], realizedCents: realized[i] })),
    goals: { PROFISSIONAL: view(goals.PROFISSIONAL), PESSOAL: view(goals.PESSOAL) },
  };
}
