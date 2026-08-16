import { NextRequest, NextResponse } from 'next/server'

/**
 * POST /api/x402/pay
 * x402 Protocol payment endpoint — генерира payment URL за USDC плащане.
 *
 * В реална интеграция това се свързва с x402 facilitator (напр. coinbase x402).
 * Тук връщаме paymentUrl, който клиентът отваря за плащане.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { serviceId, amount, currency } = body

    if (!serviceId || !amount) {
      return NextResponse.json(
        { error: 'Задължителни полета: serviceId, amount' },
        { status: 400 }
      )
    }

    const facilitatorUrl = process.env.X402_FACILITATOR_URL || 'https://x402.org/pay'
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'

    // x402 payment request — в реална среда се подписва с wallet private key
    const paymentRequest = {
      serviceId,
      amount,
      currency: currency || 'USDC',
      network: process.env.X402_NETWORK || 'base-sepolia',
      callbackUrl: `${baseUrl}/api/x402/verify`,
      metadata: {
        service: serviceId,
        timestamp: Date.now(),
      },
    }

    // Генерираме payment URL (placeholder — в production се замества с реален x402 facilitator)
    const paymentUrl = `${facilitatorUrl}?req=${Buffer.from(
      JSON.stringify(paymentRequest)
    ).toString('base64url')}`

    return NextResponse.json({
      paymentUrl,
      serviceId,
      amount,
      currency: currency || 'USDC',
      status: 'pending',
      expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(), // 15 мин валидност
    })
  } catch (error) {
    console.error('[x402/pay] Грешка:', error)
    return NextResponse.json(
      { error: 'Грешка при генериране на x402 плащане' },
      { status: 500 }
    )
  }
}

/**
 * GET /api/x402/pay
 * Връща x402 protocol metadata за AI агенти.
 */
export async function GET() {
  return NextResponse.json({
    protocol: 'x402',
    version: '1.0',
    supportedCurrencies: ['USDC'],
    networks: ['base', 'base-sepolia', 'optimism'],
    facilitatorUrl: process.env.X402_FACILITATOR_URL || 'https://x402.org',
  })
}