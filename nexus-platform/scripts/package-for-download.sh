#!/bin/bash
set -e

BASE_DIR="/home/z/my-project"
OUT_DIR="$BASE_DIR/download/nexus-platform"

echo "=== NEXUS Discovery Engine — Packaging for Download ==="

# Clean old output
rm -rf "$OUT_DIR"
mkdir -p "$OUT_DIR"

# 1. Copy source code
echo "[1/6] Copying source code..."
cp -r "$BASE_DIR/src" "$OUT_DIR/src"
cp -r "$BASE_DIR/public" "$OUT_DIR/public"
cp -r "$BASE_DIR/prisma" "$OUT_DIR/prisma"
cp -r "$BASE_DIR/mini-services" "$OUT_DIR/mini-services"
cp -r "$BASE_DIR/scripts" "$OUT_DIR/scripts"

# 2. Copy config files
echo "[2/6] Copying configuration files..."
cp "$BASE_DIR/package.json" "$OUT_DIR/package.json"
cp "$BASE_DIR/bun.lock" "$OUT_DIR/bun.lock"
cp "$BASE_DIR/next.config.ts" "$OUT_DIR/next.config.ts"
cp "$BASE_DIR/tsconfig.json" "$OUT_DIR/tsconfig.json"
cp "$BASE_DIR/postcss.config.mjs" "$OUT_DIR/postcss.config.mjs"
cp "$BASE_DIR/tailwind.config.ts" "$OUT_DIR/tailwind.config.ts"
cp "$BASE_DIR/components.json" "$OUT_DIR/components.json"
cp "$BASE_DIR/eslint.config.mjs" "$OUT_DIR/eslint.config.mjs"

# 3. Create .env.example
echo "[3/6] Creating .env.example..."
cat > "$OUT_DIR/.env.example" << 'EOF'
DATABASE_URL=file:./db/custom.db
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=nexus-discovery-engine-secret-key-2025
WS_EMIT_URL=http://localhost:3003/api/emit
EOF

# 4. Copy database
echo "[4/6] Copying database..."
mkdir -p "$OUT_DIR/db"
cp "$BASE_DIR/db/custom.db" "$OUT_DIR/db/custom.db"

# 5. Create start scripts
echo "[5/6] Creating start scripts..."

# Linux/Mac start script
cat > "$OUT_DIR/start.sh" << 'STARTEOF'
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
STARTEOF
chmod +x "$OUT_DIR/start.sh"

# Windows start script
cat > "$OUT_DIR/start.bat" << 'BATEOF'
@echo off
echo === NEXUS Discovery Engine — Starting ===

where bun >nul 2>nul
if %errorlevel%==0 (
    set PKG=bun
    set RUN=bunx
) else (
    set PKG=npm
    set RUN=npx
    where npm >nul 2>nul
    if %errorlevel% neq 0 (
        echo ERROR: Neither bun nor npm found. Please install Node.js or Bun.
        exit /b 1
    )
)

echo [*] Installing dependencies...
%PKG% install

echo [*] Generating Prisma client...
%RUN% prisma generate

echo [*] Pushing database schema...
%RUN% prisma db push --accept-data-loss

echo [*] Seeding database...
if "%PKG%"=="bun" (
    bun run scripts/seed-nexus.ts 2>nul
) else (
    npx tsx scripts/seed-nexus.ts 2>nul
)

if not exist db mkdir db

echo [*] Starting WebSocket server on port 3003...
cd mini-services\nexus-ws
%PKG% install
start /b %PKG% run index.ts
cd ..\..

timeout /t 2 /nobreak >nul

echo [*] Starting NEXUS Discovery Engine on http://localhost:3000
echo     Demo credentials: nexus@demo.bg / nexus2025
echo.
if "%PKG%"=="bun" (
    bun run dev
) else (
    npm run dev
)
BATEOF

# 6. Create README
echo "[6/6] Creating README..."
cat > "$OUT_DIR/README.md" << 'READMEEOF'
# NEXUS Discovery Engine — AI Research Operating System

NEXUS е платформа за непрекъснато наблюдение на научни публикации, патенти и технически доклади,
чрез специализирани AI агенти които идентифицират нови научни, инженерни и бизнес възможности.

## Системни изисквания

- **Node.js** 18+ или **Bun** 1.0+
- 4 GB RAM (препоръчително 8 GB)
- 500 MB свободно дисково пространство
- Интернет връзка (за arXiv/PubMed интеграция и AI анализ)

## Бърз старт

### Linux / macOS

```bash
# 1. Разархивирайте и влезте в директорията
cd nexus-platform

# 2. Копирайте конфигурацията
cp .env.example .env

# 3. Стартирайте (инсталира зависимости, база данни и стартира сървъра)
chmod +x start.sh
./start.sh
```

### Windows

```cmd
cd nexus-platform
copy .env.example .env
start.bat
```

### Ръчно стартиране

```bash
# Инсталиране на зависимости
bun install  # или: npm install

# Генериране на Prisma клиент
bunx prisma generate  # или: npx prisma generate

# Инициализация на базата данни
bunx prisma db push --accept-data-loss  # или: npx prisma db push --accept-data-loss

# Зареждане на демонстрационни данни
bun run scripts/seed-nexus.ts  # или: npx tsx scripts/seed-nexus.ts

# Стартиране на WebSocket сървъра (в отделен терминал)
cd mini-services/nexus-ws && bun install && bun run index.ts

# Стартиране на главното приложение (в друг терминал)
bun run dev  # или: npm run dev
```

## Демо акаунт

| Поле    | Стойност          |
|---------|-------------------|
| Имейл   | nexus@demo.bg    |
| Парола  | nexus2025         |

Можете да създадете нов акаунт чрез страницата за регистрация.

## 7 Модула на NEXUS

| # | Модул                  | Описание                                                   |
|---|------------------------|------------------------------------------------------------|
| 1 | Събиране на данни      | arXiv и PubMed API интеграция за извличане на публикации   |
| 2 | Обработка на знания   | Автоматично категоризиране и оценяване на релевантност    |
| 3 | AI Агенти             | 6+ специализирани агента по научни домейни                |
| 4 | Innovation Engine     | AI-базиран кръстосано-домейн анализ за нови идеи          |
| 5 | Business Engine       | Оценка на пазарен потенциал, риск и възвръщаемост         |
| 6 | Strategic Engine      | Приоритизация на откритията по множество критерии          |
| 7 | Evolution Engine      | Автоматично самоусъвършенстване на AI промптове           |

## Ключови функции

### WebSocket известия в реално време
Системата има Socket.IO сървър (порт 3003), който изпраща известия при:
- Ново сканиране
- Създадено откритие
- Завършен анализ
- Извлечени външни знания
- Завършена еволюция

### arXiv / PubMed интеграция
Директно търсене и извличане на научни публикации от:
- **arXiv.org** — физика, математика, компютърни науки, биология
- **PubMed** — биомедицински и житейски науки

Резултатите автоматично се записват в базата данни и се свързват в графа на знанията.

### Knowledge Graph
Интерактивна визуализация на връзките между знания и открития:
- Възли за знания (оцветени по домейн) и открития
- Връзки: свързан, подкрепя, противоречи, разширява
- Филтриране по домейн и търсене

### Evolution Engine
AI-базирано самоусъвършенстване:
- Анализ на качеството на предишни анализи
- Автоматично подобряване на промптовете на агентите
- Обратна връзка от потребителя (thumbs up/down + текст)
- Автоматична еволюция при натрупване на анализи

### Потребителски акаунти
- Регистрация и вход с парола
- Сесийно управление с бисквитки
- Роли: admin, operator, viewer

## Технологии

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, shadcn/ui
- **State**: Zustand
- **Charts**: Recharts
- **Database**: SQLite + Prisma ORM
- **Realtime**: Socket.IO
- **AI**: z-ai-web-dev-sdk (LLM)
- **Markdown**: react-markdown

## Структура на проекта

```
nexus-platform/
├── src/
│   ├── app/
│   │   ├── page.tsx              # Главна страница
│   │   ├── layout.tsx            # Root layout
│   │   ├── login/page.tsx        # Страница за вход
│   │   ├── register/page.tsx     # Страница за регистрация
│   │   └── api/
│   │       ├── auth/login/       # Аутентикация API
│   │       └── nexus/
│   │           ├── dashboard/    # Статистики
│   │           ├── discoveries/  # Открития CRUD
│   │           ├── knowledge/    # Знания CRUD
│   │           ├── agents/       # AI Агенти CRUD
│   │           ├── analyze/      # AI анализ
│   │           ├── run-scan/     # Сканиращ цикъл
│   │           ├── fetch-external/ # arXiv/PubMed
│   │           ├── evolution/    # Evolution Engine
│   │           ├── feedback/     # Обратна връзка
│   │           └── knowledge-graph/ # Граф данни
│   ├── components/nexus/         # NEXUS компоненти
│   ├── hooks/                    # React hooks
│   ├── store/                    # Zustand store
│   └── lib/                      # Помощни модули
├── mini-services/
│   └── nexus-ws/                 # WebSocket сървър
├── prisma/
│   └── schema.prisma             # База данни схема
├── scripts/
│   └── seed-nexus.ts             # Демонстрационни данни
├── db/                           # SQLite база данни
├── .env.example                  # Конфигурация
├── start.sh                      # Linux/Mac старт
├── start.bat                     # Windows старт
└── README.md
```

## Лиценз

NEXUS Discovery Engine — Частен проект. Всички права запазени.
READMEEOF

# 7. Create ZIP archive
echo "[7/7] Creating ZIP archive..."
cd "$BASE_DIR/download"
rm -f nexus-discovery-engine.zip
zip -r nexus-discovery-engine.zip nexus-platform/ \
    -x "nexus-platform/node_modules/*" \
    -x "nexus-platform/.next/*" \
    -x "nexus-platform/mini-services/nexus-ws/node_modules/*"

echo ""
echo "=== Packaging Complete ==="
echo "Output: $BASE_DIR/download/nexus-discovery-engine.zip"
echo "Size: $(du -sh $BASE_DIR/download/nexus-discovery-engine.zip | cut -f1)"
echo ""
echo "To run locally:"
echo "  1. Unzip the archive"
echo "  2. cd nexus-platform"
echo "  3. cp .env.example .env"
echo "  4. ./start.sh  (Linux/Mac)  or  start.bat  (Windows)"
echo "  5. Open http://localhost:3000"
echo "  6. Login: nexus@demo.bg / nexus2025"
