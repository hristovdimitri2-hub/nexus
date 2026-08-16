#!/bin/bash
set -e
echo '=== NEXUS Docker Startup ==='
echo '[1/4] DB schema...'
bunx prisma db push --accept-data-loss 2>/dev/null || npx prisma db push --accept-data-loss
echo '[2/4] Seeding 12 agents...'
bun run scripts/seed-nexus.ts 2>/dev/null || npx tsx scripts/seed-nexus.ts
echo '[3/4] WebSocket on 3003...'
cd mini-services/nexus-ws && bun run index.ts &
cd /app
echo '[4/4] NEXUS on 3000...'
exec node server.js
