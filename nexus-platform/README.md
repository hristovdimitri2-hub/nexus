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
