'use client'

import React, { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Lightbulb, Database, Bot, Brain, TrendingUp, Shield, Target,
  Zap, Activity, ArrowUpRight, Radio,
} from 'lucide-react'
import { useNexusStore } from '@/store/nexus-store'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
} from 'recharts'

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
  { key: 'totalDiscoveries' as const, label: 'Открития', icon: Lightbulb, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
  { key: 'totalKnowledge' as const, label: 'Знания', icon: Database, color: 'text-cyan-400', bg: 'bg-cyan-500/10' },
  { key: 'totalAgents' as const, label: 'AI Агенти', icon: Bot, color: 'text-amber-400', bg: 'bg-amber-500/10' },
  { key: 'totalAnalyses' as const, label: 'Анализи', icon: Brain, color: 'text-violet-400', bg: 'bg-violet-500/10' },
]

export function NexusOverview() {
  const { dashboardStats, setDashboardStats, isScanning, setScanning } = useNexusStore()
  const [loading, setLoading] = useState(true)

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

  useEffect(() => { fetchStats() }, [])

  const handleScan = async () => {
    setScanning(true)
    try {
      const res = await fetch('/api/nexus/run-scan', { method: 'POST' })
      const data = await res.json()
      await fetchStats()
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

      {/* Stat cards */}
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
            <Card key={s.key} className="bg-[#12141c] border-white/5 hover:border-white/10 transition-colors">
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
              </CardContent>
            </Card>
          ))}
        </div>
      )}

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
                  <Tooltip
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
            <CardTitle className="text-sm font-medium text-white/70 flex items-center gap-2">
              <Zap className="h-4 w-4 text-emerald-400" />
              Последни открития
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            {loading ? (
              <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16 w-full bg-white/5" />)}</div>
            ) : dashboardStats?.recentDiscoveries?.length ? (
              <div className="space-y-2">
                {dashboardStats.recentDiscoveries.map((d: any) => (
                  <div key={d.id} className="flex items-start gap-3 p-3 rounded-lg bg-white/[0.02] hover:bg-white/[0.04] transition-colors">
                    <div className="mt-0.5">
                      <Lightbulb className={`h-4 w-4 ${TYPE_COLORS[d.type] || '#10b981'}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <p className="text-sm font-medium text-white truncate">{d.title}</p>
                        <Badge variant="outline" className={`text-[10px] px-1.5 py-0 shrink-0 ${STATUS_COLORS[d.status] || ''}`}>
                          {STATUS_LABELS[d.status] || d.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-white/35 line-clamp-1">{d.description}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold text-white">{d.priority}</p>
                      <p className="text-[10px] text-white/30">приоритет</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-white/30 text-center py-8">Няма открития все още</p>
            )}
          </CardContent>
        </Card>

        {/* 7 Engines status */}
        <Card className="bg-[#12141c] border-white/5">
          <CardHeader className="pb-2 pt-4 px-4">
            <CardTitle className="text-sm font-medium text-white/70 flex items-center gap-2">
              <Activity className="h-4 w-4 text-violet-400" />
              Модули на двигателя
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="space-y-2">
              {[
                { name: '1. Събиране на данни', status: 'Активен', color: 'text-emerald-400' },
                { name: '2. Обработка на знания', status: 'Активен', color: 'text-emerald-400' },
                { name: '3. AI Агенти', status: `${dashboardStats?.totalAgents || 6} активни`, color: 'text-cyan-400' },
                { name: '4. Innovation Engine', status: 'Готов', color: 'text-amber-400' },
                { name: '5. Business Engine', status: 'Готов', color: 'text-amber-400' },
                { name: '6. Strategic Engine', status: 'Готов', color: 'text-amber-400' },
                { name: '7. Evolution Engine', status: 'Пасивен', color: 'text-white/40' },
              ].map((engine) => (
                <div key={engine.name} className="flex items-center justify-between py-1.5">
                  <span className="text-xs text-white/60">{engine.name}</span>
                  <span className={`text-xs font-medium ${engine.color}`}>{engine.status}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
