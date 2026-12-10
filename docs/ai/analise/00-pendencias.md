# Pendências do SAGA (verificadas no código)

Levantado em 2026-12-10, na branch `claude/intelligent-heisenberg-05ut9b`, a partir de
`docs/design-pendente.md`, `docs/api-pendente.md`, dos marcadores `TODO(api)` / `TODO(conteúdo)`
e do histórico do git. Cada item foi conferido no código; a evidência vem como `caminho:linha`.

> **Aviso:** `docs/design-pendente.md` (escrito em 2026-11-08) está **desatualizado**. Quase tudo o que
> ele lista foi entregue no mesmo dia ou no seguinte (ver "Já feito" no fim). A fonte de verdade
> hoje são os `TODO(api)` no código e as seções de `docs/api-pendente.md` sem a marca "feito".

## A. Crítico: bloqueia ou expõe produção

| # | Pendência | Evidência |
|---|---|---|
| A1 | **Textos jurídicos vazios.** Todas as seções de Termos e Privacidade têm `texto: null`, e vigência, versão e contato também estão `null`. A tela mostra o marcador tracejado. O próprio código diz que o handoff proíbe ir ao ar assim, e o SAGA já está em produção (`docs/api-pendente.md:7`). | `apps/web/src/lib/legal.ts:6`, `:11-15`, `:24` em diante |
| A2 | **Login por Google e por e-mail/senha não existe no servidor.** A tela chama `signIn('google')`, `signIn('credentials')`, `/api/auth/cadastro`, `/api/auth/recuperar-senha` e `/api/auth/usuario-disponivel`, mas o NextAuth só tem o Discord e essas rotas não existem (a pasta `app/api/auth/` só tem `[...nextauth]`). Os botões falham para o usuário. Os Termos também prometem "Discord, Google ou e-mail" (`legal.ts:25`). | `apps/web/src/lib/auth-client.ts:19-60`, `apps/web/src/lib/auth.ts:59-60` |

## B. Campos que o front envia e a API descarta

**Nova Campanha.** O front manda, mas `POST /api/campaigns` não grava (só grava nome, descrição, sistema, tipo, `contentTone`, `playStyle`, frequência, experiência, `isOpen`, `maxSlots`, `rollVisibility`, código de convite e a primeira sessão agendada):

| Campo enviado | Evidência do envio | O que falta |
|---|---|---|
| `capa` (gradiente) e upload da capa | `components/screens/novacampanha/vals.ts:92`, `:134` | gravar em `Campaign.coverUrl` (ou cor da capa); o upload `para: 'capa'` existe na API, mas nenhuma tela usa |
| `tons` (lista completa) | `novacampanha/vals.ts:92` | hoje só parte vira `contentTone`/`playStyle` (`:87`) |
| `classificacao` (Livre / 14+ / 18+) | `novacampanha/vals.ts:92` | coluna inexistente no `Campaign` (`packages/database/prisma/schema.prisma:44-89`) |
| `permitirImportadas` | `novacampanha/vals.ts:92` | coluna inexistente |
| `agenda.dia` e `agenda.duracaoHoras` | `novacampanha/vals.ts:93` | só `primeiraSessao` e `horario` são usados (`app/api/campaigns/route.ts:88-90`) |
| `local` (saga / presencial / discord) | `novacampanha/vals.ts:93` | coluna inexistente |
| `discord: { servidor, canal }` | `novacampanha/vals.ts:94`, `:169` | `guildId` existe mas não é gravado; não há canal por campanha (lembretes vão por DM) |
| `aprovarInscricoes`, `chamadaTaverna` | `novacampanha/vals.ts:94` | colunas inexistentes |

**Criar Personagem**
| Pendência | Evidência |
|---|---|
| Ficha **sem campanha**: o design tem essa opção, mas `CharacterSheet.memberId` é obrigatório e único | `schema.prisma:224` |
| Retrato no momento da criação | `components/screens/criarpersonagem/vals.ts:150` |

**Ficha D&D 5e**
| Pendência | Evidência |
|---|---|
| Traços (origem, nome, descrição) e recursos de classe com usos (Canalizar Divindade…) | `components/screens/ficha/vals.ts:234` |

## C. Dados que existem no banco, mas não chegam à tela

| # | Pendência | Evidência |
|---|---|---|
| C1 | Explorar (Taverna) não mostra a capa: `coverUrl` existe, mas `/api/campaigns/open` não o devolve e o front retorna `null` | `components/screens/explorar/vals.ts:88`, `app/api/campaigns/open/route.ts:28-33` |
| C2 | Ficha pública: capa da campanha | `components/screens/fichapublica/vals.ts:27` |
| C3 | "Dado base" usa um mapa fixo dos sistemas pré-definidos; a coluna `RPGSystem.dadoBase` já existe e não é lida, então homebrews mostram "—" | `apps/web/src/lib/system-dado.ts:3`, `schema.prisma:178` |
| C4 | Mensagens: o recado fixado já funciona no chat, mas o cabeçalho da conversa mostra `pin: '—'` | `components/screens/mensagens/vals.ts:235` |
| C5 | Botão de envio de imagem para **capa**, **retrato** e **handout**: a API aceita (`app/api/uploads/route.ts:8`), mas só `mapa` e `avatar` são usados no front | `mesa/vals.ts:427`, `perfil/vals.ts:86` |

## D. Integrações com o Discord

| # | Pendência | Evidência |
|---|---|---|
| D1 | Painel do Mestre: nome do servidor e do canal ligados à campanha | `app/(app)/campaign/[id]/page.tsx:108`, `docs/api-pendente.md:54` |
| D2 | Lista de servidores do Discord do usuário (chips "Servidor" vazios) | `novacampanha/vals.ts:169` |
| D3 | Perfil: "Servidores com o bot" | `components/screens/perfil/vals.ts:138` |
| D4 | Perfil: "Publicar rolagens no servidor" é gravado, mas o bot não publica (nenhuma referência no bot) | `docs/api-pendente.md:85` |
| D5 | Convite: "Recebidos no Discord" fica escondido por falta de fonte | `components/screens/convite/vals.ts:112` |

## E. Perfil e conta

| # | Pendência | Evidência |
|---|---|---|
| E1 | Vincular Google / e-mail e senha; mostrar e-mail e "senha alterada em" | `perfil/vals.ts:141`, `:144` |
| E2 | Desconectar o Discord (depende de outro meio de login, item A2) | `perfil/vals.ts:122` |
| E3 | Excluir conta | `docs/api-pendente.md:87` |
| E4 | Títulos conquistados (hoje: um por campanha mestrada + o inicial) | `app/(app)/perfil/page.tsx:46` |
| E5 | Preferências de e-mail e resumo semanal ficam só no navegador (`localStorage`) | `perfil/vals.ts:156` |

## F. Criar Sistema

| Pendência | Evidência |
|---|---|
| Visibilidade (Privado / Só minhas mesas / Comunidade), `permitirClonar` e `permitirImportadas` são guardados em `configJson`. **[inferência]** Não verifiquei se Explorar ou a clonagem respeitam essas regras. | `schema.prisma:176` |

## G. Conteúdo (não é código)

| Pendência | Evidência |
|---|---|
| Imagens da vitrine da Landing (capa e retrato); sem elas fica o gradiente | `components/screens/landing/vals.ts:81` |
| Confirmar a copy "Não foi possível concluir agora. Tente de novo." **[inferência]** Pode já estar resolvido: `docs/redesign-decisoes.md` registra a copy como aprovada pela Karine. | `lib/auth-client.ts:11` |

## H. Marcadores desatualizados (já resolvidos, só falta limpar o comentário)

- `components/screens/painel/vals.ts:173`: `TODO(api): PATCH .../notes/[noteId]`, mas a rota já existe (`app/api/campaigns/[id]/notes/[noteId]/route.ts:6`).
- `docs/design-pendente.md` inteiro (ver abaixo).

## I. Visual

| # | Pendência | Evidência |
|---|---|---|
| I1 | **Fontes do redesign podem não carregar.** Os `@import` do Google Fonts (IM Fell English, Geist, Geist Mono, UnifrakturMaguntia etc.) estão depois dos `@tailwind`; `@import` depois de outras regras é ignorado pelo navegador. Visto no `next dev` local (descoberto na tarefa 002): as telas caíram para serif genérica. **[inferência]** o build de produção tem o mesmo problema; verificar abrindo o site e conferindo a fonte do título no DevTools | `apps/web/src/app/globals.css:1-6` |

## Já feito (constava como pendente em `design-pendente.md`)

Confirmado pelo `git log`, entre 2026-11-08 e 2026-11-09:
Fichas por Sistema (as 5 famílias), Ficha NPC, visão do jogador na campanha, Notas, Sessões,
Editar Sistema, Mesa sem sessão + tutorial + celular, Personagens vazio, Mensagens com erro ao
enviar, páginas 404 e 500, SAGA Mapas (cenas da Mesa), upload do mapa, CA e perícias na Mesa
(`mesa/vals.ts:858`, `:921`).

## Perguntas em aberto

1. Os Termos e a Privacidade estão mesmo no ar com o marcador (A1)? Quem vai redigir o texto?
2. Google e e-mail/senha (A2) ainda estão no escopo, ou os botões devem sair da tela de Login até existirem?
3. Ficha "sem campanha" exige mudar `CharacterSheet.memberId` para opcional, o que é uma migração com impacto no bot e nas permissões. Isso é prioridade?
