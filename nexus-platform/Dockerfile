# === NEXUS Discovery Engine - Multi-stage Dockerfile ===

# Stage 1: Dependencies
FROM node:20-slim AS deps
WORKDIR /app

# Install bun for faster builds
RUN npm install -g bun

COPY package.json bun.lock* package-lock.json* ./
COPY prisma ./prisma/
RUN bun install --frozen-lockfile || npm install
RUN bunx prisma generate || npx prisma generate

# Stage 2: Build
FROM node:20-slim AS builder
WORKDIR /app
RUN npm install -g bun

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Build Next.js standalone
RUN bun run build || npm run build

# Stage 3: WebSocket server deps
FROM node:20-slim AS ws-deps
WORKDIR /ws
RUN npm install -g bun
COPY mini-services/nexus-ws/package.json mini-services/nexus-ws/bun.lock* ./
RUN bun install || npm install

# Stage 4: Production
FROM node:20-slim AS production
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV WS_PORT=3003
ENV DATABASE_URL="file:./db/nexus.db"

# Install bun runtime
RUN npm install -g bun

# Copy standalone Next.js build
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public

# Copy Prisma files
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma

# Copy scripts
COPY --from=builder /app/scripts ./scripts

# Copy WebSocket server
COPY --from=ws-deps /ws/node_modules ./mini-services/nexus-ws/node_modules
COPY mini-services/nexus-ws/index.ts ./mini-services/nexus-ws/index.ts
COPY mini-services/nexus-ws/package.json ./mini-services/nexus-ws/package.json

# Create db directory
RUN mkdir -p db logs

# Copy start script
COPY docker-start.sh ./
RUN chmod +x docker-start.sh

EXPOSE 3000 3003

CMD ["./docker-start.sh"]
