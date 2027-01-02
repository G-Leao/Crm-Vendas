// Seed OPCIONAL de demonstração. Todos os registros levam o prefixo "[DEMO]".
// A conta criada é pública de demonstração: nunca insira dados reais nela.
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

// Trava: em produção o seed só roda com autorização explícita para a demo pública.
if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DEMO_SEED !== '1') {
  throw new Error('Seed de demonstração bloqueado em produção. Defina ALLOW_DEMO_SEED=1 apenas para a demo pública.');
}

const prisma = new PrismaClient();
const daysAgo = (n: number) => new Date(Date.now() - n * 864e5);
const inDays = (n: number) => new Date(Date.now() + n * 864e5);

async function main() {
  const email = 'demo@crm.local';
  const old = await prisma.user.findUnique({ where: { email } });
  if (old) { await prisma.sale.deleteMany({ where: { userId: old.id } }); await prisma.user.delete({ where: { id: old.id } }); }
  const user = await prisma.user.create({ data: { name: '[DEMO] Usuário', email, passwordHash: await bcrypt.hash('demo12345', 12) } });
  const uid = user.id;

  const base = [['Maria Souza', '41999990001', 'Instagram'], ['João Pereira', '41999990002', 'Indicação'], ['Ana Lima', '41999990003', 'Loja'], ['Carlos Mota', '41999990004', 'WhatsApp'], ['Beatriz Rocha', '41999990005', 'Indicação']];
  const cs = [];
  for (const [n, phone, source] of base) cs.push(await prisma.customer.create({ data: { userId: uid, name: `[DEMO] ${n}`, phone, source, notes: 'Cliente de demonstração' } }));

  const statuses = ['NOVO_CONTATO', 'EM_ATENDIMENTO', 'INTERESSADO', 'AGUARDANDO_DECISAO', 'VENDA_REALIZADA', 'SEM_INTERESSE'] as const;
  for (let i = 0; i < 8; i++) {
    await prisma.attendance.create({ data: { userId: uid, customerId: cs[i % 5].id, occurredAt: daysAgo(i * 12 + 1), interestIn: ['Alianças', 'Colar', 'Relógio', 'Brincos'][i % 4],
      description: '[DEMO] Atendimento de demonstração', status: statuses[i % 6], interestLevel: (i % 5) + 1, purchaseProbability: [10, 25, 50, 75, 90][i % 5], needsFollowUp: i % 3 === 0 } });
  }

  const oppStatus = ['NOVA', 'EM_NEGOCIACAO', 'AGUARDANDO_RETORNO', 'CONCLUIDA', 'PERDIDA'] as const;
  for (let i = 0; i < 5; i++) {
    await prisma.opportunity.create({ data: { userId: uid, customerId: cs[i].id, product: `[DEMO] ${['Alianças', 'Colar', 'Relógio', 'Brincos', 'Pulseira'][i]}`,
      estimatedValue: 800 + i * 450, expectedDate: inDays(7 + i * 5), priority: (['ALTA', 'MEDIA', 'BAIXA'] as const)[i % 3], status: oppStatus[i] } });
  }

  for (let m = 0; m < 6; m++) {
    for (let k = 0; k < 2; k++) {
      const price = 300 + ((m * 7 + k * 5) % 9) * 120;
      await prisma.sale.create({ data: { userId: uid, customerId: cs[(m + k) % 5].id, soldAt: daysAgo(m * 30 + k * 9 + 3), paymentMethod: ['Pix', 'Cartão de crédito'][k],
        status: m === 2 && k === 1 ? 'CANCELADA' : 'CONCLUIDA', total: price * 2, notes: '[DEMO] Venda de demonstração',
        items: { create: [{ name: ['Aliança', 'Colar', 'Relógio'][(m + k) % 3], quantity: 2, unitPrice: price }] } } });
    }
  }

  await prisma.customer.update({ where: { id: cs[0].id }, data: { nextContact: daysAgo(2) } });
  const ev = (title: string, startsAt: Date, type: any, customerId: string, done = false) => prisma.calendarEvent.create({ data: { userId: uid, customerId, type, title: `[DEMO] ${title}`, startsAt, done } });
  await ev('Retorno Maria — alianças', daysAgo(2), 'RETORNO_CLIENTE', cs[0].id);
  await ev('Retorno João', inDays(3), 'RETORNO_CLIENTE', cs[1].id);
  await ev('Reunião de proposta', inDays(10), 'REUNIAO', cs[2].id);
  await ev('Atendimento concluído', daysAgo(5), 'ATENDIMENTO_AGENDADO', cs[3].id, true);
  const now = new Date(Date.now() - 3 * 3600e3);
  const pm = now.getUTCMonth() === 0 ? { y: now.getUTCFullYear() - 1, m: 12 } : { y: now.getUTCFullYear(), m: now.getUTCMonth() };
  await prisma.goal.createMany({ data: [
    { userId: uid, year: now.getUTCFullYear(), month: now.getUTCMonth() + 1, kind: 'PROFISSIONAL', amount: 8000 },
    { userId: uid, year: now.getUTCFullYear(), month: now.getUTCMonth() + 1, kind: 'PESSOAL', amount: 10000 },
    { userId: uid, year: pm.y, month: pm.m, kind: 'PROFISSIONAL', amount: 7000 },
  ] });
  console.log('Seed de demonstração criado.');
}
main().finally(() => prisma.$disconnect());
