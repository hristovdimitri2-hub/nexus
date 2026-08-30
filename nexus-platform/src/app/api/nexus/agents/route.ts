import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { emitNexusEvent } from '@/lib/ws-emit'

export async function GET() {
  try {
    const agents = await db.agent.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { analyses: true } },
      },
    })

    // Брой различни открития, към които всеки агент е допринесъл (чрез анализи)
    const contributions = await db.analysis.findMany({
      where: { agentId: { not: null }, discoveryId: { not: null } },
      select: { agentId: true, discoveryId: true },
      distinct: ['agentId', 'discoveryId'],
    })
    const discoveryCountByAgent: Record<string, number> = {}
    for (const row of contributions) {
      if (row.agentId) {
        discoveryCountByAgent[row.agentId] = (discoveryCountByAgent[row.agentId] || 0) + 1
      }
    }

    return NextResponse.json(
      agents.map((agent) => ({
        ...agent,
        discoveriesCount: discoveryCountByAgent[agent.id] || 0,
      }))
    )
  } catch (error) {
    console.error('Грешка при извличане на агентите:', error)
    return NextResponse.json(
      { error: 'Възникна грешка при извличане на агентите' },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { name, domain, role, systemPrompt, model } = body

    if (!name || !domain || !role || !systemPrompt) {
      return NextResponse.json(
        { error: 'Задължителни полета: name, domain, role, systemPrompt' },
        { status: 400 }
      )
    }

    const agent = await db.agent.create({
      data: {
        name,
        domain,
        role,
        systemPrompt,
        model: model || 'default',
        isActive: true,
      },
    })

    return NextResponse.json(agent, { status: 201 })
  } catch (error) {
    console.error('Грешка при създаване на агент:', error)
    return NextResponse.json(
      { error: 'Възникна грешка при създаване на агент' },
      { status: 500 }
    )
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json()
    const { id, isActive } = body

    if (!id || typeof isActive !== 'boolean') {
      return NextResponse.json(
        { error: 'Задължителни полета: id (string) и isActive (boolean)' },
        { status: 400 }
      )
    }

    const existingAgent = await db.agent.findUnique({
      where: { id },
    })

    if (!existingAgent) {
      return NextResponse.json(
        { error: 'Агентът не е намерен' },
        { status: 404 }
      )
    }

    const updatedAgent = await db.agent.update({
      where: { id },
      data: { isActive },
    })

    emitNexusEvent('agent_toggled', { agentId: id, agentName: existingAgent.name, isActive })

    return NextResponse.json(updatedAgent)
  } catch (error) {
    console.error('Грешка при обновяване на агент:', error)
    return NextResponse.json(
      { error: 'Възникна грешка при обновяване на агент' },
      { status: 500 }
    )
  }
}
