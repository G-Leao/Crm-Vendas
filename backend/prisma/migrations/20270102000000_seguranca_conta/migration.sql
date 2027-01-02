-- Versão da sessão (revogação de tokens) e registro de aceite dos termos.
-- Colunas novas com padrão ou anuláveis: nenhuma linha existente é apagada ou alterada.
ALTER TABLE "User" ADD COLUMN "tokenVersion" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "User" ADD COLUMN "termsAcceptedAt" TIMESTAMP(3);
ALTER TABLE "User" ADD COLUMN "termsVersion" TEXT;
