# 000 — Análise inicial

Status: concluído
Criado: 2026-12-10 · Atualizado: 2026-12-10

## O que é
Onboarding no SAGA (monorepo pnpm: `apps/web` Next.js 14, `apps/bot` Discord.js, `packages/database` Prisma; ver `README.md:79-103`). Entender e documentar o sistema sem alterar código.

## O que vou fazer
Produzir `docs/ai/analise/01-objetivo.md`, `02-arquitetura.md` e `03-dependencias.md` (seções 2.1 a 2.3 das regras do projeto), mais o levantamento de pendências pedido em 2026-12-10 (`00-pendencias.md`).
Fora do escopo: qualquer alteração de código, instalação, build ou migração.

## Como vou fazer
Leitura somente de arquivos permitidos (sem `.env*`, `.npmrc`, `.git/`, logs etc.). Configuração mapeada pelo código (`process.env.X`), nunca pelos arquivos de ambiente.

## Por que
Base para qualquer mudança futura: os padrões de `02-arquitetura.md` viram a regra do código novo.

## Subtarefas
- [x] 0. Levantar o que falta fazer, verificado no código → `docs/ai/analise/00-pendencias.md`
- [x] 1. Objetivo do sistema → `docs/ai/analise/01-objetivo.md` (2.1)
- [x] 2. Arquitetura e padrões → `docs/ai/analise/02-arquitetura.md` (2.2)
- [x] 3. Dependências → `docs/ai/analise/03-dependencias.md` (2.3)

## Critério de pronto
Os três documentos existem, com evidência `caminho:linha` em todo fato e **[inferência]** marcada; o resumo foi entregue no chat.

## Progresso
- 2026-12-10 17:34 — tarefa criada.
- 2026-12-10 17:34 — subtarefa 0 concluída: `docs/ai/analise/00-pendencias.md`. Descoberta: `docs/design-pendente.md` está desatualizado (o git log mostra quase tudo entregue em 08–09/11).

- 2026-12-10 18:40 — subtarefa 1 concluída: `docs/ai/analise/01-objetivo.md` (12 domínios, 7 fluxos, regras de negócio tiradas do schema e das rotas, 6 perguntas em aberto). Não há testes no repositório para servir de fonte de regras.
- 2026-12-10 19:10 — análise pausada no 02 para investigar o deploy: os previews desta branch falham porque o ambiente Preview da Vercel não tem `NEXTAUTH_SECRET` com 32+ caracteres (`apps/web/src/lib/auth.ts:9-15`). Produção não afetada. Correção é no painel da Vercel, sem código.
- 2026-12-10 19:40 — subtarefa 2 concluída: `docs/ai/analise/02-arquitetura.md` (camadas, fluxo de dados e de login em Mermaid, padrões seguidos de fato, 20 riscos: 1 crítico, 3 altos, 9 médios, 7 baixos).
- 2026-12-10 19:50 — subtarefa 3 concluída: `docs/ai/analise/03-dependencias.md` (tabela por pacote com versão declarada e resolvida, sinais, comandos de verificação, mapa de variáveis de ambiente só por nome). Nenhum comando de rede executado.
- 2026-12-10 19:55 — tarefa concluída; resumo entregue no chat.

## Decisões e descobertas
- Achado novo de maior peso: as 7 tabelas criadas em novembro não têm RLS nas migrações (R2 em `02-arquitetura.md`). Precisa de verificação no Supabase antes de qualquer correção.
- **Regra da Karine (2026-12-10):** `docs/ai/` e `.claude/skills/` **não vão para a `main`**; para a `main` só vai código. Esses arquivos ficam só na branch de trabalho `claude/intelligent-heisenberg-05ut9b`. Qualquer mudança de código sai numa branch própria, criada a partir da `main` e só com os commits de código.
- `.npmrc` e `.env.example` existem na raiz e **não foram lidos** (regra 1.1).
- `apps/web/tsconfig.tsbuildinfo` está versionado. **[inferência]** É artefato de build e provavelmente deveria estar no `.gitignore`; a classificar na 2.2.
