import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import crypto from 'crypto'
import { db } from '@/lib/db'

const DEMO_USER = {
  email: 'nexus@demo.bg',
  password: 'nexus2025',
  name: 'NEXUS Оператор',
}

/**
 * Demo login is DEV-ONLY. In production the hardcoded credentials are
 * disabled — real users must register through PUT /api/auth/login.
 */
const DEMO_LOGIN_ENABLED =
  process.env.NODE_ENV !== 'production' && process.env.NEXUS_DEMO_LOGIN !== 'false'

/**
 * Session signing secret. In production the env var is REQUIRED —
 * a forgeable default secret would let anyone mint admin sessions.
 */
function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET
  if (!secret && process.env.NODE_ENV === 'production') {
    throw new Error(
      'SESSION_SECRET env var is required in production (use a random 32+ char string).'
    )
  }
  return secret || 'nexus-default-dev-secret-change-in-production-2026'
}

const SESSION_SECRET = getSessionSecret()
const IS_PRODUCTION = process.env.NODE_ENV === 'production'

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex')
  const derivedKey = crypto.scryptSync(password, salt, 64)
  return `${salt}:${derivedKey.toString('hex')}`
}

function verifyPassword(password: string, hash: string): boolean {
  const [salt, key] = hash.split(':')
  const derivedKey = crypto.scryptSync(password, salt, 64)
  return derivedKey.toString('hex') === key
}

function signToken(payload: string): string {
  const hmac = crypto.createHmac('sha256', SESSION_SECRET)
  hmac.update(payload)
  const signature = hmac.digest('hex')
  return `${payload}.${signature}`
}

function verifyToken(token: string): string | null {
  const lastDot = token.lastIndexOf('.')
  if (lastDot === -1) return null
  const payload = token.substring(0, lastDot)
  const signature = token.substring(lastDot + 1)
  const hmac = crypto.createHmac('sha256', SESSION_SECRET)
  hmac.update(payload)
  const expectedSignature = hmac.digest('hex')
  // Use timing-safe comparison to prevent timing attacks
  if (signature.length !== expectedSignature.length) return null
  return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature)) ? payload : null
}

function createSessionCookie(user: { email: string; name: string; role?: string }) {
  const payload = JSON.stringify({
    email: user.email,
    name: user.name,
    role: user.role || 'operator',
    exp: Date.now() + 86400000,
  })
  const encodedPayload = Buffer.from(payload).toString('base64')
  return signToken(encodedPayload)
}

function parseSessionToken(token: string): { email: string; name: string; role: string } | null {
  const payloadB64 = verifyToken(token)
  if (!payloadB64) return null
  try {
    const data = JSON.parse(Buffer.from(payloadB64, 'base64').toString())
    if (data.exp && data.exp < Date.now()) return null
    return { email: data.email, name: data.name, role: data.role || 'operator' }
  } catch {
    return null
  }
}

export async function GET() {
  try {
    const cookieStore = await cookies()
    const session = cookieStore.get('nexus_session')?.value
    if (!session) return NextResponse.json({ user: null })
    const userData = parseSessionToken(session)
    if (!userData) return NextResponse.json({ user: null })
    return NextResponse.json({ user: { email: userData.email, name: userData.name, role: userData.role } })
  } catch {
    return NextResponse.json({ user: null })
  }
}

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json()

    // Фолбек към демо потребителя (само в development)
    if (DEMO_LOGIN_ENABLED && email === DEMO_USER.email && password === DEMO_USER.password) {
      const token = createSessionCookie({ email: DEMO_USER.email, name: DEMO_USER.name, role: 'admin' })
      const response = NextResponse.json({ user: { email: DEMO_USER.email, name: DEMO_USER.name, role: 'admin' } })
      response.cookies.set('nexus_session', token, { httpOnly: true, secure: IS_PRODUCTION, sameSite: 'lax', maxAge: 86400, path: '/' })
      return response
    }

    // Опит за влизане през базата данни
    try {
      const user = await db.user.findUnique({ where: { email } })
      if (!user || !user.isActive) {
        return NextResponse.json({ error: 'Невалиден имейл или парола' }, { status: 401 })
      }

      if (!verifyPassword(password, user.password)) {
        return NextResponse.json({ error: 'Невалиден имейл или парола' }, { status: 401 })
      }

      const token = createSessionCookie({ email: user.email, name: user.name, role: user.role })
      const response = NextResponse.json({ user: { email: user.email, name: user.name, role: user.role } })
      response.cookies.set('nexus_session', token, { httpOnly: true, secure: IS_PRODUCTION, sameSite: 'lax', maxAge: 86400, path: '/' })
      return response
    } catch {
      // Ако базата данни не е налична, връщаме грешка
      return NextResponse.json({ error: 'Невалиден имейл или парола' }, { status: 401 })
    }
  } catch {
    return NextResponse.json({ error: 'Грешка при вход' }, { status: 500 })
  }
}

export async function PUT(req: NextRequest) {
  try {
    const { name, email, password } = await req.json()

    if (!name || !email || !password) {
      return NextResponse.json(
        { error: 'Задължителни полета: name, email, password' },
        { status: 400 }
      )
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Паролата трябва да е поне 6 символа' },
        { status: 400 }
      )
    }

    // Проверка дали имейлът вече съществува
    try {
      const existing = await db.user.findUnique({ where: { email } })
      if (existing) {
        return NextResponse.json(
          { error: 'Потребител с този имейл вече съществува' },
          { status: 409 }
        )
      }

      const hashedPassword = hashPassword(password)

      const user = await db.user.create({
        data: {
          email,
          name,
          password: hashedPassword,
          role: 'operator',
          isActive: true,
        },
      })

      // Автоматично влизане след регистрация
      const token = createSessionCookie({ email: user.email, name: user.name, role: user.role })
      const response = NextResponse.json({
        user: { email: user.email, name: user.name, role: user.role },
        message: 'Регистрацията е успешна',
      })
      response.cookies.set('nexus_session', token, { httpOnly: true, secure: IS_PRODUCTION, sameSite: 'lax', maxAge: 86400, path: '/' })
      return response
    } catch {
      return NextResponse.json(
        { error: 'Грешка при регистрация. Опитайте отново.' },
        { status: 500 }
      )
    }
  } catch {
    return NextResponse.json({ error: 'Грешка при регистрация' }, { status: 500 })
  }
}

export async function DELETE() {
  const response = NextResponse.json({ success: true })
  response.cookies.set('nexus_session', '', { maxAge: 0, path: '/' })
  return response
}