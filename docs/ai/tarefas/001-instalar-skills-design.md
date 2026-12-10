# 001 — Instalar skills de design

Status: concluído
Criado: 2026-12-10 · Atualizado: 2026-12-10

## O que é
Pedido explícito da Karine (2026-12-10): baixar as skills Frontend Design (Anthropic), Vercel Web Design Guidelines, UI/UX Pro Max, Impeccable, Emil Kowalski Design, Make Interfaces Feel Better e Extract Design System.

## O que vou fazer
Clonar os repositórios canônicos, revisar o conteúdo (são de terceiros) e copiar só a pasta de cada skill para `.claude/skills/` do projeto.
Fora do escopo: rodar scripts das skills, `npx skills add`, alterar código do app.

## Como vou fazer
`git clone --depth 1` em pasta isolada do scratchpad → varredura de instruções suspeitas e URLs → cópia.

## Por que
Em `.claude/skills/` do repositório, as skills ficam disponíveis em toda sessão futura do Claude Code neste projeto (o container da nuvem é efêmero; `~/.claude` se perde).

## Subtarefas
- [x] 1. Localizar os repositórios canônicos
- [x] 2. Clonar e revisar
- [x] 3. Copiar para `.claude/skills/`

## Critério de pronto
As 7 pastas existem em `.claude/skills/`, cada uma com `SKILL.md`.

## Progresso
- 2026-12-10 17:34 — tarefa criada e executada (pedido direto, não é código do app).
- 2026-12-10 17:34 — instaladas: `frontend-design` (anthropics/skills@c82f95b), `web-design-guidelines` (vercel-labs/agent-skills@5a37a63), `ui-ux-pro-max` (nextlevelbuilder/ui-ux-pro-max-skill@95b29e8, sem `scripts/tests`), `impeccable` (pbakaus/impeccable@06493d7), `emil-design-eng` (emilkowalski/skills@5eb02f7), `make-interfaces-feel-better` (jakubkrehel/make-interfaces-feel-better@10f53d8), `extract-design-system` (arvindrk/extract-design-system@1873741).

## Decisões e descobertas
- Revisão: nenhuma instrução maliciosa encontrada. Pontos de atenção:
  - `web-design-guidelines` baixa as regras de `raw.githubusercontent.com/vercel-labs/...` a cada uso (acesso à rede).
  - `impeccable` tem um servidor local opcional (`localhost:8400`) e pode sugerir patch de CSP. Não aplicar sem plano aprovado.
  - `ui-ux-pro-max` roda scripts Python locais (`scripts/search.py`) sobre dados embutidos.
- "Extract Design System" é ambíguo: há vários repositórios com esse nome. Escolhido o `arvindrk/extract-design-system`, o mais citado no skills.sh. O `impeccable` também tem o subcomando `extract`.
- Emil Kowalski: instalada só a skill principal (`emil-design-eng`); o repositório tem outras 20 (animações, gestos etc.).
