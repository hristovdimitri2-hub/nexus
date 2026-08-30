'use client'

import React, { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import {
  Lightbulb, Database, Bot, Brain, TrendingUp, Shield, Target,
  Zap, Activity, ArrowUpRight, Radio, ChevronRight, HelpCircle, X,
  Atom, FlaskConical, Cog, Sigma, HeartPulse, Briefcase, Network,
} from 'lucide-react'
import { useNexusStore, type NexusView } from '@/store/nexus-store'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip as RechartsTooltip, ResponsiveContainer, Cell,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
} from 'recharts'
import {
  DiscoveryDetailDialog, AgencyDetailDialog, getDiscoveryAgent,
} from '@/components/nexus/nexus-detail-dialogs'

type Stats = {
  totalDiscoveries: number
  totalKnowledge: number
  totalAgents: number
  totalAnalyses: number
  recentDiscoveries: any[]
  domainDistribution: { domain: string; _count: number }[]
  discoveryTypeBreakdown: { type: string; _count: number }[]
  engineStatus: Record<string, string>
  avgScores: { market: number; risk: number; roi: number; feasibility: number }
}

const TYPE_COLORS: Record<string, string> = {
  scientific: '#10b981',
  engineering: '#06b6d4',
  business: '#f59e0b',
  hypothesis: '#a78bfa',
}

const TYPE_LABELS: Record<string, string> = {
  scientific: 'Научно',
  engineering: 'Инженерно',
  business: 'Бизнес',
  hypothesis: 'Хипотеза',
}

const STATUS_COLORS: Record<string, string> = {
  new: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30',
  analyzing: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  validated: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  archived: 'bg-zinc-500/20 text-zinc-400 border-zinc-500/30',
}

const STATUS_LABELS: Record<string, string> = {
  new: 'Ново',
  analyzing: 'Анализира се',
  validated: 'Валидирано',
  archived: 'Архивирано',
}

const STAT_CARDS = [
  { key: 'totalDiscoveries' as const, label: 'Открития', icon: Lightbulb, color: 'text-emerald-400', bg: 'bg-emerald-500/10', view: 'discoveries' as NexusView, hint: 'Кликнете за всички открития' },
  { key: 'totalKnowledge' as const, label: 'Знания', icon: Database, color: 'text-cyan-400', bg: 'bg-cyan-500/10', view: 'knowledge' as NexusView, hint: 'Кликнете за базата знания' },
  { key: 'totalAgents' as const, label: 'AI Агенти', icon: Bot, color: 'text-amber-400', bg: 'bg-amber-500/10', view: 'agents' as NexusView, hint: 'Кликнете за агентите' },
  { key: 'totalAnalyses' as const, label: 'Анализи', icon: Brain, color: 'text-violet-400', bg: 'bg-violet-500/10', view: 'innovation' as NexusView, hint: 'Кликнете за Innovation Engine' },
]

// Как работи NEXUS — 7 стъпки (за онбординг панела)
const PIPELINE_STEPS: { step: number; label: string; desc: string; view: NexusView }[] = [
  { step: 1, label: 'Събиране на данни', desc: 'NEXUS сканира arXiv и PubMed за нови научни публикации и патенти.', view: 'knowledge' },
  { step: 2, label: 'База знания', desc: 'Публикациите се категоризират, оценяват по релевантност и се свързват в граф от знания.', view: 'knowledge-graph' },
  { step: 3, label: 'AI Агенти', desc: '12 специализирани агента — физика, химия, инженерство, математика, медицина, бизнес — анализират знанията.', view: 'agents' },
  { step: 4, label: 'Innovation Engine', desc: 'Кръстосано-домейн AI анализ генерира нови идеи и открития.', view: 'innovation' },
  { step: 5, label: 'Business Engine', desc: 'Всяко откритие получава оценка за пазарен потенциал, риск и възвръщаемост.', view: 'business' },
  { step: 6, label: 'Strategic Engine', desc: 'Откритията се приоритизират (0–100) — това са процентите, които виждате на таблото.', view: 'strategic' },
  { step: 7, label: 'Evolution Engine', desc: 'Системата самоусъвършенства AI промптовете от обратната връзка на потребителите.', view: 'evolution' },
]

// Мета информация за домейните ("агенции")
const DOMAIN_META: Record<string, { icon: React.ElementType; color: string }> = {
  'Физика': { icon: Atom, color: '#10b981' },
  'Химия': { icon: FlaskConical, color: '#06b6d4' },
  'Инженерство': { icon: Cog, color: '#f59e0b' },
  'Математика': { icon: Sigma, color: '#a78bfa' },
  'Медицина': { icon: HeartPulse, color: '#f472b6' },
  'Бизнес': { icon: Briefcase, color: '#fb923c' },
}

export function NexusOverview() {
  const { dashboardStats, setDashboardStats, isScanning, setScanning, setActiveView } = useNexusStore()
  const [loading, setLoading] = useState(true)
  const [agents, setAgents] = useState<any[]>([])
  const [selectedDiscovery, setSelectedDiscovery] = useState<any | null>(null)
  const [agencyDomain, setAgencyDomain] = useState<string | null>(null)
  const [showOnboarding, setShowOnboarding] = useState(false)

  useEffect(() => {
    try {
      if (localStorage.getItem('nexus-onboarding-dismissed') !== '1') setShowOnboarding(true)
    } catch {
      setShowOnboarding(true)
    }
  }, [])

  const fetchStats = async () => {
    try {
      const res = await fetch('/api/nexus/dashboard')
      const data = await res.json()
      setDashboardStats(data)
    } catch (e) {
      console.error('Failed to fetch dashboard stats', e)
    } finally {
      setLoading(false)
    }
  }

  const fetchAgents = async () => {
    try {
      const res = await fetch('/api/nexus/agents')
      const data = await res.json()
      setAgents(Array.isArray(data) ? data : [])
    } catch (e) {
      console.error('Failed to fetch agents', e)
    }
  }

  useEffect(() => { fetchStats(); fetchAgents() }, [])

  const dismissOnboarding = () => {
    setShowOnboarding(false)
    try { localStorage.setItem('nexus-onboarding-dismissed', '1') } catch {}
  }

  // Групиране на агентите по научен домейн ("агенции")
  const domainGroups = Object.entries(DOMAIN_META)
    .map(([domain, meta]) => {
      const list = agents.filter((a) => a.domain === domain)
      return {
        domain,
        ...meta,
        agents: list,
        total: list.length,
        active: list.filter((a) => a.isActive).length,
        discoveries: list.reduce((s, a) => s + (a.discoveriesCount || 0), 0),
        runs: list.reduce((s, a) => s + (a.runCount || 0), 0),
      }
    })
    .filter((g) => g.total > 0)

  const handleScan = async () => {
    setScanning(true)
    try {
      await fetch('/api/nexus/run-scan', { method: 'POST' })
      await Promise.all([fetchStats(), fetchAgents()])
    } catch (e) {
      console.error('Scan failed', e)
    } finally {
      setScanning(false)
    }
  }

  const radarData = dashboardStats ? [
    { subject: 'Пазар', value: dashboardStats.avgScores.market, fullMark: 100 },
    { subject: 'Възвръщаемост', value: dashboardStats.avgScores.roi, fullMark: 100 },
    { subject: 'Осъществимост', value: dashboardStats.avgScores.feasibility, fullMark: 100 },
    { subject: 'Приоритет', value: 82.8, fullMark: 100 },
    { subject: 'Нисък риск', value: 100 - dashboardStats.avgScores.risk, fullMark: 100 },
  ] : []

  return (
    <div className="space-y-5">
      {/* Онбординг: Как работи NEXUS */}
      {showOnboarding && (
        <Card className="bg-[#12141c] border-white/5">
          <CardHeader className="pb-1 pt-3 px-4">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-sm font-medium text-white/70 flex items-center gap-2">
                <Network className="h-4 w-4 text-emerald-400" />
                Как работи NEXUS — от научна публикация до бизнес възможност
              </CardTitle>
              <button
                onClick={dismissOnboarding}
                className="text-white/30 hover:text-white/60 transition-colors shrink-0"
                aria-label="Затвори"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="flex gap-2 overflow-x-auto pb-1">
              {PIPELINE_STEPS.map((s, i) => (
                <Tooltip key={s.step}>
                  <TooltipTrigger asChild>
                    <button
                      onClick={() => setActiveView(s.view)}
                      className="flex items-center gap-2 shrink-0 px-3 py-2 rounded-lg bg-white/[0.03] border border-white/5 hover:border-emerald-500/30 hover:bg-emerald-500/5 transition-colors text-left"
                    >
                      <span className="w-5 h-5 rounded-full bg-emerald-500/15 text-emerald-400 text-[10px] font-bold flex items-center justify-center shrink-0">
                        {s.step}
                      </span>
                      <span className="text-xs text-white/70 whitespace-nowrap">{s.label}</span>
                      {i < PIPELINE_STEPS.length - 1 && <ChevronRight className="h-3 w-3 text-white/20" />}
                    </button>
                  </TooltipTrigger>
                  <TooltipContent className="bg-[#1a1c26] border-white/10 text-white/80 text-xs max-w-[230px]">
                    <p>{s.desc}</p>
                  </TooltipContent>
                </Tooltip>
              ))}
            </div>
            <p className="text-[10px] text-white/25 mt-2">
              Кликнете върху всяка стъпка, за да я разгледате в детайл. Този панел може да бъде затворен.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-white">Обзор на системата</h2>
          <p className="text-sm text-white/40 mt-0.5">
            NEXUS Discovery Engine v{dashboardStats?.engineStatus?.engine_version || '0.2.0'} — AI Research Operating System
          </p>
        </div>
        <Button
          onClick={handleScan}
          disabled={isScanning}
          className="bg-emerald-600 hover:bg-emerald-500 text-white gap-2 self-start"
        >
          <Radio className={`h-4 w-4 ${isScanning ? 'animate-pulse' : ''}`} />
          {isScanning ? 'Сканиране...' : 'Ново сканиране'}
        </Button>
      </div>

      {/* Stat cards — кликабелни, водят към съответния раздел */}
      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="bg-[#12141c] border-white/5">
              <CardContent className="p-4"><Skeleton className="h-16 w-full bg-white/5" /></CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {STAT_CARDS.map((s) => (
            <Card
              key={s.key}
              onClick={() => setActiveView(s.view)}
              className="bg-[#12141c] border-white/5 hover:border-white/15 hover:bg-white/[0.02] transition-colors cursor-pointer group"
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs text-white/40 mb-1">{s.label}</p>
                    <p className="text-2xl font-bold text-white">{dashboardStats?.[s.key] ?? 0}</p>
                  </div>
                  <div className={`p-2 rounded-lg ${s.bg}`}>
                    <s.icon className={`h-4 w-4 ${s.color}`} />
                  </div>
                </div>
                <p className="text-[10px] text-white/25 mt-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  {s.hint} <ArrowUpRight className="h-3 w-3" />
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Агенции в действие — агентите, групирани по научен домейн */}
      <Card className="bg-[#12141c] border-white/5">
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-sm font-medium text-white/70 flex items-center gap-2">
            <Bot className="h-4 w-4 text-amber-400" />
            Агенции в действие
            <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-white/10 text-white/30">
              {agents.length} агенти
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-4">
          {!agents.length ? (
            <Skeleton className="h-20 w-full bg-white/5" />
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {domainGroups.map((g) => (
                <button
                  key={g.domain}
                  onClick={() => setAgencyDomain(g.domain)}
                  className="flex items-start gap-2.5 p-3 rounded-lg bg-white/[0.02] border border-white/5 hover:border-white/15 hover:bg-white/[0.04] transition-colors text-left"
                >
                  <div className="p-1.5 rounded-md shrink-0" style={{ background: `${g.color}15` }}>
                    <g.icon className="h-4 w-4" style={{ color: g.color }} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-white">{g.domain}</p>
                    <p className="text-[10px] text-white/35 mt-0.5">
                      {g.active}/{g.total} активни · {g.discoveries} открития
                    </p>
                    <p className="text-[10px] text-white/25">{g.runs} изпълнения</p>
                  </div>
                </button>
              ))}
            </div>
          )}
          <p className="text-[10px] text-white/25 mt-2">
            Всяка агенция групира AI агентите по научна област (физика, химия, инженерство и др.) — кликнете, за да видите кои агенти работят там и какво са открили.
          </p>
        </CardContent>
      </Card>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Domain distribution */}
        <Card className="bg-[#12141c] border-white/5">
          <CardHeader className="pb-2 pt-4 px-4">
            <CardTitle className="text-sm font-medium text-white/70 flex items-center gap-2">
              <Database className="h-4 w-4 text-cyan-400" />
              Знания по домейн
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            {dashboardStats?.domainDistribution?.length ? (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={dashboardStats.domainDistribution} layout="vertical">
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="domain" width={80} tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 12 }} />
                  <RechartsTooltip
                    contentStyle={{ background: '#1a1c26', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, fontSize: 12 }}
                    labelStyle={{ color: 'rgba(255,255,255,0.7)' }}
                  />
                  <Bar dataKey="_count" radius={[0, 4, 4, 0]}>
                    {dashboardStats.domainDistribution.map((_, i) => (
                      <Cell key={i} fill={['#10b981', '#06b6d4', '#f59e0b', '#a78bfa', '#f472b6', '#fb923c'][i % 6]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <Skeleton className="h-[200px] w-full bg-white/5" />
            )}
          </CardContent>
        </Card>

        {/* Radar - avg scores */}
        <Card className="bg-[#12141c] border-white/5">
          <CardHeader className="pb-2 pt-4 px-4">
            <CardTitle className="text-sm font-medium text-white/70 flex items-center gap-2">
              <Target className="h-4 w-4 text-amber-400" />
              Средни оценки на откритията
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            {radarData.length ? (
              <ResponsiveContainer width="100%" height={200}>
                <RadarChart data={radarData}>
                  <PolarGrid stroke="rgba(255,255,255,0.08)" />
                  <PolarAngleAxis dataKey="subject" tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 11 }} />
                  <PolarRadiusAxis angle={90} domain={[0, 100]} tick={false} axisLine={false} />
                  <Radar name="Резултати" dataKey="value" stroke="#10b981" fill="#10b981" fillOpacity={0.2} strokeWidth={2} />
                </RadarChart>
              </ResponsiveContainer>
            ) : (
              <Skeleton className="h-[200px] w-full bg-white/5" />
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent discoveries + Engine status */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Recent discoveries */}
        <Card className="bg-[#12141c] border-white/5 lg:col-span-2">
          <CardHeader className="pb-2 pt-4 px-4">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-sm font-medium text-white/70 flex items-center gap-2">
                <Zap className="h-4 w-4 text-emerald-400" />
                Последни открития
              </CardTitle>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setActiveView('discoveries')}
                className="text-xs text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10 -mr-2 h-7 gap-1"
              >
                Виж всички <ArrowUpRight className="h-3 w-3" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            {loading ? (
              <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16 w-full bg-white/5" />)}</div>
            ) : dashboardStats?.recentDiscoveries?.length ? (
              <div className="space-y-2">
                {dashboardStats.recentDiscoveries.map((d: any) => {
                  const agent = getDiscoveryAgent(d)
                  return (
                    <div
                      key={d.id}
                      onClick={() => setSelectedDiscovery(d)}
                      className="flex items-start gap-3 p-3 rounded-lg bg-white/[0.02] hover:bg-white/[0.04] border border-transparent hover:border-white/10 transition-colors cursor-pointer"
                    >
                      <div className="mt-0.5">
                        <Lightbulb className="h-4 w-4" style={{ color: TYPE_COLORS[d.type] || '#10b981' }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                          <p className="text-sm font-medium text-white truncate">{d.title}</p>
                          <Badge variant="outline" className={`text-[10px] px-1.5 py-0 shrink-0 ${STATUS_COLORS[d.status] || ''}`}>
                            {STATUS_LABELS[d.status] || d.status}
                          </Badge>
                          {agent && (
                            <Badge variant="outline" className="text-[10px] px-1.5 py-0 shrink-0 border-white/10 text-white/40">
                              от {agent.name}
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-white/35 line-clamp-1">{d.description}</p>
                      </div>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <div className="text-right shrink-0 cursor-help">
                            <p className="text-sm font-bold text-white flex items-center gap-0.5">
                              {d.priority} <HelpCircle className="h-3 w-3 text-white/20" />
                            </p>
                            <p className="text-[10px] text-white/30">приоритет</p>
                          </div>
                        </TooltipTrigger>
                        <TooltipContent className="bg-[#1a1c26] border-white/10 text-white/80 text-xs max-w-[230px]">
                          <p>Приоритет (0–100), изчислен от Strategic Engine на база пазар, възвръщаемост, осъществимост и риск. Кликнете върху откритието за пълни детайли.</p>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  )
                })}
              </div>
            ) : (
              <p className="text-sm text-white/30 text-center py-8">Няма открития все още</p>
            )}
          </CardContent>
        </Card>

        {/* 7 Engines status — кликабелни, водят към съответния модул */}
        <Card className="bg-[#12141c] border-white/5">
          <CardHeader className="pb-2 pt-4 px-4">
            <CardTitle className="text-sm font-medium text-white/70 flex items-center gap-2">
              <Activity className="h-4 w-4 text-violet-400" />
              Модули на двигателя
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="space-y-1">
              {[
                { name: '1. Събиране на данни', status: 'Активен', color: 'text-emerald-400', view: 'knowledge' as NexusView, desc: 'Автоматично извличане на публикации от arXiv и PubMed' },
                { name: '2. Обработка на знания', status: 'Активен', color: 'text-emerald-400', view: 'knowledge' as NexusView, desc: 'Категоризиране и оценяване на релевантност на знанията' },
                { name: '3. AI Агенти', status: `${dashboardStats?.totalAgents || 6} активни`, color: 'text-cyan-400', view: 'agents' as NexusView, desc: 'Специализирани агенти по научни области — физика, химия, инженерство и др.' },
                { name: '4. Innovation Engine', status: 'Готов', color: 'text-amber-400', view: 'innovation' as NexusView, desc: 'Кръстосано-домейн AI анализ, който генерира нови идеи и открития' },
                { name: '5. Business Engine', status: 'Готов', color: 'text-amber-400', view: 'business' as NexusView, desc: 'Оценка на пазарен потенциал, риск и възвръщаемост' },
                { name: '6. Strategic Engine', status: 'Готов', color: 'text-amber-400', view: 'strategic' as NexusView, desc: 'Приоритизация на откритията по множество критерии' },
                { name: '7. Evolution Engine', status: 'Пасивен', color: 'text-white/40', view: 'evolution' as NexusView, desc: 'Самоусъвършенстване на AI промптовете от обратна връзка' },
              ].map((engine) => (
                <Tooltip key={engine.name}>
                  <TooltipTrigger asChild>
                    <button
                      onClick={() => setActiveView(engine.view)}
                      className="w-full flex items-center justify-between py-1.5 px-1 -mx-1 rounded hover:bg-white/[0.03] transition-colors group/row"
                    >
                      <span className="text-xs text-white/60 group-hover/row:text-white/90 transition-colors">{engine.name}</span>
                      <span className="flex items-center gap-1.5">
                        <span className={`text-xs font-medium ${engine.color}`}>{engine.status}</span>
                        <ChevronRight className="h-3 w-3 text-white/20 group-hover/row:text-white/50 transition-colors" />
                      </span>
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="left" className="bg-[#1a1c26] border-white/10 text-white/80 text-xs max-w-[240px]">
                    <p>{engine.desc}</p>
                  </TooltipContent>
                </Tooltip>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Диалози с детайли */}
      <DiscoveryDetailDialog
        discovery={selectedDiscovery}
        open={!!selectedDiscovery}
        onOpenChange={(o) => { if (!o) setSelectedDiscovery(null) }}
      />
      <AgencyDetailDialog
        domain={agencyDomain}
        agents={agents.filter((a) => a.domain === agencyDomain)}
        open={!!agencyDomain}
        onOpenChange={(o) => { if (!o) setAgencyDomain(null) }}
      />
    </div>
  )
}
