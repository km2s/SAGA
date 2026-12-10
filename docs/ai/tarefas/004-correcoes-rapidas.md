# 004 — Correções rápidas: fontes, leitura do corpo das APIs, versão do pnpm e artefato de build

Status: planejado
Criado: 2026-12-10 · Atualizado: 2026-12-10

## O que é

Quatro riscos de `docs/ai/analise/02-arquitetura.md` que dá para corrigir com mudanças pequenas e sem decisão de produto:

- **R4 (Alto). As fontes do redesign podem não carregar.**
  - Os dois `@import` do Google Fonts ficam nas linhas 5 e 6 de `apps/web/src/app/globals.css`, depois dos três `@tailwind` (linhas 1 a 3).
  - Pela regra do CSS, o navegador ignora um `@import` que vem depois de outras regras. O Tailwind troca cada `@tailwind` por regras de verdade, então os imports ficam no meio do arquivo.
  - Foi visto no `next dev`. **[inferência]** Acontece também em produção.
  - O `middleware.ts:23-25` já libera `fonts.googleapis.com` na CSP justamente para esses imports.
- **R6 (Médio). JSON inválido no corpo vira erro 500.**
  - 18 chamadas a `await req.json()`, em 15 arquivos, não têm `.catch`. Se o corpo não for um JSON válido, a rota quebra com 500 em vez de responder 400.
  - O padrão que o resto do código segue é `await req.json().catch(() => ({}))`, presente em mais de 30 rotas, por exemplo `api/campaigns/[id]/route.ts:18`.
  - No `POST /api/campaigns`, `name` e `theme` entram no banco sem conferência de tipo nem de tamanho (`api/campaigns/route.ts:30-33` e `:67-71`).
  - O `PATCH` da mesma campanha já usa a regra `trim().slice(0, 100)` com mínimo de 2 caracteres (`api/campaigns/[id]/route.ts:27-31`).
- **R14 (Baixo). A versão do pnpm não está fixada.**
  - O `package.json` da raiz não tem o campo `packageManager`.
  - A Vercel escolheu o pnpm 10.28.0 "pela data de criação do projeto", segundo o log de build de 2026-12-10.
  - O CI fixa o pnpm 9 (`.github/workflows/security.yml:16-18`), e o `README.md:111` fala em "pnpm 8+".
  - O lockfile é `lockfileVersion: '9.0'`, que o pnpm 9 e o pnpm 10 leem igual.
- **R16 (Baixo). Um artefato de build está versionado.** O `apps/web/tsconfig.tsbuildinfo` está no git, e o `.gitignore` não cobre `*.tsbuildinfo`.

## O que vou fazer

1. **R4:** mover os dois `@import` para o topo do `globals.css`, antes dos `@tailwind`. As URLs não mudam e o resto do arquivo também não.
2. **R6:**
   - Trocar as 18 chamadas `await req.json()` sem `.catch` por `await req.json().catch(() => ({}))`, sem mudar os tipos que já estão em cada chamada.
   - Rotas que mudam:
     - `api/campaigns/route.ts:30`
     - `api/campaigns/[id]/npcs/route.ts:26`
     - `api/campaigns/[id]/npcs/[npcId]/route.ts:50`
     - `api/campaigns/[id]/npcs/[npcId]/attributes/route.ts:23` e `:64`
     - `api/campaigns/[id]/sessions/[sessionId]/summary/route.ts:23`
     - `api/characters/route.ts:21`
     - `api/characters/[id]/route.ts:78`
     - `api/characters/[id]/attributes/route.ts:10` e `:129`
     - `api/characters/[id]/spell-slots/route.ts:25`
     - `api/characters/[id]/text-fields/route.ts:25`
     - `api/characters/[id]/weapons/route.ts:25`
     - `api/characters/[id]/weapons/[weaponId]/route.ts:39`
     - `api/systems/route.ts:573`
     - `api/systems/[id]/route.ts:31`
     - `api/systems/[id]/attributes/route.ts:23` e `:60`
   - Em cada rota, conferir que a validação que já vem depois responde 400 quando o corpo chega vazio (`{}`). Onde ela não fizer isso, acrescentar só o teste de campo obrigatório que falta, com a mesma mensagem que a rota já usa.
   - No `POST /api/campaigns`:
     - `name` passa a usar a mesma regra do PATCH: texto, `trim().slice(0, 100)`, mínimo de 2 caracteres, senão 400.
     - `theme` só é aceito se for texto, cortado em 100 caracteres. Se vier vazio ou de outro tipo, grava `null`.
3. **R14:**
   - Acrescentar `"packageManager": "pnpm@10.28.0"` ao `package.json` da raiz. É a mesma versão que a Vercel já usa, então o deploy não muda.
   - No `security.yml`, tirar o `version: 9`, para o `pnpm/action-setup` ler a versão do `packageManager`. Assim as duas fontes não conflitam.
   - Trocar "pnpm 8+" por "pnpm 10" no `README.md:111`.
4. **R16:** tirar `apps/web/tsconfig.tsbuildinfo` do git com `git rm --cached` (o arquivo continua no disco) e acrescentar `*.tsbuildinfo` ao `.gitignore`.

Fora do escopo:
- **R1, Termos e Privacidade.** Depende de conteúdo seu (quem é a responsável pelos dados, contato, base legal pela LGPD). Eu não invento texto jurídico.
- **R3, testes e lint.** Exige instalar pacotes e escolher ferramentas. Vira um plano separado.
- **R5, rate limit compartilhado.** Exige escolher um serviço externo, como Upstash ou Vercel KV.
- **R7, R8 e R10:** são mudanças maiores ou de design.
- **R9, seed a cada leitura.** Fica para um plano próprio.
- R11, R12, R13 e R17 a R20.
- Trocar os `@import` por `next/font`. Seria melhor, porque as fontes ficariam no próprio site e a CSP poderia ser fechada, mas muda o `layout.tsx`, a CSP e o jeito de declarar cada uma das 11 famílias. Fica como sugestão para depois.

## Como vou fazer

- **Branch:**
  - Branch de código nova, `claude/correcoes-rapidas-<timestamp>`, criada a partir de `origin/main` (`412fb4e`).
  - Trabalho num worktree separado, como na tarefa 003, e a branch leva só código, sem `docs/ai` (regra da Karine registrada na tarefa 000).
  - Um commit por risco (R4, R6, R14, R16), para dar para revisar e reverter cada um sozinho.
- **Padrões seguidos** (ref. `02-arquitetura.md`, seção 7):
  - `req.json().catch(() => ({}))` com tipo por `as { … }`;
  - validação manual com `typeof` e `slice`, como no PATCH de campanha. Não vou trazer zod para essas rotas, porque elas não usam;
  - mensagens de erro em português;
  - commits no padrão Conventional Commits.
- **Verificação local. Preciso da sua autorização, porque a regra 1.3 proíbe build sem ela:**
  - rodar `pnpm --filter web exec tsc --noEmit` e `pnpm --filter bot exec tsc --noEmit`;
  - rodar `pnpm --filter web build` com os mesmos valores fictícios que o `security.yml:39-46` usa;
  - as dependências já estão instaladas aqui (`node_modules` existe), então não preciso rodar `pnpm install`;
  - conferir no CSS gerado em `.next/static/css` que os dois `@import` aparecem antes de qualquer outra regra;
  - fazer duas chamadas com JSON inválido contra o `next start` local: um `POST /api/campaigns` sem login deve responder 401, como antes, e eu confiro pelo código que, com login, o mesmo corpo responde 400. Não há como testar logado sem um usuário do Discord.
- Sem PR, a não ser que você peça. Depois do merge, você confere as fontes no site.

## Por que

- **Prioridade:** o R4 é o único risco Alto que dá para corrigir sem decidir nada; o R1 depende de você e o R3 de um plano próprio. Os outros três são baratos e tiram ruído.
- **Por que mover os `@import` e não passar para `next/font`:** é a correção mínima que segue a regra do CSS sem mexer em CSP nem em layout. O `next/font` fica registrado como melhoria.
- **Por que `.catch(() => ({}))` e não zod em tudo:** é o que mais de 30 rotas já fazem. Trocar a validação inteira de 15 arquivos de rota seria refatoração, não correção.
- **Por que o pnpm 10.28.0:** é a versão que roda hoje em produção. Fixar outra mudaria o build da Vercel.
- **Riscos:**
  - R4: se a folha do Google demorar, as fontes podem passar a "piscar" na troca, o que não acontecia porque hoje elas nem carregam. O `display=swap` já está nas URLs.
  - R6: uma rota que antes quebrava com corpo vazio pode passar a seguir com `{}`. Por isso cada rota tem a conferência do item 2.
  - R14: o CI está parado pela cobrança do GitHub, então a mudança no `security.yml` só vai ser testada quando ele voltar.

## Subtarefas
- [ ] 1. Criar a branch `claude/correcoes-rapidas-<timestamp>` a partir de `origin/main`, num worktree separado
- [ ] 2. R4: mover os `@import` no `globals.css` (commit próprio)
- [ ] 3. R6: `.catch` nas 18 chamadas, conferência do corpo vazio e validação de `name` e `theme` no `POST /api/campaigns` (commit próprio)
- [ ] 4. R14: `packageManager`, `security.yml` e `README.md` (commit próprio)
- [ ] 5. R16: `git rm --cached` do tsbuildinfo e `.gitignore` (commit próprio)
- [ ] 6. Verificação local: `tsc` do web e do bot, `next build`, CSS gerado e chamada com JSON inválido (se autorizada)
- [ ] 7. Push da branch, sem PR a não ser que você peça
- [ ] 8. Atualizar o `02-arquitetura.md`, com R4, R6, R14 e R16 marcados como resolvidos, na branch de trabalho
- [ ] 9. Depois do deploy: você confere as fontes no site (Cinzel e Cormorant nos títulos e IM Fell nos detalhes)

## Critério de pronto
- O `git diff --stat origin/main` da branch nova mostra só o `globals.css`, os 15 arquivos de rota, o `package.json`, o `security.yml`, o `README.md`, o `.gitignore` e a remoção do tsbuildinfo.
- O `tsc --noEmit` do web e do bot passa sem erro.
- O `next build` passa, e o CSS gerado começa pelos dois `@import`.
- O `git grep -n "await req.json()$\|await req.json() as" -- apps/web/src/app/api` não acha nenhuma chamada sem `.catch`.
- Em produção, depois do merge: as fontes do redesign aparecem e o log do build mostra `pnpm v10.28.0`, sem a frase "based on project creation date".

## Progresso
- 2026-12-10 — tarefa criada a partir do pedido "pode continuar com as correções previstas"

## Decisões e descobertas
- Limite de 100 caracteres para o `theme`: o schema não tem limite (`theme String?`, `schema.prisma:48`). Escolhi o mesmo valor do `name` por coerência.
