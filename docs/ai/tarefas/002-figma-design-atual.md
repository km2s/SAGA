# 002 — Levar o design atual do SAGA para o Figma

Status: concluído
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
- [x] 1. Confirmar com a Karine: escopo, fonte (`.dc.html` ou renderização) e o uso da cota
- [x] 2. Criar o arquivo e a sessão no Figma
- [x] 3. Fundamentos (variáveis) e componentes base
- [x] 4. Telas principais

## Critério de pronto
O arquivo Figma abre com a página Fundamentos (variáveis ligadas) e as telas escolhidas, visualmente fiéis ao app; o link fica registrado aqui.

## Progresso
- 2026-12-10 17:34 — tarefa criada; `whoami` confirmou a conexão (1 chamada de cota usada).

- 2026-12-10 — plano aprovado pela Karine ("Aprovar plano do Figma"); fonte das telas: renderização local dos `Template.tsx` (os `.dc.html` não foram enviados).

- 2026-12-10 17:50 — arquivo criado: https://www.figma.com/design/x2UKTRDB3Yxw1nfkdJNGmr (equipe Starter). Sessão MCP aberta.
- 2026-12-10 17:52 — 1ª tentativa dos Fundamentos falhou: "Limited to 1 modes only" (o Starter permite 1 modo por coleção). Refeito com duas coleções (ver Decisões). Páginas Fundamentos, Componentes e Telas; 26 variáveis; 26 estilos de texto.
- 2026-12-10 17:55 — upload das capturas bloqueado pela rede da sessão (`mcp.figma.com` não liberado). Host liberado no ambiente Default com aprovação da Karine; upload refeito.
- 2026-12-10 17:58 — página Componentes: seção "Componentes — Início" com 3 conjuntos de variantes (Botão ×3, Botão pequeno ×2, Tag de papel ×2) e 5 componentes (Selo ao vivo, Filtro segmentado, Dado, Avatar, Header); 39 cores ligadas a variáveis.
- 2026-12-10 18:00 — achado: a Tag "Mestre" saiu sem cor de texto. Causa: `color-mix(in oklab, …)` (`apps/web/src/components/screens/inicio/vals.ts:168`) é devolvido pelo Chromium como `oklab(…)`, que o conversor não lia. Conversor corrigido (resolve oklab/oklch/lab/color/color-mix pintando 1 pixel num canvas), telas recapturadas e reenviadas; cor da Tag corrigida no Figma.
- 2026-12-10 18:02 — página Telas: Landing, Início, Campanhas, Painel do Mestre, Mesa e Ficha D&D 5e (1440 px de largura), 0 erros; 110 a 172 cores ligadas a `cor/*` e 44 a 82 textos ligados a estilos por tela. Imagens de transporte removidas (13).
- 2026-12-10 18:04 — limpeza: removida a rota temporária `apps/web/src/app/figma-harness/` (nunca commitada) e parado o servidor de desenvolvimento local. Cota do MCP do Figma usada nesta tarefa: 10 chamadas (whoami, create_new_file, create_session, 4× use_figma sendo 1 com erro, 2× upload_assets, mais 1 use_figma de componentes).

## Decisões e descobertas
- **Arquivo:** https://www.figma.com/design/x2UKTRDB3Yxw1nfkdJNGmr — páginas Fundamentos, Componentes e Telas.
- **Tema escuro em coleção separada.** O Starter permite 1 modo por coleção, então em vez de uma coleção com modos Claro/Escuro há "SAGA · Cores" (`cor/*`, claro) e "SAGA · Cores · Escuro" (`escuro/*`), com os mesmos nomes de token e a mesma sintaxe de código `var(--token)`. Se o plano subir para Professional, dá para juntar as duas em uma coleção com dois modos.
- **As telas usam só o tema claro** e as cores são ligadas a `cor/*` apenas quando o valor bate exatamente com um token; cores derivadas (`color-mix`, gradientes, transparências) ficam como valor fixo.
- **Fontes:** o Figma não tem IM Fell English nem IM Fell English SC na lista de fontes da conta; foi usado EB Garamond no lugar (os estilos "Display/…", "Título/…", "Versalete/…" e "Lore/…" apontam para ele). Para ficar fiel, instale IM Fell English (Google Fonts) no computador e troque a fonte dos estilos; as camadas seguem os estilos. Geist, Geist Mono e UnifrakturMaguntia existem no Figma.
- **Camadas com posição absoluta.** As telas foram reconstruídas a partir do DOM renderizado (frames, textos e vetores editáveis, não imagem), mas sem auto-layout; não são instâncias dos componentes da página Componentes.
- **Dados das telas são de exemplo** (campanhas, personagens e nomes fictícios da renderização local), não dados reais de produção.
- **Achado no app (fora do escopo, não alterado):** em `apps/web/src/app/globals.css:5-6` os `@import` do Google Fonts vêm depois de `@tailwind` (linhas 1-3). Pela regra do CSS, `@import` depois de outras regras é ignorado; no CSS compilado do `next dev` ele aparece no meio do arquivo e o navegador não carregou as fontes (a tela caiu para serif genérica). **[inferência]** o build de produção deve ter o mesmo problema; não verifiquei em produção. Registrado em `docs/ai/analise/00-pendencias.md`.
