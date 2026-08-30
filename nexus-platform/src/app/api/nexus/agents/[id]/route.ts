import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// GET /api/nexus/agents/[id] — пълна информация за агент + неговите открития и анализи
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const agent = await db.agent.findUnique({
      where: { id },
      include: {
        analyses: {
          orderBy: { createdAt: 'desc' },
          include: {
            discovery: {
              select: { id: true, title: true, type: true, status: true, priority: true },
            },
          },
        },
      },
    })

    if (!agent) {
      return NextResponse.json({ error: 'Агентът не е намерен' }, { status: 404 })
    }

    // Различни открития, към които агентът е допринесъл
    const discoveryMap = new Map<string, { id: string; title: string; type: string; status: string; priority: number }>()
    let qualitySum = 0
    let qualityCount = 0
    for (const analysis of agent.analyses) {
      if (analysis.discovery) discoveryMap.set(analysis.discovery.id, analysis.discovery)
      if (analysis.quality != null) {
        qualitySum += analysis.quality
        qualityCount++
      }
    }
    const discoveries = Array.from(discoveryMap.values()).sort((a, b) => b.priority - a.priority)

    const { analyses, ...agentInfo } = agent

    return NextResponse.json({
      agent: agentInfo,
      stats: {
        totalAnalyses: analyses.length,
        discoveriesCount: discoveries.length,
        avgQuality: qualityCount > 0 ? Math.round((qualitySum / qualityCount) * 100) : null,
      },
      discoveries,
      analyses,
    })
  } catch (error) {
    console.error('Грешка при извличане на агента:', error)
    return NextResponse.json(
      { error: 'Възникна грешка при извличане на агента' },
      { status: 500 }
    )
  }
}