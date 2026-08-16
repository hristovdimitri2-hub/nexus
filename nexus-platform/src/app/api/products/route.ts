import { NextResponse } from 'next/server'

/**
 * GET /api/products
 * Връща публичния каталог от всички NEXUS услуги с цени в USDC.
 */
export async function GET() {
  const services = [
    {
      id: '1',
      name: 'NEXUS Discoveries',
      slug: 'nexus-discoveries',
      description: 'AI-генерирани научни и инженерни открития с приоритизиране по пазарен потенциал.',
      category: 'Research',
      priceUsdc: 49,
      features: ['AI открития', 'Knowledge Graph', 'Приоритизиране', 'Cross-domain анализ'],
      popular: true,
    },
    {
      id: '2',
      name: 'Knowledge Graph Builder',
      slug: 'knowledge-graph',
      description: 'Автоматично изграждане на граф на знанията от публикации, патенти и доклади.',
      category: 'Research',
      priceUsdc: 39,
      features: ['Граф визуализация', 'Semantic links', 'Експорт JSON/GraphML'],
      popular: false,
    },
    {
      id: '3',
      name: 'Strategic Engine',
      slug: 'strategic-engine',
      description: 'Стратегически анализ на открития с ROI, риск и осъществимост.',
      category: 'Strategy',
      priceUsdc: 59,
      features: ['ROI анализ', 'Risk assessment', 'Feasibility score', 'Market sizing'],
      popular: false,
    },
    {
      id: '4',
      name: 'Business Engine',
      slug: 'business-engine',
      description: 'Бизнес моделиране и валидация на иновации чрез AI агенти.',
      category: 'Business',
      priceUsdc: 69,
      features: ['Business model canvas', 'Revenue streams', 'Competitor analysis'],
      popular: false,
    },
    {
      id: '5',
      name: 'Innovation Engine',
      slug: 'innovation-engine',
      description: 'Генериране на нови иновационни идеи чрез комбинаторика на знания.',
      category: 'Innovation',
      priceUsdc: 79,
      features: ['Idea generation', 'TRIZ методи', 'Cross-pollination', 'Patent search'],
      popular: false,
    },
    {
      id: '6',
      name: 'Evolution Tracker',
      slug: 'evolution-tracker',
      description: 'Проследяване на еволюцията на технологии и научни области във времето.',
      category: 'Research',
      priceUsdc: 45,
      features: ['Tech timelines', 'Trend analysis', 'Forecasting', 'Evolution graphs'],
      popular: false,
    },
    {
      id: '7',
      name: 'Multi-Agent Orchestration',
      slug: 'multi-agent',
      description: 'Оркестрация на множество AI агенти за паралелни изследвания.',
      category: 'Agents',
      priceUsdc: 99,
      features: ['Parallel agents', 'Domain experts', 'Collaborative reasoning', 'Auto-routing'],
      popular: true,
    },
    {
      id: '8',
      name: 'NEXUS API Access',
      slug: 'api-access',
      description: 'Пълен REST API достъп до всички NEXUS двигатели и данни.',
      category: 'Developer',
      priceUsdc: 129,
      features: ['REST API', 'WebSocket stream', 'Rate limit 10k/день', 'API ключове'],
      popular: false,
    },
    {
      id: '9',
      name: 'Custom Research Report',
      slug: 'custom-report',
      description: 'Персонализиран изследователски доклад по ваша тема от AI агенти.',
      category: 'Research',
      priceUsdc: 199,
      features: ['Custom topic', '50+ източника', 'PDF + Notion', '1 седмица доставка'],
      popular: false,
    },
  ]

  return NextResponse.json(services)
}