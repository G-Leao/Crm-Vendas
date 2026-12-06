import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMonthView, distributionBp, monthPeriods, realizedByPeriod, splitCents, statusOf, toLocalYmd } from './goals';

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

test('calendário: sem lacunas, semanas de segunda a domingo, 4 a 6 períodos (2020–2035)', () => {
  const seen = new Set<number>();
  for (let y = 2020; y <= 2035; y++) for (let m = 1; m <= 12; m++) {
    const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const ps = monthPeriods(y, m);
    seen.add(ps.length);
    assert.ok(ps.length >= 4 && ps.length <= 6, `${y}-${m}`);
    assert.equal(ps[0].startDay, 1); assert.equal(ps[ps.length - 1].endDay, last);
    ps.forEach((p, i) => {
      assert.ok(p.days >= 1 && p.days <= 7);
      if (i > 0) { assert.equal(p.startDay, ps[i - 1].endDay + 1); assert.equal(new Date(Date.UTC(y, m - 1, p.startDay)).getUTCDay(), 1, 'começa na segunda'); }
      if (i < ps.length - 1) assert.equal(new Date(Date.UTC(y, m - 1, p.endDay)).getUTCDay(), 0, 'termina no domingo');
    });
    assert.equal(sum(ps.map((p) => p.days)), last);
  }
  assert.deepEqual([...seen].sort(), [4, 5, 6]);
});

test('fevereiro 28 dias (2027, começa na segunda) = 4 períodos; 29 dias (2028) = 5; mês de 30 e 31 dias', () => {
  assert.equal(monthPeriods(2027, 2).length, 4);
  assert.equal(monthPeriods(2028, 2).length, 5);
  assert.equal(monthPeriods(2028, 2).at(-1)!.endDay, 29);
  assert.equal(monthPeriods(2026, 11).at(-1)!.endDay, 30);
  assert.equal(monthPeriods(2026, 12).at(-1)!.endDay, 31);
  assert.equal(monthPeriods(2026, 12)[0].days, 6); // dez/2026 começa numa terça: terça a domingo
});

test('percentuais somam exatamente 100% em todos os meses; início moderado e fim reduzido', () => {
  for (let y = 2020; y <= 2035; y++) for (let m = 1; m <= 12; m++) {
    const ps = monthPeriods(y, m), bp = distributionBp(ps);
    assert.equal(sum(bp), 10000, `${y}-${m}`);
    assert.ok(bp.every((b) => b > 0));
    assert.ok(bp[0] < Math.max(...bp) && bp[bp.length - 1] < Math.max(...bp));
  }
  assert.deepEqual(distributionBp(monthPeriods(2026, 12)), [1500, 2000, 3000, 2500, 1000]); // 5 períodos = tabela-base
});

test('exemplo do enunciado: R$ 150.000 em 5 períodos', () => {
  assert.deepEqual(splitCents(15000000, [1500, 2000, 3000, 2500, 1000]).map((c) => c / 100), [22500, 30000, 45000, 37500, 15000]);
});

test('soma dos valores semanais == meta mensal (centavos quebrados, vários tamanhos)', () => {
  for (const total of [1, 99, 10000001, 12345678, 99999999, 33333333]) for (const [y, m] of [[2027, 2], [2028, 2], [2026, 12], [2026, 8], [2027, 5]]) {
    assert.equal(sum(splitCents(total, distributionBp(monthPeriods(y, m)))), total);
  }
});

test('vendas entram no período pela data (fuso -03:00)', () => {
  const ps = monthPeriods(2026, 12);
  const r = realizedByPeriod(ps, [
    { soldAt: new Date('2026-12-01T15:00:00Z'), total: 100 }, { soldAt: new Date('2026-12-06T23:59:00Z'), total: 10 },
    { soldAt: new Date('2026-12-07T02:00:00Z'), total: 5 }, // 06/12 23:00 local -> ainda 1º período
    { soldAt: new Date('2026-12-07T03:00:00Z'), total: 7 }, // 07/12 00:00 local -> 2º período
  ]);
  assert.deepEqual(r.slice(0, 2), [115, 7]);
  assert.equal(toLocalYmd(new Date('2026-12-01T02:00:00Z')), '2026-11-30');
});

test('status acima / dentro / abaixo / futuro', () => {
  assert.equal(statusOf(101, 100, 'ATUAL'), 'ACIMA'); assert.equal(statusOf(100, 100, 'PASSADO'), 'DENTRO');
  assert.equal(statusOf(99, 100, 'PASSADO'), 'ABAIXO'); assert.equal(statusOf(0, 100, 'FUTURO'), 'FUTURO');
});

test('as duas metas são independentes e usam as mesmas vendas', () => {
  const v = buildMonthView(2026, 12, { PROFISSIONAL: 10000000, PESSOAL: 15000000 }, [{ soldAt: new Date('2026-12-02T15:00:00Z'), total: 2250000 }], '2026-12-10');
  assert.equal(v.realizedCents, 2250000);
  assert.equal(v.goals.PESSOAL!.weeks[0].expectedCents, 2250000); assert.equal(v.goals.PESSOAL!.weeks[0].status, 'DENTRO');
  assert.equal(v.goals.PROFISSIONAL!.weeks[0].expectedCents, 1500000); assert.equal(v.goals.PROFISSIONAL!.weeks[0].status, 'ACIMA');
  assert.equal(v.goals.PESSOAL!.weeks[4].status, 'FUTURO');
  assert.equal(buildMonthView(2026, 12, { PESSOAL: 100 }, [], '2026-12-10').goals.PROFISSIONAL, null);
});
