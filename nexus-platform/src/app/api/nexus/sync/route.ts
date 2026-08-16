import { NextResponse } from 'next/server'
import { manualSync } from '@/lib/nexus-bridge'

/**
 * POST /api/nexus/sync
 * Ръчно задействане на NEXUS bridge синхронизация.
 */
export async function POST() {
  try {
    const result = await manualSync()
    return NextResponse.json(result)
  } catch (error) {
    console.error('[api/nexus/sync] Грешка:', error)
    return NextResponse.json(
      { error: 'Грешка при синхронизация с NEXUS' },
      { status: 500 }
    )
  }
}

/**
 * GET /api/nexus/sync
 * Връща статуса на NEXUS bridge.
 */
export async function GET() {
  return NextResponse.json({
    bridge: 'active',
    interval: '6h',
    lastSync: null,
    message: 'NEXUS Bridge е активен. Синхронизация на всеки 6 часа.',
  })
}