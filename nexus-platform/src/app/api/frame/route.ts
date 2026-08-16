import { NextRequest, NextResponse } from 'next/server'

/**
 * GET /api/frame
 * Farcaster Frame — показва каталог с x402 плащане с 1 клик.
 */
export async function GET() {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://nexus.kristo-intelligence.com'

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>NEXUS Discovery Engine</title>

  <!-- Farcaster Frame vNext -->
  <meta property="fc:frame" content="vNext" />
  <meta property="fc:frame:image" content="${baseUrl}/nexus-overview.png" />
  <meta property="fc:frame:post_url" content="${baseUrl}/api/frame" />
  <meta property="fc:frame:button:1" content="NEXUS Discoveries — 49 USDC" />
  <meta property="fc:frame:button:1:action" content="post" />
  <meta property="fc:frame:button:2" content="Multi-Agent — 99 USDC" />
  <meta property="fc:frame:button:2:action" content="post" />
  <meta property="fc:frame:button:3" content="View All Services" />
  <meta property="fc:frame:button:3:action" content="post_redirect" />

  <!-- OpenGraph -->
  <meta property="og:title" content="NEXUS Discovery Engine" />
  <meta property="og:description" content="AI Research OS — Pay with USDC via x402" />
  <meta property="og:image" content="${baseUrl}/nexus-overview.png" />
</head>
<body>
  <h1>NEXUS Discovery Engine — Farcaster Frame</h1>
  <p>AI Research Operating System. Платете в USDC с x402 Protocol.</p>
</body>
</html>`

  return new NextResponse(html, {
    headers: { 'Content-Type': 'text/html' },
  })
}

/**
 * POST /api/frame
 * Обработка на Farcaster Frame бутон клик — генерира x402 payment.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://nexus.kristo-intelligence.com'

    // Определяме коя услуга е избрана
    const buttonIndex = body?.untrustedData?.buttonIndex || 1
    const services: Record<number, { name: string; price: number; slug: string }> = {
      1: { name: 'NEXUS Discoveries', price: 49, slug: 'nexus-discoveries' },
      2: { name: 'Multi-Agent Orchestration', price: 99, slug: 'multi-agent' },
      3: { name: 'All Services', price: 0, slug: 'products' },
    }

    const service = services[buttonIndex] || services[1]

    // Ако е "View All" — пренасочваме към /products
    if (buttonIndex === 3) {
      const html = `<!DOCTYPE html>
<html><head>
  <meta property="fc:frame" content="vNext" />
  <meta property="fc:frame:image" content="${baseUrl}/nexus-overview.png" />
  <meta property="fc:frame:button:1" content="Open Products Page" />
  <meta property="fc:frame:button:1:action" content="post_redirect" />
  <meta property="fc:frame:post_url" content="${baseUrl}/api/frame" />
</head><body><p>Redirecting to products...</p></body></html>`
      return new NextResponse(html, {
        headers: { 'Content-Type': 'text/html' },
      })
    }

    // Генерираме x402 payment URL
    const paymentUrl = `${baseUrl}/products?unlock=${service.slug}&amount=${service.price}`

    const html = `<!DOCTYPE html>
<html><head>
  <meta charset="utf-8" />
  <meta property="fc:frame" content="vNext" />
  <meta property="fc:frame:image" content="${baseUrl}/nexus-overview.png" />
  <meta property="fc:frame:button:1" content="Pay ${service.price} USDC and Unlock" />
  <meta property="fc:frame:button:1:action" content="post_redirect" />
  <meta property="fc:frame:post_url" content="${baseUrl}/api/x402/pay" />
  <meta property="og:title" content="${service.name} — ${service.price} USDC" />
</head><body>
  <h1>${service.name}</h1>
  <p>Price: ${service.price} USDC</p>
  <p><a href="${paymentUrl}">Pay and Unlock</a></p>
</body></html>`

    return new NextResponse(html, {
      headers: { 'Content-Type': 'text/html' },
    })
  } catch (error) {
    console.error('[api/frame] Грешка:', error)
    return NextResponse.json({ error: 'Frame error' }, { status: 500 })
  }
}