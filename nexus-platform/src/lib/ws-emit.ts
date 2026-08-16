const WS_EMIT_URL = process.env.WS_EMIT_URL || 'http://localhost:3003/api/emit'

export function emitNexusEvent(type: string, data?: Record<string, unknown>) {
  fetch(WS_EMIT_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type, data: data || {} }),
  }).catch(() => { /* fire-and-forget */ })
}
