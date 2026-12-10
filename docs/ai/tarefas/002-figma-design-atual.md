# 002 — Levar o design atual do SAGA para o Figma

Status: bloqueado (aguardando aprovação e respostas)
Criado: 2026-12-10 · Atualizado: 2026-12-10

## O que é
Pedido de 2026-12-10: "fazer a ligação com o Figma para colocar o design do SAGA atual".
- O MCP do Figma está conectado (conta da Karine, 1 plano: equipe **Starter**, assento Full).
- **Restrição forte:** no Starter, o MCP do Figma permite cerca de **20 chamadas por mês** (a documentação antiga fala em 6). Ver developers.figma.com/docs/figma-mcp-server/rate-limits-access. Uma chamada (`whoami`) já foi usada.
- Fonte do design: as telas foram geradas de arquivos `SAGA *.dc.html` do handoff (`Saga NOVO/handoff-claude-code/`), que **não estão no repositório** (`docs/redesign-decisoes.md:3`, `apps/web/src/lib/dc-routes.ts:2`). No repo há os `Template.tsx` gerados (33 telas em `apps/web/src/components/screens/`), os tokens em `apps/web/src/app/globals.css` e `apps/web/src/styles/saga.css` e um protótipo antigo em `prototypes/index.html`, que **não** é o design atual (paleta roxa e dourada de antes do redesign).
- Rodar o app localmente para capturar as telas exige banco e login do Discord (segredos), e a regra 1 proíbe ler esses arquivos.

## O que vou fazer
Opção recomendada (cabe no limite do Starter):
1. Criar um arquivo Figma "SAGA — Design atual" (1 chamada).
2. Montar nele a página **Fundamentos** (cores, tipografia, raios e sombras, extraídos de `globals.css` e `saga.css`) com variáveis do Figma, e os componentes base (`components/ui/saga`).
3. Capturar as telas principais (Landing, Início, Campanhas, Painel, Mesa, Ficha) a partir dos `.dc.html` do handoff, se a Karine os enviar, ou de uma renderização local dos `Template.tsx` com dados de exemplo (sem banco).
Fora do escopo: alterar o código do app; Code Connect; as 33 telas de uma vez (não cabe no limite).

## Como vou fazer
Seguir as skills do Figma (`figma-use`, `figma-generate-library`, `figma-generate-design`) e agrupar o máximo de trabalho em cada chamada `use_figma` para economizar cota.

## Por que
Alternativas descartadas:
- Capturar o app em produção: exige login com a conta da Karine e expõe dados reais.
- Gerar as 33 telas: estoura a cota do Starter em poucas telas.

## Subtarefas
- [ ] 1. Confirmar com a Karine: escopo, fonte (`.dc.html` ou renderização) e o uso da cota
- [ ] 2. Criar o arquivo e a sessão no Figma
- [ ] 3. Fundamentos (variáveis) e componentes base
- [ ] 4. Telas principais

## Critério de pronto
O arquivo Figma abre com a página Fundamentos (variáveis ligadas) e as telas escolhidas, visualmente fiéis ao app; o link fica registrado aqui.

## Progresso
- 2026-12-10 17:34 — tarefa criada; `whoami` confirmou a conexão (1 chamada de cota usada).

## Decisões e descobertas
