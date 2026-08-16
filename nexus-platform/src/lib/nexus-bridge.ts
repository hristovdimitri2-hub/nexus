/**
 * NEXUS Bridge — Автоматичен мост за синхронизация на анализи от NEXUS на всеки 6 часа.
 *
 * Изтегля новите анализи/открития от NEXUS API и ги записва в локалната база,
 * след което изпраща нотификации през Discord/Telegram broadcaster.
 */

import { db } from './db'

const SYNC_INTERVAL_MS = 6 * 60 * 60 * 1000 // 6 часа
const NEXUS_API_URL = process.env.NEXUS_API_URL || 'https://nexus-api.kristo-intelligence.com'
const NEXUS_API_KEY = process.env.NEXUS_API_KEY || ''

export type NexusExternalDiscovery = {
  id: string
  title: string
  description: string
  type: string
  priority: number
  marketScore?: number
  riskScore?: number
  roiScore?: number
  feasibility?: number
  crossDomains?: string[]
  reasoning?: string
  createdAt: string
}

/**
 * Изтегля новите открития от външния NEXUS API.
 */
async function fetchExternalDiscoveries(): Promise<NexusExternalDiscovery[]> {
  try {
    const res = await fetch(`${NEXUS_API_URL}/api/nexus/discoveries?status=new`, {
      headers: {
        'Authorization': `Bearer ${NEXUS_API_KEY}`,
        'Content-Type': 'application/json',
      },
      next: { revalidate: 21600 }, // 6 часа cache
    })

    if (!res.ok) {
      console.error(`[nexus-bridge] NEXUS API returned ${res.status}`)
      return []
    }

    const data = await res.json()
    return Array.isArray(data) ? data : []
  } catch (error) {
    console.error('[nexus-bridge] Грешка при извличане от NEXUS API:', error)
    return []
  }
}

/**
 * Синхронизира външните открития в локалната база.
 * Връща броя на новозаписаните открития.
 */
export async function syncNexusDiscoveries(): Promise<number> {
  const external = await fetchExternalDiscoveries()
  if (external.length === 0) return 0

  let newCount = 0

  for (const ext of external) {
    // Проверка дали вече съществува (по title)
    const existing = await db.discovery.findFirst({
      where: { title: ext.title },
      select: { id: true },
    })

    if (existing) continue

    await db.discovery.create({
      data: {
        title: ext.title,
        description: ext.description,
        type: ext.type || 'scientific',
        status: 'new',
        priority: ext.priority ?? 0,
        marketScore: ext.marketScore ?? null,
        riskScore: ext.riskScore ?? null,
        roiScore: ext.roiScore ?? null,
        feasibility: ext.feasibility ?? null,
        crossDomains: JSON.stringify(ext.crossDomains || []),
        reasoning: ext.reasoning ?? null,
        knowledgeIds: JSON.stringify([]),
      },
    })

    newCount++

    // Изпраща нотификация през broadcaster
    try {
      const { broadcastDiscovery } = await import('./discord-broadcaster')
      await broadcastDiscovery({
        title: ext.title,
        description: ext.description,
        type: ext.type || 'scientific',
        priceUsdc: 49,
        slug: 'nexus-discoveries',
      })
    } catch (e) {
      console.error('[nexus-bridge] Broadcast грешка:', e)
    }
  }

  console.log(`[nexus-bridge] Синхронизирани ${newCount} нови открития от NEXUS`)
  return newCount
}

/**
 * Стартира периодична синхронизация на всеки 6 часа.
 * Използва се в server-side context (напр. instrumentation.ts).
 */
export function startNexusBridge(): NodeJS.Timeout {
  console.log('[nexus-bridge] Мостът е стартиран. Синхронизация на всеки 6 часа.')

  // Първоначален sync след 30 секунди
  setTimeout(() => {
    syncNexusDiscoveries().catch(console.error)
  }, 30_000)

  // Периодичен sync
  const interval = setInterval(() => {
    syncNexusDiscoveries().catch(console.error)
  }, SYNC_INTERVAL_MS)

  return interval
}

/**
 * Ръчен sync — може да се извика от API endpoint.
 */
export async function manualSync(): Promise<{ synced: number; message: string }> {
  const count = await syncNexusDiscoveries()
  return {
    synced: count,
    message: count > 0
      ? `Успешно синхронизирани ${count} нови открития от NEXUS`
      : 'Няма нови открития за синхронизиране',
  }
}