import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from 'database'
import { NextResponse } from 'next/server'
import { dataValida, gravarCodigo, horarioValido, normalizar, quandoDe } from '@/lib/convite'

const ROLV: Record<string, string> = { 'Todos': 'todos', 'Só o mestre': 'mestre', 'Cada um escolhe': 'escolha' }

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const campaigns = await prisma.campaign.findMany({
    where: { members: { some: { user: { discordId: session.user.discordId } } } },
    include: {
      system: true,
      _count: { select: { members: true } },
      sessions: { where: { isActive: true }, take: 1 },
    },
    orderBy: { updatedAt: 'desc' },
  })

  return NextResponse.json(campaigns)
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json().catch(() => ({}))
  const { name, description, theme, systemName, campaignType, isOpen, maxSlots, contentTone, playStyle, sessionFrequency, minExperience, addToSystems, systemCategory, systemDescription, customSystemName } = body

  // Texto de até 100 caracteres, como no PATCH (campaigns/[id]). Mínimo de 1, porque a Nova Campanha aceita nome de uma letra.
  const nome = typeof name === 'string' ? name.trim().slice(0, 100) : ''
  if (!nome) return NextResponse.json({ error: 'Nome obrigatório' }, { status: 400 })

  const user = await prisma.user.findUnique({ where: { discordId: session.user.discordId } })
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })

  // When "Personalizado" is selected and the GM gave a custom name, use that name; otherwise use "Personalizado"
  const resolvedSystemName: string | null = systemName
    ? (systemName === 'Personalizado' && typeof customSystemName === 'string' && customSystemName.trim()
        ? customSystemName.trim().slice(0, 100)
        : systemName)
    : null

  // systemId (Nova Campanha): sistema pré-definido ou homebrew do próprio usuário.
  // Sem ele, busca pelo nome entre os pré-definidos (fluxo antigo).
  let system = typeof body.systemId === 'string'
    ? await prisma.rPGSystem.findFirst({ where: { id: body.systemId, OR: [{ isPreset: true }, { creatorId: user.id }] } })
    : resolvedSystemName
      ? await prisma.rPGSystem.findFirst({ where: { name: resolvedSystemName, isPreset: true } })
      : null
  if (typeof body.systemId === 'string' && !system) return NextResponse.json({ error: 'Sistema não encontrado' }, { status: 404 })

  if (resolvedSystemName && !system) {
    const shouldRegister = addToSystems === true
    system = await prisma.rPGSystem.create({
      data: {
        name: resolvedSystemName,
        description: shouldRegister && typeof systemDescription === 'string' ? systemDescription.trim().slice(0, 500) || null : null,
        category: shouldRegister && typeof systemCategory === 'string' ? systemCategory : 'custom',
        isPreset: false,
        creatorId: shouldRegister ? user.id : null,
      },
    })
  }

  const campaign = await prisma.campaign.create({
    data: {
      name: nome,
      description: typeof description === 'string' ? description.trim().slice(0, 2000) : null,
      theme: typeof theme === 'string' ? theme.trim().slice(0, 100) || null : null,
      systemId: system?.id ?? null,
      campaignType: campaignType === 'oneshot' ? 'oneshot' : 'campaign',
      contentTone: typeof contentTone === 'string' ? contentTone : null,
      playStyle: typeof playStyle === 'string' ? playStyle : null,
      sessionFrequency: typeof sessionFrequency === 'string' ? sessionFrequency : null,
      minExperience: typeof minExperience === 'string' ? minExperience : null,
      isOpen: isOpen === true,
      maxSlots: isOpen && typeof maxSlots === 'number' && maxSlots > 0 ? maxSlots : null,
      rollVisibility: ROLV[body.visibilidadeRolagens as string] ?? 'escolha',
      members: { create: { userId: user.id, role: 'GM' } },
    },
    include: { system: true },
  })

  // Nova Campanha: o código mostrado no fim (o servidor troca se já existir) e a primeira sessão agendada.
  const inviteCode = await gravarCodigo(campaign.id, typeof body.inviteCode === 'string' ? normalizar(body.inviteCode) : null).catch(() => null)
  const ag = body.agenda as { primeiraSessao?: unknown; horario?: unknown } | undefined
  if (ag && dataValida(ag.primeiraSessao) && horarioValido(ag.horario) && quandoDe(ag.primeiraSessao, ag.horario).getTime() > Date.now()) {
    await prisma.sessaoAgendada.create({ data: { campaignId: campaign.id, titulo: 'Sessão I', data: ag.primeiraSessao, horario: ag.horario, quando: quandoDe(ag.primeiraSessao, ag.horario) } }).catch(() => null)
  }
  return NextResponse.json({ ...campaign, inviteCode }, { status: 201 })
}
