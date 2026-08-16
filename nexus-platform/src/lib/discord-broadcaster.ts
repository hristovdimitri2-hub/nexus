/**
 * Discord & Telegram Broadcaster Module
 *
 * Изпраща автоматични нотификации в Discord (чрез Webhook) и Telegram (чрез Bot API)
 * при всяко ново откритие или продукт, с x402 линк за отключване.
 */

const DISCORD_WEBHOOK_URL = process.env.DISCORD_WEBHOOK_URL || ''
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || ''
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID || ''
const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'https://nexus.kristo-intelligence.com'

export type BroadcastPayload = {
  title: string
  description: string
  type: string
  priceUsdc: number
  slug: string
}

/**
 * Изпраща съобщение в Discord чрез Webhook.
 */
async function sendDiscordWebhook(payload: BroadcastPayload): Promise<boolean> {
  if (!DISCORD_WEBHOOK_URL) {
    console.warn('[broadcaster] DISCORD_WEBHOOK_URL не е конфигуриран')
    return false
  }

  const unlockUrl = `${BASE_URL}/products?unlock=${payload.slug}`
  const typeEmojis: Record<string, string> = {
    scientific: '🔬',
    engineering: '⚙️',
    business: '💼',
    hypothesis: '💡',
  }
  const emoji = typeEmojis[payload.type] || '✨'

  const embed = {
    title: `${emoji} Ново NEXUS откритие: ${payload.title}`,
    description: payload.description,
    color: 0x10b981, // emerald-500
    fields: [
      {
        name: '💰 Цена',
        value: `${payload.priceUsdc} USDC`,
        inline: true,
      },
      {
        name: '🔓 x402 Отключване',
        value: `[Плати и отключи](${unlockUrl})`,
        inline: true,
      },
      {
        name: '🏷️ Тип',
        value: payload.type,
        inline: true,
      },
    ],
    footer: {
      text: 'NEXUS Discovery Engine — Kristo Intelligence',
    },
    timestamp: new Date().toISOString(),
  }

  try {
    const res = await fetch(DISCORD_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: `🚀 **Ново откритие в NEXUS!** \`${payload.title}\` — ${payload.priceUsdc} USDC`,
        embeds: [embed],
      }),
    })

    if (!res.ok) {
      console.error(`[broadcaster] Discord webhook returned ${res.status}`)
      return false
    }

    console.log('[broadcaster] Discord нотификацията е изпратена')
    return true
  } catch (error) {
    console.error('[broadcaster] Грешка при Discord webhook:', error)
    return false
  }
}

/**
 * Изпраща съобщение в Telegram чрез Bot API.
 */
async function sendTelegramMessage(payload: BroadcastPayload): Promise<boolean> {
  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) {
    console.warn('[broadcaster] TELEGRAM_BOT_TOKEN или TELEGRAM_CHAT_ID не е конфигуриран')
    return false
  }

  const unlockUrl = `${BASE_URL}/products?unlock=${payload.slug}`
  const typeEmojis: Record<string, string> = {
    scientific: '🔬',
    engineering: '⚙️',
    business: '💼',
    hypothesis: '💡',
  }
  const emoji = typeEmojis[payload.type] || '✨'

  const text = [
    `${emoji} *Ново NEXUS откритие!*`,
    ``,
    `*${payload.title}*`,
    `${payload.description}`,
    ``,
    `💰 Цена: ${payload.priceUsdc} USDC`,
    `🏷️ Тип: ${payload.type}`,
    ``,
    `🔓 [Отключи с x402](${unlockUrl})`,
  ].join('\n')

  try {
    const res = await fetch(
      `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: TELEGRAM_CHAT_ID,
          text,
          parse_mode: 'Markdown',
          disable_web_page_preview: false,
        }),
      }
    )

    if (!res.ok) {
      console.error(`[broadcaster] Telegram API returned ${res.status}`)
      return false
    }

    console.log('[broadcaster] Telegram нотификацията е изпратена')
    return true
  } catch (error) {
    console.error('[broadcaster] Грешка при Telegram изпращане:', error)
    return false
  }
}

/**
 * Broadcast — изпраща нотификация едновременно в Discord и Telegram.
 */
export async function broadcastDiscovery(payload: BroadcastPayload): Promise<{
  discord: boolean
  telegram: boolean
}> {
  const [discord, telegram] = await Promise.all([
    sendDiscordWebhook(payload),
    sendTelegramMessage(payload),
  ])

  return { discord, telegram }
}

/**
 * Broadcast за нов продукт/услуга.
 */
export async function broadcastProduct(payload: BroadcastPayload): Promise<{
  discord: boolean
  telegram: boolean
}> {
  return broadcastDiscovery(payload)
}