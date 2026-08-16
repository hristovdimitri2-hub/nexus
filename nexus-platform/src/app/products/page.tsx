'use client'

import React, { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Lock, Zap, Check, ArrowRight } from 'lucide-react'

type Service = {
  id: string
  name: string
  slug: string
  description: string
  category: string
  priceUsdc: number
  features: string[]
  popular?: boolean
}

const FALLBACK_SERVICES: Service[] = [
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
  },
  {
    id: '3',
    name: 'Strategic Engine',
    slug: 'strategic-engine',
    description: 'Стратегически анализ на открития с ROI, риск и осъществимост.',
    category: 'Strategy',
    priceUsdc: 59,
    features: ['ROI анализ', 'Risk assessment', 'Feasibility score', 'Market sizing'],
  },
  {
    id: '4',
    name: 'Business Engine',
    slug: 'business-engine',
    description: 'Бизнес моделиране и валидация на иновации чрез AI агенти.',
    category: 'Business',
    priceUsdc: 69,
    features: ['Business model canvas', 'Revenue streams', 'Competitor analysis'],
  },
  {
    id: '5',
    name: 'Innovation Engine',
    slug: 'innovation-engine',
    description: 'Генериране на нови иновационни идеи чрез комбинаторика на знания.',
    category: 'Innovation',
    priceUsdc: 79,
    features: ['Idea generation', 'TRIZ методи', 'Cross-pollination', 'Patent search'],
  },
  {
    id: '6',
    name: 'Evolution Tracker',
    slug: 'evolution-tracker',
    description: 'Проследяване на еволюцията на технологии и научни области във времето.',
    category: 'Research',
    priceUsdc: 45,
    features: ['Tech timelines', 'Trend analysis', 'Forecasting', 'Evolution graphs'],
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
  },
  {
    id: '9',
    name: 'Custom Research Report',
    slug: 'custom-report',
    description: 'Персонализиран изследователски доклад по ваша тема от AI агенти.',
    category: 'Research',
    priceUsdc: 199,
    features: ['Custom topic', '50+ източника', 'PDF + Notion', '1 седмица доставка'],
  },
]

export default function ProductsPage() {
  const [services, setServices] = useState<Service[]>(FALLBACK_SERVICES)
  const [loading, setLoading] = useState(true)
  const [unlocking, setUnlocking] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/products')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) setServices(data)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const handleX402Pay = async (service: Service) => {
    setUnlocking(service.id)
    try {
      const res = await fetch('/api/x402/pay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ serviceId: service.id, amount: service.priceUsdc, currency: 'USDC' }),
      })
      const data = await res.json()
      if (data.paymentUrl) {
        window.open(data.paymentUrl, '_blank')
      } else if (data.unlocked) {
        alert(`✅ ${service.name} отключен!`)
      }
    } catch (e) {
      console.error(e)
    } finally {
      setUnlocking(null)
    }
  }

  return (
    <div className="min-h-screen bg-[#0a0b10] text-white">
      {/* Hero */}
      <div className="border-b border-white/5 bg-gradient-to-b from-emerald-950/20 to-transparent">
        <div className="max-w-6xl mx-auto px-4 md:px-6 py-16 text-center">
          <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 mb-4">
            x402 Protocol Enabled
          </Badge>
          <h1 className="text-4xl md:text-5xl font-bold mb-4 bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
            NEXUS Intelligence Catalog
          </h1>
          <p className="text-lg text-white/50 max-w-2xl mx-auto">
            AI Research Operating System. Платете в USDC, отключете незабавно.
          </p>
        </div>
      </div>

      {/* Services grid */}
      <div className="max-w-6xl mx-auto px-4 md:px-6 py-12">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-64 w-full bg-white/5 rounded-xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {services.map((s) => (
              <Card
                key={s.id}
                className={`relative bg-[#12141c] border-white/5 hover:border-emerald-500/30 transition-all ${
                  s.popular ? 'ring-1 ring-emerald-500/20' : ''
                }`}
              >
                {s.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <Badge className="bg-emerald-500 text-black text-xs font-bold">POPULAR</Badge>
                  </div>
                )}
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <Badge variant="outline" className="text-[10px] border-white/10 text-white/40">
                      {s.category}
                    </Badge>
                    <div className="flex items-center gap-1 text-emerald-400">
                      <Zap className="h-3.5 w-3.5" />
                      <span className="text-xs font-medium">x402</span>
                    </div>
                  </div>
                  <CardTitle className="text-lg text-white mt-2">{s.name}</CardTitle>
                  <p className="text-sm text-white/40 mt-1">{s.description}</p>
                </CardHeader>
                <CardContent>
                  <div className="flex items-baseline gap-1 mb-4">
                    <span className="text-3xl font-bold text-white">${s.priceUsdc}</span>
                    <span className="text-sm text-white/40">USDC</span>
                  </div>
                  <ul className="space-y-2 mb-5">
                    {s.features.map((f, i) => (
                      <li key={i} className="flex items-center gap-2 text-xs text-white/50">
                        <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <Button
                    onClick={() => handleX402Pay(s)}
                    disabled={unlocking === s.id}
                    className="w-full bg-emerald-600 hover:bg-emerald-500 text-white gap-2"
                  >
                    {unlocking === s.id ? (
                      <>
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                        Обработка...
                      </>
                    ) : (
                      <>
                        <Lock className="h-4 w-4" />
                        Отключи с USDC
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="border-t border-white/5 py-8 text-center text-sm text-white/30">
        <p>NEXUS Discovery Engine &copy; 2026 — Powered by x402 Protocol & Kristo Intelligence</p>
      </footer>
    </div>
  )
}