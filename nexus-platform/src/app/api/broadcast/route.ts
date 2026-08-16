import { NextRequest, NextResponse } from 'next/server'
import { broadcastDiscovery } from '@/lib/discord-broadcaster'

/**
 * POST /api/broadcast
 * Изпраща нотификация в Discord и Telegram за ново откритие/продукт.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { title, description, type, priceUsdc, slug } = body

    if (!title || !description) {
      return NextResponse.json(
        { error: 'Задължителни полета: title, description' },
        { status: 400 }
      )
    }

    const result = await broadcastDiscovery({
      title,
      description,
      type: type || 'scientific',
      priceUsdc: priceUsdc || 49,
      slug: slug || 'nexus-discoveries',
    })

    return NextResponse.json({
      success: true,
      discord: result.discord,
      telegram: result.telegram,
      message: 'Нотификацията е изпратена',
    })
  } catch (error) {
    console.error('[api/broadcast] Грешка:', error)
    return NextResponse.json(
      { error: 'Грешка при изпращане на нотификация' },
      { status: 500 }
    )
  }
}