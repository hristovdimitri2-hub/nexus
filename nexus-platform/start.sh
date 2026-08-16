#!/bin/bash
set -e

echo "=== NEXUS Discovery Engine — Starting ==="

# Check if bun is available
if command -v bun &> /dev/null; then
    PKG_MGR="bun"
elif command -v npm &> /dev/null; then
    PKG_MGR="npm"
    NODE_EXE="npx"
else
    echo "ERROR: Neither bun nor npm found. Please install Node.js or Bun."
    exit 1
fi

# Install dependencies
if [ "$PKG_MGR" = "bun" ]; then
    echo "[*] Installing dependencies with bun..."
    bun install
    echo "[*] Generating Prisma client..."
    bunx prisma generate
    echo "[*] Pushing database schema..."
    bunx prisma db push --accept-data-loss
else
    echo "[*] Installing dependencies with npm..."
    npm install
    echo "[*] Generating Prisma client..."
    npx prisma generate
    echo "[*] Pushing database schema..."
    npx prisma db push --accept-data-loss
fi

# Seed database (if empty or first run)
echo "[*] Seeding database (will skip if data exists)..."
if [ "$PKG_MGR" = "bun" ]; then
    bun run scripts/seed-nexus.ts 2>/dev/null || true
else
    npx tsx scripts/seed-nexus.ts 2>/dev/null || true
fi

# Create db directory if needed
mkdir -p db

# Start WebSocket server in background
echo "[*] Starting WebSocket server on port 3003..."
cd mini-services/nexus-ws
if [ "$PKG_MGR" = "bun" ]; then
    bun install
    bun run index.ts &
else
    npm install
    npx tsx index.ts &
fi
cd "../.."

# Wait for WS to start
sleep 2

# Start Next.js dev server
echo "[*] Starting NEXUS Discovery Engine on http://localhost:3000"
echo "    Demo credentials: nexus@demo.bg / nexus2025"
echo "    Press Ctrl+C to stop."
echo ""
if [ "$PKG_MGR" = "bun" ]; then
    bun run dev
else
    npm run dev
fi
