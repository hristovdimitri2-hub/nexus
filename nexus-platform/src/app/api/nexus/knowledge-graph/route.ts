import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

interface GraphNode {
  id: string
  label: string
  type: 'knowledge' | 'discovery'
  domain: string
  group: number
  summary?: string
  tags?: string
  relevance?: number
  description?: string
  discoveryType?: string
  status?: string
  marketScore?: number
  riskScore?: number
  roiScore?: number
  feasibility?: number
}

interface GraphLink {
  source: string
  target: string
  strength: number
  type: string
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const domainFilter = searchParams.get('domain') || undefined

    // 1. Извличане на знания (с незадължителен филтър по домейн)
    const knowledgeEntries = await db.knowledgeEntry.findMany({
      where: domainFilter ? { domain: domainFilter } : undefined,
      select: {
        id: true,
        title: true,
        domain: true,
        summary: true,
        tags: true,
        relevance: true,
      },
      take: 50,
    })

    // 2. Извличане на всички връзки между знания
    const allLinks = await db.knowledgeLink.findMany({
      select: {
        sourceEntryId: true,
        targetEntryId: true,
        strength: true,
        type: true,
      },
    })

    // 3. Извличане на всички открития с техните knowledgeIds
    const discoveries = await db.discovery.findMany({
      select: {
        id: true,
        title: true,
        crossDomains: true,
        knowledgeIds: true,
        description: true,
        type: true,
        status: true,
        marketScore: true,
        riskScore: true,
        roiScore: true,
        feasibility: true,
      },
      take: 50,
    })

    // 4. Построяване на уникални домейни и индекси
    const allDomains = [...new Set([
      ...knowledgeEntries.map(e => e.domain),
      ...discoveries.flatMap(d => {
        try { return JSON.parse(d.crossDomains) as string[] } catch { return [] }
      }),
    ])]

    const domainIndex: Record<string, number> = {}
    allDomains.forEach((d, i) => { domainIndex[d] = i })

    // Ограничаване на броя възли
    const maxKnowledgeNodes = Math.min(knowledgeEntries.length, 50 - Math.min(discoveries.length, 10))
    const limitedKnowledge = knowledgeEntries.slice(0, Math.max(0, maxKnowledgeNodes))
    const limitedDiscoveries = discoveries.slice(0, 10)

    // 5. Построяване на масив с възли
    const nodes: GraphNode[] = []

    for (const entry of limitedKnowledge) {
      const label = entry.title.length > 30
        ? entry.title.substring(0, 27) + '...'
        : entry.title
      nodes.push({
        id: entry.id,
        label,
        type: 'knowledge',
        domain: entry.domain,
        group: domainIndex[entry.domain] ?? 0,
        summary: entry.summary,
        tags: entry.tags,
        relevance: entry.relevance,
      })
    }

    for (const disc of limitedDiscoveries) {
      let crossDomains: string[] = []
      try { crossDomains = JSON.parse(disc.crossDomains) } catch { /* ignore */ }
      const label = disc.title.length > 30
        ? disc.title.substring(0, 27) + '...'
        : disc.title
      nodes.push({
        id: disc.id,
        label,
        type: 'discovery',
        domain: crossDomains[0] || '',
        group: 99,
        description: disc.description,
        discoveryType: disc.type,
        status: disc.status,
        marketScore: disc.marketScore,
        riskScore: disc.riskScore,
        roiScore: disc.roiScore,
        feasibility: disc.feasibility,
      })
    }

    // Идентификатори за бързо търсене
    const knowledgeIds = new Set(limitedKnowledge.map(e => e.id))
    const discoveryIds = new Set(limitedDiscoveries.map(d => d.id))

    // 6. Построяване на масив с връзки
    const links: GraphLink[] = []

    // Връзки от KnowledgeLink таблицата
    const knowledgeIdSet = knowledgeIds
    for (const link of allLinks) {
      if (knowledgeIdSet.has(link.sourceEntryId) && knowledgeIdSet.has(link.targetEntryId)) {
        links.push({
          source: link.sourceEntryId,
          target: link.targetEntryId,
          strength: link.strength,
          type: link.type,
        })
      }
    }

    // Връзки от Discovery.knowledgeIds
    for (const disc of limitedDiscoveries) {
      let linkedKnowledgeIds: string[] = []
      try { linkedKnowledgeIds = JSON.parse(disc.knowledgeIds) } catch { /* ignore */ }

      for (const kid of linkedKnowledgeIds) {
        if (knowledgeIds.has(kid)) {
          links.push({
            source: disc.id,
            target: kid,
            strength: 0.8,
            type: 'supports',
          })
        }
      }
    }

    // 7. Връщане на резултата
    return NextResponse.json({
      nodes,
      links,
      domains: allDomains,
    })
  } catch (error) {
    console.error('Грешка при генериране на граф на знанията:', error)
    return NextResponse.json(
      { error: 'Възникна грешка при зареждане на графа на знанията' },
      { status: 500 }
    )
  }
}
