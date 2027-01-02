import test from 'node:test';
import assert from 'node:assert/strict';
import { isSafeFilterValue, parsePagination, saleTotal, validateEnvValues } from './security';

const prod = {
  NODE_ENV: 'production',
  DATABASE_URL: 'postgresql://usuario:senha@banco.exemplo:5432/crm',
  JWT_SECRET: 'a'.repeat(48),
  CORS_ORIGIN: 'https://crm.exemplo',
  APP_URL: 'https://crm.exemplo',
  PORT: 3333,
};

test('paginação tem teto e valores inválidos caem no padrão seguro', () => {
  assert.deepEqual(parsePagination({}), { limit: 1000, offset: 0 });
  assert.deepEqual(parsePagination({ limit: '999999', offset: '-5' }), { limit: 1000, offset: 0 });
  assert.deepEqual(parsePagination({ limit: '50', offset: '100' }), { limit: 50, offset: 100 });
  assert.deepEqual(parsePagination({ limit: 'abc', offset: 'x' }), { limit: 1000, offset: 0 });
});

test('filtro só aceita valor simples e curto', () => {
  assert.equal(isSafeFilterValue('CONCLUIDA'), true);
  assert.equal(isSafeFilterValue("x' OR '1'='1"), false);
  assert.equal(isSafeFilterValue('<script>alert(1)</script>'), false);
  assert.equal(isSafeFilterValue('a'.repeat(65)), false);
});

test('total da venda é calculado no servidor, em centavos, sem negativo nem estouro', () => {
  assert.equal(saleTotal([{ quantity: 2, unitPrice: 10.1 }, { quantity: 1, unitPrice: 0.2 }]), 20.4);
  assert.throws(() => saleTotal([{ quantity: 100000, unitPrice: 99999999 }]), RangeError);
});

test('ambiente de produção recusa segredo fraco, curinga e localhost', () => {
  assert.deepEqual(validateEnvValues(prod), []);
  assert.ok(validateEnvValues({ ...prod, JWT_SECRET: 'curto' }).length > 0);
  assert.ok(validateEnvValues({ ...prod, JWT_SECRET: 'troque-por-um-segredo-longo-e-aleatorio-123456' }).length > 0);
  assert.ok(validateEnvValues({ ...prod, CORS_ORIGIN: '*' }).length > 0);
  assert.ok(validateEnvValues({ ...prod, APP_URL: 'http://localhost:5173' }).length > 0);
  assert.ok(validateEnvValues({ ...prod, DATABASE_URL: 'mysql://x' }).length > 0);
  assert.deepEqual(validateEnvValues({ ...prod, NODE_ENV: 'development', JWT_SECRET: 'dev', CORS_ORIGIN: 'http://localhost:5173', APP_URL: 'http://localhost:5173' }), []);
});
