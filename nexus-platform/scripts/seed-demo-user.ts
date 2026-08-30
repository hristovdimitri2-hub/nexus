/**
 * Създава (или обновява) демо потребителя за локалната база данни:
 *   Имейл:  nexus@demo.bg
 *   Парола: nexus2025
 *
 * Използване: npx tsx scripts/seed-demo-user.ts
 *
 * Важно: демонстрационният фолбек в /api/auth/login е активен само в
 * development режим. В production (напр. prod build от launch-nexus.bat)
 * входът работи само с реален запис в базата — затова този скрипт е нужен.
 * Хеширането е идентично с това в /api/auth/login (scrypt, salt:key).
 */
import crypto from 'crypto'
import { db } from '../src/lib/db'

const DEMO_USER = {
  email: 'nexus@demo.bg',
  password: 'nexus2025',
  name: 'NEXUS Оператор',
  role: 'admin',
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex')
  const derivedKey = crypto.scryptSync(password, salt, 64)
  return `${salt}:${derivedKey.toString('hex')}`
}

async function main() {
  const hashedPassword = hashPassword(DEMO_USER.password)

  const user = await db.user.upsert({
    where: { email: DEMO_USER.email },
    update: {
      password: hashedPassword,
      name: DEMO_USER.name,
      role: DEMO_USER.role,
      isActive: true,
    },
    create: {
      email: DEMO_USER.email,
      name: DEMO_USER.name,
      password: hashedPassword,
      role: DEMO_USER.role,
      isActive: true,
    },
  })

  console.log(`[ok] Demo user ready: ${user.email} (${user.name}, role: ${user.role})`)
  console.log(`[ok] Total users in database: ${await db.user.count()}`)
}

main()
  .catch((e) => {
    console.error('[error] Failed to seed demo user:', e)
    process.exit(1)
  })
  .finally(() => db.$disconnect())
