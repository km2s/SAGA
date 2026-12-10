# 02 — Arquitetura e padrões

Análise somente leitura em 2026-12-10 (tarefa `docs/ai/tarefas/000-analise-inicial.md`).
Fato vem com evidência `caminho:linha`; dedução está marcada como **[inferência]**.
Caminhos começando em `app/`, `components/` ou `lib/` ficam dentro de `apps/web/src/`.

## 1. Tipo de aplicação

O SAGA é um monorepo pnpm com 3 pacotes (`pnpm-workspace.yaml:1-3`, `package.json:5-13`):

| Pacote | O que é | Entry point | Onde roda |
|---|---|---|---|
| `apps/web` | Next.js 14 (App Router): telas e API REST no mesmo app | `app/layout.tsx`, `app/page.tsx`, `app/api/**/route.ts` (63 rotas), `middleware.ts` | Vercel (`apps/web/vercel.json:2-3`) |
| `apps/bot` | Bot do Discord (discord.js 14): comandos de barra, comandos com prefixo `+` e lembretes | `apps/bot/src/index.ts`; registro dos comandos em `apps/bot/src/deploy-commands.ts` | **Não declarado no repositório** (ver `01-objetivo.md`, pergunta 1) |
| `packages/database` | Schema Prisma, migrações e cliente compartilhado | `packages/database/src/index.ts:8-13` | Importado pelo web e pelo bot como `database` (`apps/web/package.json:13`, `apps/bot/package.json:12`) |

- **Banco:** PostgreSQL no Supabase (`README.md:94`; `schema.prisma:6-10`, com pooler em `DATABASE_URL` e conexão direta em `DIRECT_URL`).
- **Arquivos:** Supabase Storage, bucket público `saga-uploads`, acessado pela API REST só no servidor (`lib/storage.ts:3-9`).
- **Serviços externos:**
  - Discord: OAuth (`lib/auth.ts:59-64`), API de bot para DM (`lib/discord-notify.ts:1-12`) e gateway do bot (`apps/bot/src/index.ts:17-23`).
  - Anthropic, para importar fichas (`app/api/characters/import/route.ts:131-146`).
  - Google Fonts (`app/globals.css:5-6`).
  - YouTube (`middleware.ts:33-34`).

## 2. Estrutura de pastas e responsabilidade

```
apps/web/src/
  middleware.ts        CSP com nonce, domínio canônico, bloqueio de /dashboard e /campaign sem sessão
  app/
    layout.tsx         <html>, tema antes da pintura, SessionProvider
    page.tsx           landing (sem sessão) ou redirect para /dashboard
    (auth)/login       login
    (app)/…            área logada: o layout exige sessão e monta o header
    ficha/[id]         ficha pública
    termos, privacidade, verificar (2FA)
    api/**/route.ts    API REST (Route Handlers)
  components/
    screens/<tela>/    telas do redesign: <Tela>.tsx + Template.tsx + vals.ts + <tela>.css (33 pastas)
    ui/saga/           primitivos do redesign (Button, Card, Segmented, Switch, ImageSlot, DynIcon…)
    header/            SagaHeader e AppHeader
    character/, gm/, mesa/, campaign/, ui/*.tsx   telas e componentes antigos (Tailwind), ainda usados em parte
  lib/                 regras e utilitários de servidor e cliente (auth, 2FA, rate limit, storage, rolagens, mapas…)
  styles/saga.css      tokens do redesign
apps/bot/src/
  commands/<cmd>/index.ts   um comando por pasta (data + execute + prefix)
  lib/                      dados (dice), embeds, permissões, lembretes
packages/database/
  prisma/schema.prisma, prisma/migrations/ (25 migrações), scripts/migrar-producao.js, src/
```

**Camadas do web:**

1. **Página** (`app/(app)/…/page.tsx`): é um Server Component.
   - Confere a sessão.
   - Consulta o Prisma direto.
   - Monta um objeto `dados` já serializado e entrega para a tela.
   - Exemplo: `app/(app)/dashboard/page.tsx:11-38` monta `InicioDados` e renderiza `<Inicio dados=…>`.
2. **Tela** (`components/screens/<tela>/`): é um Client Component.
   - `<Tela>.tsx` só liga as peças: `<Template v={useXVals(dados)} />` (`components/screens/inicio/Inicio.tsx:6-8`).
   - `vals.ts` concentra o estado e a lógica de cliente (hooks, `fetch` para a API, timers) e exporta o tipo `XDados` (`components/screens/inicio/vals.ts:11-25`).
   - `Template.tsx` é JSX gerado do HTML do design por `scripts/dc-to-jsx.ps1`, com estilos inline 1:1 e só leitura de `v` (`components/screens/inicio/Template.tsx:3-5`).
3. **API** (`app/api/**/route.ts`): Route Handlers chamados pelas telas com `fetch`, para tudo que muda dado.
4. **Dados** (`database`): um único `PrismaClient` global (`packages/database/src/index.ts:8-9`).

## 3. Fluxo de dados

```mermaid
flowchart LR
  subgraph Navegador
    T[Template.tsx<br/>JSX do design] --> V[vals.ts<br/>estado e ações]
    V -- fetch JSON --> API
    V -- polling 4–20 s --> API
  end
  subgraph Vercel["apps/web na Vercel"]
    MW[middleware.ts<br/>CSP, domínio, sessão] --> P[page.tsx<br/>Server Component]
    P -- dados serializados --> T
    API[app/api/**/route.ts<br/>sessão, papel, validação] --> DB
    P --> DB[(database<br/>PrismaClient)]
    API --> ST[lib/storage.ts]
    API --> AN[Anthropic<br/>import de ficha]
    API --> DN[lib/discord-notify.ts]
  end
  DB --> PG[(Supabase Postgres)]
  ST --> SS[(Supabase Storage<br/>saga-uploads)]
  DN --> DAPI[Discord API]
  subgraph Bot["apps/bot (Railway, configurada fora do repo)"]
    BC[comandos / e +] --> DB2[database]
    LB[lembretes a cada 5 min] --> DB2
  end
  DB2 --> PG
  Discord((Discord)) <--> Bot
```

**Exemplo: uma rolagem na Mesa.**
1. `vals.ts` faz `POST /api/campaigns/[id]/rolls`.
2. A rota confere o membro e o limite de rolagens e grava um `RollLog` (`app/api/campaigns/[id]/rolls/route.ts`).
3. Os outros navegadores recebem a rolagem no próximo `GET …/rolls?since=…`, que vem junto com o estado da sessão. Esse GET roda a cada 5 s (`components/screens/mesa/vals.ts:274-319`, `rolls/route.ts:83`).

**Tempo real é polling, não WebSocket.** Intervalos no código:
- Mesa: rolagens e estado a cada 5 s (`mesa/vals.ts:319`), presença a cada 20 s (`mesa/vals.ts:269`), handouts a cada 15 s (`mesa/vals.ts:335`).
- Mensagens: 20 s, 5 s e 4 s (`components/screens/mensagens/vals.ts:80-118`).
- Contador do header: 60 s (`components/header/AppHeader.tsx:21`).
- Membros: 20 s (`components/screens/membros/vals.ts:33`).

## 4. Estado, roteamento e comunicação com a API

- **Estado.**
  - Sem biblioteca global: é `useState`, `useRef` e `useMemo` dentro de cada `vals.ts`.
  - A sessão vem do `SessionProvider` do NextAuth (`app/layout.tsx:27`).
  - Preferências locais ficam em `localStorage`: tema `saga-theme` (`app/layout.tsx:17`) e tour (`lib/tour-store.ts`). São 22 usos.
- **Roteamento.**
  - App Router com grupos `(app)` (logado) e `(auth)`.
  - Rotas antigas em inglês redirecionam para as em português (`apps/web/next.config.js:18-25`).
  - Telas geradas do design apontam para outras telas por `dcHref` (`lib/dc-routes.ts`).
- **API.**
  - JSON com `NextResponse.json`. Erro sempre como `{ error: string }` com o status HTTP certo (401, 403, 400, 404, 409, 413, 415, 429, 502, 503). Exemplos: `app/api/campaigns/[id]/fios/route.ts:8-20`, `app/api/uploads/route.ts:18-53`.
  - Respostas de polling saem sem cache (`lib/no-cache.ts`, usado em `rolls/route.ts:56`).

## 5. Autenticação e autorização (fluxo, sem segredos)

```mermaid
sequenceDiagram
  participant U as Navegador
  participant N as NextAuth (/api/auth)
  participant D as Discord OAuth
  participant V as /verificar
  participant DB as Postgres
  U->>N: entrar com Discord
  N->>D: OAuth
  D-->>N: perfil (id, username, avatar)
  N->>DB: 2FA ativo? (User.totpAtivoEm)
  alt 2FA ativo e sem liberação
    N-->>U: redirect /verificar?t=bilhete (HMAC, 5 min)
    U->>V: código TOTP ou de recuperação
    V-->>U: cookie saga_2fa_ok, refazer login
  end
  N->>DB: upsert User + cria Dispositivo
  N-->>U: cookie de sessão (JWT, 7 dias)
```

**Autenticação**
- Provedor único: Discord (`lib/auth.ts:59-64`). A sessão é JWT de 7 dias (`auth.ts:65-68`), num cookie `httpOnly`, `sameSite=lax`, com prefixo `__Secure-` em produção (`auth.ts:27-31`, `:70-82`).
- **2FA:**
  - TOTP de 6 dígitos com tolerância de ±30 s (`lib/dois-fatores.ts:37-42`).
  - O segredo TOTP fica cifrado com AES-256-GCM (`dois-fatores.ts:48-61`).
  - Os códigos de recuperação ficam guardados só como hash (`dois-fatores.ts:63-78`).
  - Um "bilhete" assinado com HMAC leva o login até `/verificar` (`dois-fatores.ts:80-94`, `auth.ts:90-97`).
- **Dispositivos:** cada login vira um `Dispositivo`. O JWT confere no banco, no máximo a cada 1 minuto, se ele foi encerrado; se foi, o NextAuth apaga o cookie (`auth.ts:33-56`, `:128-135`).
- O token não guarda e-mail nem nome do perfil OAuth (`auth.ts:125-127`).

**Autorização: três barreiras**
1. **`middleware.ts`** só barra `/dashboard` e `/campaign` sem sessão (`middleware.ts:4`, `:56-74`). Ele não roda em `/api/` (`middleware.ts:85-88`).
2. **`app/(app)/layout.tsx`** redireciona para `/login` qualquer tela da área logada sem sessão (`app/(app)/layout.tsx:21-22`).
3. **Cada rota de API confere por conta própria:**
   - sessão com `getServerSession(authOptions)`;
   - vínculo e papel com `membroAtual(campaignId, gm)` (`lib/mestre.ts:6-14`) ou com uma consulta direta a `campaignMember`.
   - Exemplo de regra fina: retrato só o dono da ficha ou o mestre (`app/api/uploads/route.ts:35-41`).
- **Visibilidade de dados por papel:**
  - Rolagens ocultas (`lib/rolagens.ts`).
  - Névoa: o jogador recebe a versão pública (`app/(app)/campaign/[id]/mesa/page.tsx:96`, `lib/mapas.ts`).
  - NPCs por `NPCVisibility` (`schema.prisma:413-423`).
- **Bot:** confere o papel com `isGM` (`apps/bot/src/lib/permissions.ts:29-34`) e acha a campanha pelo servidor do Discord (`permissions.ts:11-17`).

**Cabeçalhos de segurança**
- CSP com nonce por requisição e `strict-dynamic` (`middleware.ts:18-40`).
- HSTS, `nosniff`, `X-Frame-Options`, COOP e CORP (`apps/web/next.config.js:26-42`).

## 6. Tratamento de erro e logging

- **Telas:**
  - `app/error.tsx` mostra a tela de erro com um código curto vindo do `digest` (`app/error.tsx:6-10`).
  - `app/not-found.tsx` cobre o 404.
- **Servidor:** falhas de banco quase sempre viram valor vazio com `.catch(() => null)` ou `.catch(() => [])`, e a página renderiza vazia. Exemplos: `app/(app)/dashboard/page.tsx:33`, `app/(app)/layout.tsx:39`. Há 571 ocorrências desse padrão ou de `catch {}` em `apps/web/src`.
- **Logs:**
  - `console.error` com prefixo da área, como `[auth]` e `[storage]` (`lib/auth.ts:53`, `:109`; `lib/storage.ts:34`).
  - Eventos de segurança saem em JSON numa linha, `[SECURITY] {...}`, por `logSecurity` (`lib/security-log.ts:26-35`). O comentário diz que em produção isso deveria ir para Sentry ou Datadog (`security-log.ts:32`); hoje vai só para o log da Vercel.
  - Não há serviço de monitoramento de erros configurado.
- **Bot:** cada comando tem `try/catch` com resposta genérica e `console.error` (`apps/bot/src/index.ts:43-53`, `:65-71`).

## 7. Padrões que o código segue de fato (regra para código novo)

| Tema | Padrão observado | Evidência |
|---|---|---|
| Idioma | Código novo em **português** (nomes de função, variáveis, campos, rotas e comentários). O legado em inglês continua (`campaigns`, `characters`, `name`) | `lib/convite.ts`, `api/campaigns/[id]/fios`, `schema.prisma:91-120` vs `:44-88` |
| Comentários | Explicam o **porquê** e citam a tela do design ("Painel do Mestre › Visão geral") | `api/campaigns/[id]/fios/route.ts:5`, `schema.prisma:90`, `auth.ts:27-29` |
| Tela nova | Pasta `components/screens/<tela>/` com `<Tela>.tsx`, `Template.tsx` (gerado e depois ajustado), `vals.ts` (hook `use<Tela>Vals` e tipo `<Tela>Dados`) e `<tela>.css` | `components/screens/inicio/*` |
| Página | Server Component: sessão → `redirect('/login')`, Prisma direto, monta `dados`, imagens passam por `safeImageUrl` | `app/(app)/dashboard/page.tsx:11-38`, `lib/safe-url.ts` |
| Rota de API | Sessão → 401; papel → 403; corpo com `req.json().catch(() => ({}))`; validação manual (`typeof`, `.trim().slice(0, N)`) e limites de quantidade; `{ error }` em português | `api/campaigns/[id]/fios/route.ts:13-22` |
| Validação | `zod` com `parseBody` existe (`lib/schemas.ts:31-41`), mas só 4 rotas usam (notes, handouts, apply, summary); as outras validam à mão | contagem: `parseBody`/`safeParse` em 4 dos 63 `route.ts` |
| Limite de uso | `applyRateLimit(chave, RATE_LIMITS.x)` nas rotas caras ou que dá para enumerar | `lib/rate-limit.ts:37-64`; 10 rotas |
| Upload | Tipo conferido pelos primeiros bytes; caminho por campanha; só URL pública volta | `lib/storage.ts:16-36` |
| Dados flexíveis | Colunas `String` com JSON (`tokensJson`, `nevoaJson`, `inventarioJson`, `prefsJson`, `configJson`…), lidas com `parse` e valor padrão | `schema.prisma:59`, `:229-234`, `:434-439`, `:550-551` |
| Tipagem | TypeScript `strict` nos 3 pacotes; nenhum `any` explícito em `apps/web/src` nem em `apps/bot/src` | `apps/web/tsconfig.json:7`, `apps/bot/tsconfig.json:8` |
| Estilo | Redesign: variáveis CSS (`--bg`, `--ink`, `--accent`…) em `[data-s]`, tema por `data-tema`, estilos inline no Template. Legado: Tailwind com variáveis em canais RGB | `styles/saga.css:4-16`, `apps/web/tailwind.config.ts:8-14` |
| Ícones | `lucide-react` (109 arquivos) | `03-dependencias.md` |
| Bot | Um comando por pasta, exportando `{ data, execute, prefix? }`; respostas em embed | `apps/bot/src/types.ts`, `apps/bot/src/lib/embeds.ts` |
| RLS | **Toda tabela nova liga o RLS na própria migração** (`ALTER TABLE "X" ENABLE ROW LEVEL SECURITY;`), sem políticas, porque o app só acessa pelo Prisma. Regra adotada em 2026-12-10, depois do R2 | `migrations/20260703120000_add_npc_folders/migration.sql:28`, tarefa 003 |
| Commits | Conventional Commits em português: `feat(redesign): …`, `docs(ai): …` | `git log` |
| Testes | **Não há.** Nenhum `*.test.*` ou `*.spec.*`, nem config de Jest, Vitest ou Playwright | busca no repositório |
| Lint | **Não há** config de ESLint nem Prettier, mas o código tem comentários `eslint-disable-line` | `components/screens/mesa/vals.ts:260` |

## 8. Inconsistências, dívida técnica e riscos

### Crítico
| # | Achado | Evidência |
|---|---|---|
| R1 | **Termos de uso e política de privacidade sem texto** num site em produção que guarda conta do Discord, mensagens e dispositivos. Já registrado como A1 | `apps/web/src/lib/legal.ts:6`, `:11-15`, `:24`; `docs/ai/analise/00-pendencias.md` |

### Alto
| # | Achado | Evidência |
|---|---|---|
| R2 | **[Resolvido em 2026-12-10: as 32 tabelas estão com RLS `true`, PR km2s/SAGA#3]** RLS desligado em 11 tabelas, confirmado no banco de produção em 2026-12-10 pela consulta rodada pela Karine: `CampaignApplication`, `Digitando`, `Dispositivo`, `Fio`, `Leitura`, `Mapa`, `Mensagem`, `NPCSpellSlot`, `NPCWeapon`, `SessaoAgendada`, `_prisma_migrations`. Correção em andamento na tarefa `003-ligar-rls-tabelas.md`. Detalhe original: **RLS do Supabase fora das migrações nas tabelas novas.** As migrações ligam RLS em só 7 das 31 tabelas. As 7 tabelas criadas em novembro (`Mapa`, `Fio`, `SessaoAgendada`, `Mensagem`, `Leitura`, `Dispositivo`, `Digitando`) não têm RLS. A própria migração de junho explica o risco: sem RLS, a API REST do Supabase com a chave anônima acessa a tabela. **[inferência]** Se a API REST do projeto estiver ativa, mensagens diretas e dispositivos podem estar legíveis por quem tiver a chave anônima. Não verificado no banco. Para verificar, rode no SQL Editor do Supabase: `select relname, relrowsecurity from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' order by 2, 1;` | `packages/database/prisma/migrations/20260612000001_enable_rls_unrestricted_tables/migration.sql:1-3`; `…/20261108200000_add_mapas`, `…/20261108300000_add_convite_agenda_fios`, `…/20261109000000_add_mensagens`, `…/20261110000000_add_fichas_seguranca` |
| R3 | **Nenhum teste automatizado e nenhum lint.** O CI roda só `pnpm audit`, `tsc` e `next build`. Regras de permissão (quem vê qual rolagem, NPC, névoa, sussurro) não têm rede de segurança | `.github/workflows/security.yml:25-38` |
| R4 | **Fontes do redesign podem não carregar.** O `@import` vem depois do `@tailwind`, e o navegador ignora `@import` depois de outras regras. Visto no `next dev`. **[inferência]** Também em produção. Já registrado como I1 | `app/globals.css:1-6` |

### Médio
| # | Achado | Evidência |
|---|---|---|
| R5 | **Rate limit em memória.** Cada instância da Vercel tem seu próprio `Map`, então os limites (custo da Anthropic, enumeração de convite, 2FA) valem por instância, não no total. O próprio arquivo avisa | `lib/rate-limit.ts:3-15` |
| R6 | **Validação de entrada desigual.** Exemplo: `POST /api/campaigns` chama `req.json()` sem `catch`, então JSON inválido vira 500. Lá também `name` e `theme` não têm tipo nem tamanho conferidos | `app/api/campaigns/route.ts:30-33`, `:68-71` |
| R7 | **Erros silenciados.** 571 `.catch(() => …)` ou `catch {}`: falha de banco vira tela vazia, sem log | ver seção 6 |
| R8 | **Sincronização por polling, com o último a gravar vencendo.** O estado da mesa (`tokensJson`) é um JSON inteiro trocado por PATCH. **[inferência]** Mestre e jogador movendo tokens ao mesmo tempo podem perder um movimento. A tela evita parte disso ignorando o servidor por 6 s após uma edição local (`mesa/vals.ts:290-293`). Cada jogador com a mesa aberta faz cerca de 12 + 3 + 4 requisições por minuto | `app/api/campaigns/[id]/sessions/state/route.ts:51`, `:89-100`; `mesa/vals.ts:262-335` |
| R9 | **Seed dos sistemas a cada leitura.** `seedAndGetSystems()` roda em todo `GET /api/systems` e em toda abertura de `/sistemas`, com pelo menos uma consulta por sistema (30) | `app/api/systems/route.ts:548`, `app/(app)/sistemas/page.tsx:15`, `lib/systems-seed.ts:1602-1640` |
| R10 | **A chave do 2FA deriva do `NEXTAUTH_SECRET`.** Trocar o segredo (rotação, vazamento) torna ilegíveis todos os segredos TOTP já cadastrados, e quem tem 2FA perde o acesso | `lib/dois-fatores.ts:9`, `:54-61` |
| R11 | **Duas interfaces convivendo.** Telas antigas em Tailwind e telas do redesign; a Mesa antiga ainda responde em `?antiga=1`; a classe `.dark` e `data-tema` coexistem. Arquivos que nada importa: `components/character/AttributePanel.tsx`, `components/character/PresetAttributeGrid.tsx`, `components/ui/CopyButton.tsx`, `components/ui/ThemeToggle.tsx`, `components/systems/SystemTemplatePicker.tsx` | `app/(app)/campaign/[id]/mesa/page.tsx:108-109`, `app/layout.tsx:12-17` |
| R12 | **JSON sem schema em colunas texto.** Formatos validados só onde são lidos; a preferência de foto é lida por regex no JSON (`/"avatar":0/`) | `schema.prisma` (ver seção 7), `lib/auth.ts:101` |
| R13 | **Deploy do bot não declarado.** Ele exige um processo sempre ligado e a intent privilegiada `MessageContent`, que precisa estar ligada no portal do Discord | `apps/bot/src/index.ts:18-22`, `:74` |

### Baixo
| # | Achado | Evidência |
|---|---|---|
| R14 | Versão do pnpm não fixada. A Vercel escolheu pnpm 10 "pela data de criação do projeto", o CI usa pnpm 9 e o README fala em pnpm 8+. Falta `packageManager` no `package.json` | `package.json:1-17`, `.github/workflows/security.yml:18`, `README.md:111`; log de build da Vercel enviado pela Karine em 2026-12-10 |
| R15 | **[Resolvido em 2026-12-10: o push `4433424` da branch `claude/intelligent-heisenberg-05ut9b` recebeu da Vercel o status "Canceled by Ignored Build Step"]** **Decisão da Karine (2026-12-10): desligar o Preview das branches `claude/*` no Ignored Build Step da Vercel.** É configuração do painel, fora do repositório. Karine salvou a configuração em 2026-12-10. A confirmação vem no próximo push de uma branch `claude/*`. Deploys de Preview quebram: o ambiente Preview da Vercel não tem `NEXTAUTH_SECRET` com 32+ caracteres, e o build para de propósito. É configuração, não código | `lib/auth.ts:9-15`; log da Vercel de 2026-12-10 |
| R16 | `apps/web/tsconfig.tsbuildinfo` está versionado, mas é artefato de build | `git ls-files` |
| R17 | Modelo de IA fixo no código (`claude-haiku-4-5-20251001`) | `app/api/characters/import/route.ts:141` |
| R18 | CSP com `style-src 'unsafe-inline'` (necessário pelos estilos inline do redesign) e `img-src https:` (decisão comentada) | `middleware.ts:25-30` |
| R19 | Nomenclatura em dois idiomas, inclusive na API (`/api/campaigns` e `/api/mensagens`) e no schema (`name` e `nome`) | `schema.prisma:46`, `:544` |
| R20 | `middleware.ts` só protege `/dashboard` e `/campaign`. Hoje não é falha, porque o layout de `(app)` e cada API conferem a sessão, mas uma tela nova fora de `(app)` ficaria aberta | `middleware.ts:4`, `app/(app)/layout.tsx:21-22` |

## 9. O que já está bem resolvido (para manter)

- Segredo de sessão com tamanho mínimo exigido em produção (`lib/auth.ts:8-16`).
- CSP com nonce e cabeçalhos de segurança completos (`middleware.ts:18-40`, `next.config.js:26-42`).
- 2FA com segredo cifrado, recuperação só em hash e comparações em tempo constante (`lib/dois-fatores.ts:43`, `:48-78`).
- Upload conferindo o tipo pelos bytes e a permissão por destino (`lib/storage.ts:16-23`, `app/api/uploads/route.ts:32-47`).
- Migração de produção no build, que para o deploy se falhar e pula em preview (`packages/database/scripts/migrar-producao.js:1-58`).
- Separação do prompt do sistema e do texto do usuário na importação por IA, com limites de tamanho e de frequência (`app/api/characters/import/route.ts:9-27`, `:66-76`).
