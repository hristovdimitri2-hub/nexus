import { NextRequest, NextResponse } from 'next/server'

/**
 * Kristo Intelligence — bound x402 fee receiver (Base mainnet, chain 8453).
 * Incoming USDC transfers to this address are detected on-chain by the
 * Kristo Intelligence API (https://kristo-intelligence-api.onrender.com).
 */
const KRISTO_FEE_RECEIVER =
  process.env.X402_RECEIVER_ADDRESS || '0xd4cdA900839C0FED4374EE37EA0DBE8e4c6fd08f'
const KRISTO_USDC_CONTRACT =
  process.env.X402_USDC_CONTRACT || '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913'
const KRISTO_CHAIN_ID = 8453
const KRISTO_API_BASE =
  process.env.KRISTO_API_URL || 'https://kristo-intelligence-api.onrender.com'

/**
 * POST /api/x402/pay
 * x402 Protocol payment endpoint — returns real on-chain payment details.
 *
 * Payments are made in USDC on Base mainnet to the Kristo fee receiver.
 * The Kristo Intelligence API monitors the receiver via ERC-20 Transfer
 * event logs and unlocks access automatically once a payment confirms.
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

    const paymentRequest = {
      protocol: 'x402',
      version: '1.0',
      serviceId,
      amount,
      currency: currency || 'USDC',
      chain: 'base',
      chainId: KRISTO_CHAIN_ID,
      receiverAddress: KRISTO_FEE_RECEIVER,
      tokenContract: KRISTO_USDC_CONTRACT,
      status: 'pending',
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(), // 1 час валидност
    }

    return NextResponse.json({
      ...paymentRequest,
      instructions: {
        step1: `Изпратете точно ${amount} ${currency || 'USDC'} на Base mainnet (chain ${KRISTO_CHAIN_ID}) към ${KRISTO_FEE_RECEIVER}`,
        step2: 'Изчакайте on-chain потвърждение (~2 секунди на Base)',
        step3: `Проверете статуса и достъпа през Kristo Intelligence API: ${KRISTO_API_BASE}/api/sales`,
      },
      verification: `${KRISTO_API_BASE}/.well-known/x402.json`,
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
 * Връща x402 protocol metadata за AI агенти (реален receiver, Base mainnet).
 */
export async function GET() {
  return NextResponse.json({
    protocol: 'x402',
    version: '1.0',
    supportedCurrencies: ['USDC'],
    network: 'base',
    chainId: KRISTO_CHAIN_ID,
    receiverAddress: KRISTO_FEE_RECEIVER,
    tokenContract: KRISTO_USDC_CONTRACT,
    verificationEndpoint: `${KRISTO_API_BASE}/.well-known/x402.json`,
    paymentDetectedBy: `${KRISTO_API_BASE} (on-chain USDC Transfer monitoring)`,
  })
}