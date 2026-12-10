# 03 — Dependências

Análise somente leitura em 2026-12-10 (tarefa `docs/ai/tarefas/000-analise-inicial.md`).
- **Fontes:** os quatro manifestos (`package.json`, `apps/web/package.json`, `apps/bot/package.json`, `packages/database/package.json`) e `pnpm-workspace.yaml`.
- **Versão resolvida:** confirmada pacote a pacote no `pnpm-lock.yaml` (lockfile v9), sem ler o arquivo inteiro. A instalação da Vercel de 2026-12-10 resolveu as mesmas versões (log enviado pela Karine).
- **Sem afirmação de CVE de memória:** o que precisa de checagem está marcado como **verificar**, com o comando na seção 4.

## 1. Workspace

| Item | Valor | Evidência |
|---|---|---|
| Gerenciador | pnpm workspaces (`apps/*`, `packages/*`) | `pnpm-workspace.yaml:1-3` |
| Pacotes com script de instalação liberado | `@prisma/client`, `@prisma/engines`, `esbuild`, `prisma` | `pnpm-workspace.yaml:4-8` |
| Versão do pnpm | **Não fixada** (sem `packageManager`). CI usa 9, Vercel usou 10.28.0, README pede 8+ | `package.json`, `.github/workflows/security.yml:18`, `README.md:111` |
| Versão do Node | **Não fixada** (sem `engines`). CI usa 20; README pede 18+ | `.github/workflows/security.yml:22`, `README.md:110` |
| Pacote interno | `database` (`workspace:*`), consumido por web e bot; gera o cliente Prisma no `postinstall` | `packages/database/package.json:13`, `apps/web/package.json:13`, `apps/bot/package.json:12` |

## 2. Tabela de dependências

Legenda da coluna "tipo": **R** = runtime (`dependencies`), **D** = desenvolvimento (`devDependencies`).

### apps/web

| Pacote | Declarada → resolvida | Tipo | Papel no sistema | Onde é usado |
|---|---|---|---|---|
| `next` | ^14.2.25 → 14.2.35 | R | Framework: App Router, Route Handlers, middleware, build | todo o `apps/web`; config em `apps/web/next.config.js` |
| `react` / `react-dom` | ^18.3.1 → 18.3.1 | R | UI | todo `components/` e `app/` |
| `next-auth` | ^4.24.7 → 4.24.14 | R | Login com Discord, sessão JWT, `getServerSession` | `lib/auth.ts`, `middleware.ts:2`, 88 arquivos |
| `database` | workspace:* → 0.0.1 | R | Cliente Prisma compartilhado | páginas e rotas de API (`import { prisma } from 'database'`) |
| `zod` | ^3.23.8 → 3.25.76 | R | Validação de corpo das requisições | **só** `lib/schemas.ts`, usado por 4 rotas |
| `lucide-react` | ^1.17.0 → 1.17.0 | R | Ícones | 109 arquivos |
| `@anthropic-ai/sdk` | ^0.102.0 → 0.102.0 | R | Extrair atributos de ficha em PDF ou HTML com IA | só `app/api/characters/import/route.ts:6`, `:131-146` |
| `pdf-parse` | ^2.4.5 → 2.4.5 | R | Ler texto de PDF enviado pelo usuário | só `app/api/characters/import/route.ts:7`, `:106` |
| `qrcode` | 1.5.4 (fixa) → 1.5.4 | R | QR code do 2FA | só `app/api/perfil/2fa/route.ts:5`, `:41` |
| `typescript` | ^5.4.5 → 5.9.3 | D | Tipos (strict) | `apps/web/tsconfig.json` |
| `tailwindcss` | ^3.4.4 → 3.4.19 | D | CSS das telas antigas | `apps/web/postcss.config.js:3`, `apps/web/tailwind.config.ts` |
| `postcss` / `autoprefixer` | ^8.4.38 → 8.5.15 / ^10.4.19 → 10.5.0 | D | Pipeline de CSS | `apps/web/postcss.config.js:1-6` |
| `@types/node` | ^20.14.2 → 20.19.42 | D | Tipos do Node | build |
| `@types/react` / `@types/react-dom` | ^18.3.3 → 18.3.31 / ^18.3.0 → 18.3.7 | D | Tipos do React | build |
| `@types/qrcode` | 1.5.5 (fixa) → 1.5.5 | D | Tipos do `qrcode` | build |
| `@types/pdf-parse` | ^1.1.5 → 1.1.5 | D | Tipos do `pdf-parse` **v1** | nenhum uso efetivo (ver 3.2) |

### apps/bot

| Pacote | Declarada → resolvida | Tipo | Papel no sistema | Onde é usado |
|---|---|---|---|---|
| `discord.js` | ^14.15.2 → 14.26.4 | R | Cliente do gateway, comandos de barra, embeds, DMs | 15 arquivos em `apps/bot/src` |
| `dotenv` | ^16.4.5 → 16.6.1 | R | Carrega variáveis de ambiente do bot | `apps/bot/src/index.ts:1`, `apps/bot/src/deploy-commands.ts:1` |
| `database` | workspace:* → 0.0.1 | R | Cliente Prisma | `apps/bot/src/lib/*.ts`, comandos |
| `tsx` | ^4.15.1 → 4.22.4 | D | Rodar TypeScript em dev (`tsx watch`) e registrar comandos | `apps/bot/package.json:6-7` |
| `typescript` | ^5.4.5 → 5.9.3 | D | Build para `dist/` | `apps/bot/package.json:8`, `apps/bot/tsconfig.json` |
| `@types/node` | ^20.14.2 → 20.19.42 | D | Tipos do Node | build |

### packages/database

| Pacote | Declarada → resolvida | Tipo | Papel no sistema | Onde é usado |
|---|---|---|---|---|
| `@prisma/client` | ^5.14.0 → 5.22.0 | R | ORM gerado a partir do schema | `packages/database/src/index.ts:1`, `:13` |
| `prisma` | ^5.14.0 → 5.22.0 | D | CLI: `generate`, `migrate`, `studio`; migração de produção no build | `packages/database/package.json:13-16`, `scripts/migrar-producao.js:50-54` |
| `typescript` | ^5.4.5 → 5.9.3 | D | Compila `src/` para `dist/` no `postinstall` | `packages/database/package.json:11`, `:13` |

### Raiz

| Pacote | Declarada → resolvida | Tipo | Papel |
|---|---|---|---|
| `typescript` | ^5.4.5 → 5.9.3 | D | Disponível para os scripts da raiz (`package.json:15-17`) |

## 3. Sinais

### 3.1 Bibliotecas sobrepostas
- **Nenhuma sobreposição de biblioteca para o mesmo fim.** Há um só framework de UI, um só pacote de ícones, um só ORM e um só validador.
- **Sobreposição de prática, não de pacote:**
  - `zod` existe, mas 59 das 63 rotas validam à mão. Ver R6 em `02-arquitetura.md`.
  - Os estilos têm dois sistemas: Tailwind no legado e variáveis CSS com estilo inline no redesign. Ver R11.

### 3.2 Declaradas e não usadas
- **`@types/pdf-parse` 1.1.5:** descreve a API da v1 (`pdfParse(buffer)`). O código usa a v2, com a classe `PDFParse` (`app/api/characters/import/route.ts:7`), e a v2 já traz os próprios tipos (`node_modules/.pnpm/pdf-parse@2.4.5/node_modules/pdf-parse/package.json:7`). **[inferência]** Pode ser removido sem efeito. Confirmar removendo e rodando `pnpm --filter web exec tsc --noEmit`.
- Todas as outras dependências declaradas são importadas em pelo menos um arquivo.

### 3.3 Versões principais (majors) possivelmente defasadas — **verificar**
**[inferência]** Pelo meu conhecimento prévio, sem consultar o registro npm nesta análise, já existem majors mais novas de vários pacotes centrais:
- `next` 14 → 15 e 16;
- `react` 18 → 19;
- `@prisma/client`/`prisma` 5 → 6 e posteriores;
- `tailwindcss` 3 → 4;
- `zod` 3 → 4;
- `next-auth` 4: a v5 (Auth.js) mudou a API.

Confirme com `pnpm outdated -r` (seção 4). Nenhuma dessas trocas é pequena: Next 15 e React 19 mudam APIs assíncronas (`params`, `headers()`); Prisma e Tailwind mudam configuração.

O build da Vercel também avisou que o `caniuse-lite` tem 6 meses (log de 2026-12-10). É só um aviso.

### 3.4 Pacotes possivelmente sem manutenção ativa — **verificar**
- **`next-auth` 4.** **[inferência]** O projeto seguiu para a v5 (Auth.js); confirmar se a linha 4.x ainda recebe correções de segurança.
- **`qrcode` 1.5.4, com versão fixa.** **[inferência]** Lançamentos pouco frequentes. Usado só para desenhar o QR do 2FA, então o risco é baixo.
- Checar a data do último lançamento com `pnpm view <pacote> time.modified`.

### 3.5 Pacotes críticos para a segurança
| Pacote | Por que é crítico |
|---|---|
| `next` | Expõe as rotas de API e o middleware. O middleware faz a CSP e bloqueia `/dashboard` e `/campaign` (`middleware.ts:4`, `:56-74`); falhas de bypass de middleware no Next afetariam esse bloqueio. **Verificar** avisos para 14.2.35 |
| `next-auth` | Login, cookie de sessão e JWT (`lib/auth.ts`) |
| `@prisma/client` / `prisma` | Todo acesso ao banco; migração de produção no build |
| `pdf-parse` | Lê no servidor PDFs enviados pelo usuário (entrada não confiável), com limite de 5 MB e timeout de 15 s (`app/api/characters/import/route.ts:26-27`, `:105-110`) |
| `@anthropic-ai/sdk` | Usa chave paga (`ANTHROPIC_API_KEY`); o custo é limitado só pelo rate limit em memória (R5) |
| `discord.js` | Usa o token do bot; o bot grava no mesmo banco |
| `zod` | Validação de entrada, onde é usado |

## 4. Comandos para verificar

Nenhum foi executado nesta análise. Todos precisam de rede e da sua autorização (regra 1.3).

```bash
pnpm audit --audit-level moderate
```
Vulnerabilidades conhecidas (CVE) em todas as dependências. É o mesmo passo do CI (`.github/workflows/security.yml:28-29`).

```bash
pnpm outdated -r
```
Versões novas disponíveis em todos os pacotes do workspace.

```bash
pnpm view next-auth time.modified
```
Data da última publicação (troque o nome do pacote para checar outros).

```bash
pnpm --filter web exec tsc --noEmit
```
Depois de remover `@types/pdf-parse`, confirma que os tipos continuam válidos.

## 5. Variáveis de ambiente (nomes e onde são usadas; nenhum valor foi lido)

Mapeadas pelo código, nunca por arquivos `.env*`.

| Variável | Onde é usada | Para quê |
|---|---|---|
| `DATABASE_URL` | `packages/database/prisma/schema.prisma:8`, `packages/database/scripts/migrar-producao.js:21-37` | Conexão com o Postgres (pooler) |
| `DIRECT_URL` | `schema.prisma:9`, `migrar-producao.js:21-35` | Conexão direta, para migrações |
| `NEXTAUTH_SECRET` | `apps/web/src/lib/auth.ts:10`, `lib/dois-fatores.ts:9`, `middleware.ts:62`, `app/(app)/perfil/seguranca/page.tsx:16`, `app/api/perfil/dispositivos/route.ts:11` | Assinar o JWT; derivar a chave do 2FA; mínimo de 32 caracteres em produção |
| `NEXTAUTH_URL` | `middleware.ts:10` | Domínio canônico em produção |
| `DISCORD_CLIENT_ID` | `lib/auth.ts:61`, `app/(app)/layout.tsx:70`, `app/(app)/perfil/page.tsx:36`, `apps/bot/src/deploy-commands.ts:20` | OAuth e link de convite do bot |
| `DISCORD_CLIENT_SECRET` | `lib/auth.ts:62` | OAuth |
| `DISCORD_BOT_TOKEN` | `lib/discord-notify.ts:1` | DMs enviadas pelo site (inscrições) |
| `DISCORD_TOKEN` | `apps/bot/src/index.ts:74`, `apps/bot/src/deploy-commands.ts:17` | Login do bot |
| `DISCORD_GUILD_ID` | `apps/bot/src/deploy-commands.ts:21` | Registrar comandos num servidor só, para testes (opcional) |
| `SUPABASE_URL` | `lib/storage.ts:7`, `app/api/perfil/route.ts:42` | Storage de imagens |
| `SUPABASE_SERVICE_ROLE_KEY` | `lib/storage.ts:8` | Storage de imagens (só no servidor) |
| `ANTHROPIC_API_KEY` | `app/api/characters/import/route.ts:79`, `:131` | Importar ficha com IA (opcional: sem ela, a rota responde 503) |
| `VERCEL_ENV` | `middleware.ts:50`, `migrar-producao.js:17-18` | Diferenciar produção de preview |
| `NODE_ENV` | `lib/auth.ts:9`, `:30`, `middleware.ts:8`, `:16`, `lib/security-log.ts:33`, `app/api/verificar/route.ts:27` | Cookies seguros, CSP de desenvolvimento, logs |

O web usa dois nomes diferentes para o token do Discord: `DISCORD_BOT_TOKEN`, enquanto o bot usa `DISCORD_TOKEN`. **[inferência]** Os dois devem ter o mesmo valor; vale confirmar nas variáveis da Vercel e do host do bot.
