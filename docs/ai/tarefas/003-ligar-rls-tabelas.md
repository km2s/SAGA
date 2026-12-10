# 003 — Ligar o RLS nas 11 tabelas que estão sem

Status: concluído
Criado: 2026-12-10 · Atualizado: 2026-12-10

## O que é
**Achado R2 de `docs/ai/analise/02-arquitetura.md`, agora confirmado no banco de produção.** A Karine rodou em 2026-12-10, no SQL Editor do Supabase, a consulta `pg_class.relrowsecurity` do schema `public`. Resultado: **11 tabelas com RLS desligado**.

| Tabela | O que guarda | Peso se vazar |
|---|---|---|
| `Mensagem` | Mensagens do canal da campanha, **conversas diretas** e sussurros selados (`schema.prisma:562-580`) | Alto: conteúdo privado entre usuários |
| `Dispositivo` | Nome do navegador e sistema, local aproximado e horários de login de cada usuário (`schema.prisma:595-607`) | Alto: dado pessoal; quem pode gravar também pode "reabrir" uma sessão encerrada (`lib/auth.ts:40-41`) |
| `CampaignApplication` | Inscrições, com o texto escrito pelo jogador (`schema.prisma:122-136`) | Médio |
| `Leitura`, `Digitando` | Até quando cada um leu cada conversa; quem está escrevendo (`schema.prisma:583-592`, `:610-618`) | Médio: metadados de conversa |
| `Mapa` | Mapas, tokens e **névoa de guerra** (`schema.prisma:541-559`) | Médio: o jogador poderia ver o que o mestre escondeu |
| `SessaoAgendada`, `Fio` | Agenda e anotações do mestre (`schema.prisma:91-120`) | Baixo a médio |
| `NPCWeapon`, `NPCSpellSlot` | Ficha dos NPCs (`schema.prisma:384-411`) | Baixo |
| `_prisma_migrations` | Histórico das migrações | Médio: alguém que pudesse gravar aqui atrapalharia os próximos deploys |

**Por que é um risco.**
- No Supabase, as tabelas do schema `public` ficam expostas pela API REST (Data API) aos papéis `anon` e `authenticated`.
- Sem RLS, quem tiver a chave anônima do projeto lê e grava nessas tabelas sem passar pelo app. A migração de junho já diz isso: "Direct REST API access via anon key is blocked" com RLS ligado (`packages/database/prisma/migrations/20260612000001_enable_rls_unrestricted_tables/migration.sql:1-3`).
- **[inferência]** O risco real depende de duas coisas que não verifiquei: se a Data API está ligada (Project Settings → Data API) e se a chave anônima já circulou em algum lugar. O app não a usa: a busca por `supabase`, `/rest/v1` e `anon` no código só acha o Storage com a chave de serviço (`apps/web/src/lib/storage.ts:3-9`). Mesmo assim, a chave é a única barreira hoje.

**Por que aconteceu.**
- As migrações novas (de novembro) criaram tabelas sem a linha `ENABLE ROW LEVEL SECURITY`.
- Já `CampaignApplication`, `NPCWeapon` e `NPCSpellSlot` são antigas. **[inferência]** As outras tabelas antigas devem ter recebido RLS pelo painel do Supabase, e essas três ficaram de fora: nenhuma migração liga RLS em `User`, `Campaign` etc., e mesmo assim elas estão com RLS ligado.

## O que vou fazer
1. Criar **uma migração Prisma** que liga o RLS nas 11 tabelas, **sem criar políticas**. Sem política, ninguém acessa pela API REST; o app continua acessando pelo Prisma.
2. Levar só essa migração para a `main` numa branch própria, criada a partir da `main`, seguindo a regra de não levar `docs/ai` nem `.claude/skills` (ver tarefa 000).
3. Registrar no `02-arquitetura.md` o padrão "toda tabela nova liga RLS na própria migração".

**Fora do escopo:**
- Criar políticas de RLS. O app não precisa delas.
- Trocar a chave anônima.
- Desligar a Data API.
- Revisar `GRANT`s dos papéis `anon` e `authenticated`.
- Adicionar uma checagem automática no CI.

Essas medidas aparecem como próximos passos opcionais em "Por que".

## Como vou fazer
1. **Nova branch a partir da `main`:** `claude/rls-tabelas-<timestamp>`. Só com a sua aprovação deste plano, porque é uma branch diferente da branch de trabalho.
2. **Novo arquivo** `packages/database/prisma/migrations/20261210120000_enable_rls_remaining_tables/migration.sql`, no mesmo formato da migração de junho (`20260612000001_enable_rls_unrestricted_tables/migration.sql`):
   ```sql
   -- Liga o RLS nas tabelas que ficaram sem (conferido no banco em 2026-12-10).
   -- O app acessa pelo Prisma, com o papel dono das tabelas, que não é afetado;
   -- a API REST do Supabase com a chave anônima passa a ser bloqueada.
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
   ```
   - O comando pode rodar de novo sem erro: ligar o RLS numa tabela que já tem RLS não falha.
   - O `schema.prisma` não muda, porque RLS não faz parte do schema do Prisma.
3. **Commit e push** dessa branch. O deploy só acontece quando ela for juntada à `main`: o build de produção roda `prisma migrate deploy` (`packages/database/scripts/migrar-producao.js`). Abro um PR só se você pedir.
4. **Na branch de trabalho:** atualizo `02-arquitetura.md` (R2 confirmado e regra nova na seção 7) e esta tarefa.

**Padrões seguidos:** migrações versionadas em `packages/database/prisma/migrations/` com nome `AAAAMMDDhhmmss_descricao` (ver `02-arquitetura.md`, seção 7), e comentário explicando o porquê.

## Por que
- **Evidência de que o app não quebra.**
  - Hoje 21 tabelas usadas o tempo todo pelo app (`User`, `Campaign`, `Session`, `RollLog`…) estão com RLS ligado em produção (resultado da consulta), e o app funciona.
  - Isso mostra que o papel do Prisma não é barrado pelo RLS. A migração de junho, com o mesmo comando, também rodou em produção sem efeito colateral.
- **Alternativas consideradas.**
  - *Rodar o SQL direto no SQL Editor agora.* Resolve na hora, mas fica fora do histórico de migrações e pode ser esquecido num banco novo. **Dá para fazer as duas coisas:** você roda o mesmo SQL agora no SQL Editor (efeito imediato), e a migração entra depois, sem erro, porque o comando é idempotente. Recomendo.
  - *Criar políticas por usuário.* Só faria sentido se o navegador acessasse o Supabase direto, o que não acontece.
  - *Desligar a Data API.* Resolve tudo de uma vez, mas é decisão de configuração sua e pode afetar algo fora do repositório que eu não vejo.
- **Riscos.**
  - **[inferência]** Se o `DATABASE_URL` do bot ou do site usar um papel que **não** seja o dono das tabelas e não tenha `BYPASSRLS`, as 11 tabelas ficariam inacessíveis para ele. A evidência de junho torna isso improvável. Mesmo assim, o teste depois do deploy (abaixo) cobre o caso.
  - Se o deploy falhar, `migrar-producao.js` para o build e a versão anterior continua no ar.
- **Próximos passos opcionais, fora desta tarefa:**
  - checagem no CI que falhe se uma migração criar tabela sem RLS;
  - revisar o Security Advisor do Supabase (Advisors → Security).

## Subtarefas
- [x] 1. Criar a branch `claude/rls-tabelas-<timestamp>` a partir da `main`
- [x] 2. Criar a migração `20261210120000_enable_rls_remaining_tables/migration.sql`
- [x] 3. Commit e push da branch (sem PR, a não ser que você peça)
- [x] 4. Atualizar `02-arquitetura.md` (R2 confirmado; regra "tabela nova liga RLS") na branch de trabalho
- [x] 5. Depois do deploy em produção: conferir o resultado com você

## Critério de pronto
1. **Antes do merge:** a branch nova tem só o arquivo da migração.
   ```bash
   git diff --stat origin/main
   ```
   deve mostrar exatamente 1 arquivo.
2. **Depois do deploy em produção:**
   - O log do build mostra `[migrar] prisma migrate deploy` aplicando `20261210120000_enable_rls_remaining_tables`.
   - A mesma consulta no SQL Editor mostra `relrowsecurity = true` para as 11 tabelas.
   - No site, funcionam normalmente:
     - mandar uma mensagem direta (`Mensagem`, `Leitura`, `Digitando`);
     - abrir a Mesa com um mapa (`Mapa`);
     - agendar uma sessão (`SessaoAgendada`);
     - ver a lista de dispositivos em Perfil › Segurança (`Dispositivo`);
     - mandar uma inscrição (`CampaignApplication`).
   - No Discord, um comando do bot que leia NPC funciona (`/npc`).

## Progresso
- 2026-12-10 20:10 — tarefa criada a partir do resultado da consulta de RLS enviado pela Karine (11 tabelas sem RLS). Aguardando aprovação.
- 2026-12-10 20:20 — plano aprovado pela Karine ("Aprovar plano 003").
- 2026-12-10 20:21 — subtarefa 1: branch `claude/rls-tabelas-1796927288` criada a partir de `origin/main` (`5b89569`), num worktree separado para não mexer na branch de trabalho.
- 2026-12-10 20:24 — subtarefa 2: criado `packages/database/prisma/migrations/20261210120000_enable_rls_remaining_tables/migration.sql` (11 `ALTER TABLE … ENABLE ROW LEVEL SECURITY`, sem políticas).
- 2026-12-10 20:25 — subtarefa 3: commit `d1877e7` enviado para `origin/claude/rls-tabelas-1796927288`; `git diff --stat origin/main` mostra 1 arquivo. Sem PR. **[inferência]** O push dispara um Preview na Vercel, que deve falhar pelo `NEXTAUTH_SECRET` do Preview (R15), sem relação com a migração.
- 2026-12-10 20:26 — subtarefa 4: `docs/ai/analise/02-arquitetura.md` atualizado (R2 confirmado no banco; regra de RLS na seção 7).
- 2026-12-10 20:32 — a pedido da Karine ("Abrir PR do RLS"), aberto o PR https://github.com/km2s/SAGA/pull/3 (`claude/rls-tabelas-1796927288` → `main`, 1 arquivo). A subtarefa 5 fica para depois do merge e do deploy.
- 2026-12-10 18:35 UTC — acompanhando o PR #3. Os 2 checks vermelhos não vêm desta mudança:
  - (a) `Security Checks` (GitHub Actions): o job nem começou. A anotação diz "The job was not started because your account is locked due to a billing issue". A mesma anotação aparece no último run da `main` (`5b89569`, 2026-11-10).
  - (b) Preview da Vercel com falha. **[inferência]** O motivo é o mesmo `NEXTAUTH_SECRET` do Preview (R15). Não li o log deste deploy.
  - Nenhum dos dois se resolve com código. Depende da Karine regularizar a cobrança do GitHub ou corrigir a configuração do Preview.
- 2026-12-10 18:32 UTC — Karine fez o merge do PR #3 (commit `412fb4e` na `main`). A assinatura do PR foi encerrada e o check-in agendado, cancelado. O deploy de produção na Vercel começou. O check da Railway (`natural-truth - bot`) diz "No deployment needed": o bot não foi afetado.
- 2026-12-10 — Karine rodou os `ALTER TABLE` no SQL Editor e mandou prints do Table Editor. No print, o tooltip da tabela `Digitando` diz "This table can be accessed via the Data API but no RLS policies exist so no data will be returned": o RLS está ligado e sem políticas, que é o estado esperado. Pedi para ela rodar a consulta de `relrowsecurity` para confirmar todas as tabelas. O deploy de produção do `412fb4e` continuava pendente na Vercel.
- 2026-12-10 — subtarefa 5, parte 1: a Karine rodou a consulta de `relrowsecurity` de novo e as 32 tabelas do `public` estão com `true`. O deploy de produção do `412fb4e` terminou na Vercel com sucesso ("Deployment has completed"). Falta a parte 2: ver no log do build a linha da migração `20261210120000_enable_rls_remaining_tables` e testar rapidamente as telas.
- 2026-12-10 — subtarefa 5, parte 2: no log do build de produção do `412fb4e` que a Karine colou, "26 migrations found", "Applying migration `20261210120000_enable_rls_remaining_tables`" e "All migrations have been successfully applied" (15:33:31). Depois disso o `next build` terminou e o deploy foi concluído. Falta só o teste rápido das telas.
- 2026-12-10 — subtarefa 5 concluída: a Karine testou o site em produção ("Tudo funcionando"). Tarefa concluída. Resultado: RLS ligado nas 32 tabelas, migração registrada no histórico do Prisma, nada quebrou no app nem no bot.

## Decisões e descobertas
- Nenhuma consulta foi feita por mim no banco: o resultado veio da Karine, colado no chat.
- O app não usa a Data API do Supabase; só o Storage, com a chave de serviço (`apps/web/src/lib/storage.ts:3-9`).
