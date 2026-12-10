-- Liga o RLS nas tabelas que ficaram sem (conferido no banco de produção em 2026-12-10).
-- O app acessa pelo Prisma, com o papel dono das tabelas, que não é afetado
-- (as outras 21 tabelas já têm RLS e funcionam normalmente).
-- A API REST do Supabase com a chave anônima passa a ser bloqueada.
-- Sem políticas: nada além do app precisa ler essas tabelas.
-- Idempotente: ligar o RLS numa tabela que já tem não dá erro.

ALTER TABLE "CampaignApplication" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Digitando"           ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Dispositivo"         ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Fio"                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Leitura"             ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Mapa"                ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Mensagem"            ENABLE ROW LEVEL SECURITY;
ALTER TABLE "NPCSpellSlot"        ENABLE ROW LEVEL SECURITY;
ALTER TABLE "NPCWeapon"           ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SessaoAgendada"      ENABLE ROW LEVEL SECURITY;
ALTER TABLE "_prisma_migrations"  ENABLE ROW LEVEL SECURITY;
