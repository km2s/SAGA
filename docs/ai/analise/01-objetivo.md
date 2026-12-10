# 01 — Objetivo do sistema

Análise somente leitura em 2026-12-10 (tarefa `docs/ai/tarefas/000-analise-inicial.md`).
Fato vem com evidência `caminho:linha`; dedução está marcada como **[inferência]**.

## O que é

O **SAGA** é uma plataforma web para campanhas de RPG de mesa, com um bot de Discord ligado ao mesmo banco.
- "Plataforma web para gerenciamento de campanhas de RPG de mesa, com bot para Discord integrado" (`README.md:3`).
- Reúne fichas de personagem, mesa virtual, sessões, NPCs, handouts e mensagens (`README.md:7`).
- Interface e dados em português do Brasil: `<html lang="pt-BR">` (`apps/web/src/app/layout.tsx:24`); horários das sessões agendadas em `America/Sao_Paulo` (`packages/database/prisma/schema.prisma:104`).
- Está em produção na Vercel: o build roda as migrações quando `VERCEL_ENV=production` (`apps/web/vercel.json:3`, `packages/database/scripts/migrar-producao.js:17`).

## Para quem

| Público | Evidência |
|---|---|
| **Mestre** (papel `GM`): cria a campanha, controla a mesa, NPCs, mapas, notas, agenda e inscrições | `schema.prisma:138-141`, `apps/web/src/lib/mestre.ts:6`, `app/api/campaigns/[id]/fios/route.ts:5` ("Só o mestre") |
| **Jogador** (papel `PLAYER`): entra por convite ou inscrição, tem uma ficha por campanha, rola dados e conversa | `schema.prisma:138-141`, `schema.prisma:224` (`memberId @unique`: uma ficha por vínculo), `app/api/campaigns/[id]/apply/route.ts` |
| **Visitante**: vê a landing, a ficha pública de um personagem e os textos legais | `app/page.tsx:6-9`, `app/ficha/[id]/page.tsx:10-14`, `app/termos`, `app/privacidade` |

O login é só pelo Discord (`apps/web/src/lib/auth.ts:59-64`). A conta do usuário é criada no primeiro login (`auth.ts:102-106`), e o bot cria a mesma conta quando alguém usa um comando (`apps/bot/src/lib/permissions.ts:3-9`).

## Que problema resolve

**[inferência]** O SAGA junta num só lugar o que um grupo de RPG online costuma espalhar por várias ferramentas:
- fichas em PDF ou planilha;
- mapa e tokens numa VTT;
- rolagens e lembretes no Discord;
- agenda em outro app.

Indícios: a importação de ficha a partir de PDF ou HTML (`app/api/characters/import/route.ts:9-21`), os lembretes de sessão por DM no Discord (`apps/bot/src/lib/lembretes.ts:7-10`) e a busca de mesa aberta ("Taverna", `/explorar`) (`README.md:15`).

## Domínios de negócio e módulos

Os modelos do banco estão em `packages/database/prisma/schema.prisma` (31 models e 3 enums).

| Domínio | O que faz | Modelos | Telas (`apps/web/src/app/(app)/…`) e APIs (`app/api/…`) |
|---|---|---|---|
| **Conta e segurança** | Perfil (nome, bio, título, moldura), 2FA por TOTP com códigos de recuperação, sessões por dispositivo | `User` (`:14-40`), `Dispositivo` (`:595-607`) | `perfil`, `perfil/seguranca`; `api/perfil`, `api/perfil/2fa`, `api/perfil/dispositivos`, `api/verificar` |
| **Campanhas** | Criar (campanha ou one-shot), convite por código, inscrição em mesa aberta, arquivar, barras de recurso, visibilidade das rolagens | `Campaign` (`:44-88`), `CampaignMember` (`:143-164`), `CampaignApplication` (`:122-136`) | `campanhas`, `campanhas/nova`, `convite/[codigo]`, `explorar`, `campaign/[id]`, `campaign/[id]/gm`, `campaign/[id]/members`; `api/campaigns/**`, `api/convites/[codigo]` |
| **Agenda e crônica** | Sessões agendadas com lembrete; "fios soltos" da história | `SessaoAgendada` (`:105-120`), `Fio` (`:91-102`) | `api/campaigns/[id]/sessoes-agendadas`, `api/campaigns/[id]/fios` |
| **Sistemas de RPG** | 29 sistemas prontos mais "Personalizado"; criar e editar sistema próprio (mecânica, dado base, recursos) | `RPGSystem` (`:168-190`), `SystemAttribute` (`:192-210`) | `sistemas`, `sistemas/novo`, `sistemas/[id]`; `api/systems/**`; lista em `apps/web/src/lib/systems-seed.ts:6` |
| **Personagens** | Ficha por sistema com atributos, campos de texto, armas, espaços de magia, inventário, moedas, XP; ficha pública; importação por IA | `CharacterSheet` (`:214-246`) e os 4 modelos filhos (`:248-302`) | `personagens`, `personagens/novo`, `personagens/[id]`, `/ficha/[id]`; `api/characters/**` |
| **NPCs** | NPCs com tipo, ficha, pastas e visibilidade por jogador | `NPC` (`:306-342`), `NpcFolder` (`:344-355`), `NPCVisibility` (`:413-423`) e filhos | `campaign/[id]/npcs`, `campaign/[id]/npcs/[npcId]`; `api/campaigns/[id]/npcs/**`, `api/campaigns/[id]/npc-folders/**` |
| **Sessão e mesa virtual** | Iniciar e encerrar sessão; mapas com tokens e névoa; mapa "na mesa"; música; marcadores; presença; resumo | `Session` (`:427-446`), `Mapa` (`:541-559`), `SessionSummary` (`:476-483`) | `campaign/[id]/mesa`, `campaign/[id]/sessions/**`; `api/campaigns/[id]/sessions/**`, `api/campaigns/[id]/mapas/**`, `api/campaigns/[id]/presence` |
| **Rolagens** | Log de rolagens com 5 níveis de visibilidade (pública, só eu, mestre, cega, segredo do mestre); o chat da sessão usa a mesma tabela | `RollLog` (`:448-466`), `RollVisibility` (`:468-474`) | `api/campaigns/[id]/rolls/**`; regras em `apps/web/src/lib/rolagens.ts` e `packages/database/src/rolagens.ts` |
| **Handouts** | Material que o mestre entrega aos jogadores, com registro de quem viu | `Handout` (`:487-501`), `HandoutView` (`:503-513`) | `api/campaigns/[id]/handouts/**` |
| **Notas** | Notas privadas, da campanha ou só do mestre | `Note` (`:523-537`), `NoteVisibility` (`:517-521`) | `campaign/[id]/notes`; `api/campaigns/[id]/notes/**` |
| **Mensagens** | Canal da campanha e conversa direta; "em personagem"; sussurro selado; recado fixado; lido e "escrevendo…" | `Mensagem` (`:562-580`), `Leitura` (`:583-592`), `Digitando` (`:610-618`) | `mensagens`; `api/mensagens/**`, `api/campaigns/[id]/recado` |
| **Bot do Discord** | 10 comandos de barra (`/rolar`, `/sessao`, `/ficha`, `/nota`, `/npc`, `/campanha`, `/hp`, `/iniciativa`, `/resumo`, `/handout`), os mesmos com prefixo `+`, e lembrete de sessão por DM 1 hora antes | lê e grava os mesmos modelos | `apps/bot/src/index.ts:5-14`, `:26-30`, `apps/bot/src/lib/lembretes.ts:7-44` |

## Fluxos principais do usuário

1. **Entrar.**
   - Visitante abre `/` e vê a landing; quem já tem sessão vai para `/dashboard` (`app/page.tsx:6-9`).
   - Login pelo Discord (`auth.ts:59-64`). Com 2FA ativo, o login passa por `/verificar` com um bilhete assinado de 5 minutos (`auth.ts:90-97`).
2. **Início (`/dashboard`).** Mostra:
   - a sessão ao vivo;
   - as campanhas, com o papel em cada uma;
   - a agenda dos próximos 21 dias;
   - as inscrições pendentes;
   - os personagens.
   Evidência: `app/(app)/dashboard/page.tsx:15-38`.
3. **Criar campanha.**
   - Nome, sistema, tipo, tom, estilo, frequência, mesa aberta e vagas (`app/api/campaigns/route.ts:26-84`).
   - Quem cria vira mestre (`route.ts:81`).
   - Gera o código de convite e, se informada, a primeira sessão agendada (`route.ts:86-91`).
4. **Reunir o grupo.**
   - Por código de convite (`api/convites/[codigo]`, com limite de tentativas por minuto: `lib/rate-limit.ts:48-49`).
   - Ou por inscrição numa mesa aberta, que o mestre aprova ou recusa (`api/campaigns/[id]/apply`, `api/campaigns/[id]/applications/[appId]`).
   - Na aprovação ou recusa, o jogador recebe DM do bot (`lib/discord-notify.ts:15-66`).
5. **Criar personagem.**
   - Ficha no sistema da campanha ou em outro sistema (`schema.prisma:225-227`).
   - Ou importada de PDF ou HTML com IA (`api/characters/import/route.ts`).
6. **Jogar a sessão (Mesa).**
   - O mestre inicia a sessão (`api/campaigns/[id]/sessions/start`).
   - Na mesa: mapa com tokens e névoa, rolagens, chat, iniciativa, música, handouts.
   - A mesa se atualiza consultando o servidor a cada 5 s (`components/screens/mesa/vals.ts:274-319`, `README.md:47`).
   - O mestre encerra a sessão e registra o resumo (`api/campaigns/[id]/sessions/end`, `.../summary`).
7. **Entre sessões.**
   - Mensagens (`/mensagens`), notas, fios soltos, agenda.
   - Lembrete por DM 1 hora antes da sessão agendada (`apps/bot/src/lib/lembretes.ts:7-10`).

## Regras de negócio visíveis no código

Não há testes automatizados no repositório; nenhum arquivo `*.test.*` ou `*.spec.*` foi encontrado. As regras abaixo vêm do schema e das rotas.

- **Membros.** Um usuário tem um vínculo por campanha (`schema.prisma:161`) e, nesse vínculo, no máximo uma ficha (`schema.prisma:224`). Por isso não existe personagem sem campanha (pendência B em `00-pendencias.md`).
- **Inscrições.** Uma por usuário por campanha (`schema.prisma:134`). O limite é de 5 por hora (`lib/rate-limit.ts:44-45`). O nível de experiência é `beginner`, `intermediate` ou `advanced` (`lib/schemas.ts:17-20`).
- **Rolagens.** Cada campanha define quem vê as rolagens: `todos`, `mestre` ou `escolha`, com `escolha` como padrão (`schema.prisma:67-68`, `api/campaigns/route.ts:7`). O limite é de 120 rolagens por minuto por campanha (`lib/rate-limit.ts:40-41`).
- **Fios soltos.** Só o mestre vê e cria; até 200 por campanha, 300 caracteres cada (`api/campaigns/[id]/fios/route.ts:5-21`).
- **Imagens.** PNG, JPG, WEBP ou GIF de até 4 MB, com o tipo conferido pelos primeiros bytes do arquivo (`lib/storage.ts:11`, `:17-23`). Só o mestre envia capa, mapa e handout; retrato só o dono da ficha ou o mestre (`api/uploads/route.ts:32-47`).
- **Importação por IA.** Até 5 por hora por usuário, arquivo de até 5 MB, texto cortado em 12.000 caracteres (`api/characters/import/route.ts:23-27`, `lib/rate-limit.ts:38-39`).
- **Sessão de login.** Dura 7 dias (`auth.ts:67`). Encerrar um dispositivo derruba a sessão dele em até 1 minuto (`auth.ts:128-135`).
- **Lembretes.** Saem uma vez por sessão agendada, mesmo com dois bots no ar (`lembretes.ts:26-27`), e respeitam a preferência "DM desligada" do perfil (`lembretes.ts:5`, `:31`).

## Perguntas em aberto

1. **Onde o bot roda?** Não há Dockerfile, Procfile nem configuração de deploy para `apps/bot`; só o web tem `vercel.json`. O bot precisa de um processo sempre ligado: ele usa `client.login` (`apps/bot/src/index.ts:74`) e um `setInterval` (`lembretes.ts:43`). **Resposta parcial (2026-12-10):** o status do commit `412fb4e` no GitHub traz um check `natural-truth - bot` da Railway com a mensagem "No deployment needed - watched paths not modified". Então o bot é publicado na Railway, que só refaz o deploy quando mudam os caminhos que ela observa. A configuração fica no painel da Railway, não no repositório.
2. **27 ou 29 sistemas?** A landing diz "Modelos para 27 sistemas" (`components/screens/landing/vals.ts:18`, `:38`), mas o seed tem 29 sistemas mais "Personalizado" (`lib/systems-seed.ts:6`). Qual número vale?
3. **A Mesa antiga ainda é usada?** Ela fica em `?antiga=1` "por um tempo, como reserva" (`app/(app)/campaign/[id]/mesa/page.tsx:108-109`). Há prazo para remover?
4. **Bot e site no mesmo servidor do Discord.** A campanha liga a um servidor do Discord por `guildId` (`schema.prisma:50`). Esse vínculo só é criado pelo bot (`/campanha registrar`, `apps/bot/src/commands/campanha/index.ts:51-91`), e `getCampaignByGuild` devolve a campanha mais recente do servidor (`apps/bot/src/lib/permissions.ts:11-17`). Um servidor com várias campanhas é um caso previsto?
5. **Público-alvo e monetização.** O README diz "Projeto privado" (`README.md:159`). Não há plano pago nem limite por conta no código. A plataforma é aberta a qualquer pessoa com conta do Discord?
6. **Login com Google e e-mail.** A tela de login tem textos de e-mail e senha (`docs/redesign-decisoes.md:12`), mas o único provedor é o Discord (`auth.ts:59-64`). Está planejado? (pendência A2 em `00-pendencias.md`).
