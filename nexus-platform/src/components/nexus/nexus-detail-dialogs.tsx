'use client'

// Споделени диалогови прозорци с детайли:
// - DiscoveryDetailDialog  — пълна информация за едно откритие
// - AgentDetailDialog      — пълна информация за агент + неговите открития и анализи
// - AgencyDetailDialog     — агенти, групирани по научен домейн ("агенция")

import React, { useEffect, useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { useNexusStore } from '@/store/nexus-store'
import {
  Bot, Lightbulb, TrendingUp, ShieldAlert, Target, Wrench, Network,
  Play, Clock, Hash, ChevronRight, Atom, FlaskConical, Cog, Sigma, HeartPulse, Briefcase,
} from 'lucide-react'

// === Споделени константи ===

export const TYPE_COLORS: Record<string, string> = {
  scientific: '#10b981', engineering: '#06b6d4', business: '#f59e0b', hypothesis: '#a78bfa',
}

export const TYPE_LABELS: Record<string, string> = {
  scientific: 'Научно', engineering: 'Инженерно', business: 'Бизнес', hypothesis: 'Хипотеза',
}

export const STATUS_LABELS: Record<string, string> = {
  new: 'Ново', analyzing: 'Анализира се', validated: 'Валидирано', archived: 'Архивирано',
}

export const ROLE_LABELS: Record<string, string> = {
  researcher: 'Изследовател', analyst: 'Анализатор', innovator: 'Иноватор', strategist: 'Стратег',
}

export const ANALYSIS_TYPE_LABELS: Record<string, string> = {
  innovation: 'Innovation анализ', business: 'Business анализ', strategic: 'Strategic анализ', evolution: 'Evolution анализ',
}

export const DOMAIN_COLORS: Record<string, string> = {
  'Физика': '#10b981',
  'Химия': '#06b6d4',
  'Инженерство': '#f59e0b',
  'Математика': '#a78bfa',
  'Медицина': '#f472b6',
  'Бизнес': '#fb923c',
}

export const DOMAIN_ICONS: Record<string, React.ElementType> = {
  'Физика': Atom,
  'Химия': FlaskConical,
  'Инженерство': Cog,
  'Математика': Sigma,
  'Медицина': HeartPulse,
  'Бизнес': Briefcase,
}

export const DOMAIN_DESCRIPTIONS: Record<string, string> = {
  'Физика': 'Агенти, следящи физика и астрофизика — нови материали, енергийни решения и фундаментални открития.',
  'Химия': 'Агенти, следящи химия и биотехнологии — нови съединения и материални иновации.',
  'Инженерство': 'Агенти, преобразуващи научни открития в инженерни решения.',
  'Математика': 'Оптимизационни алгоритми и математични модели.',
  'Медицина': 'Клинични изпитвания и медицински изследвания.',
  'Бизнес': 'Пазарен потенциал, бизнес модели и стратегия.',
}

/** Връща агента, свързан с откритие (първият анализ с агент) */
export function getDiscoveryAgent(d: any): { id: string; name: string; domain: string } | null {
  const linked = d?.analyses?.find((a: any) => a.agent?.name)
  return linked?.agent ?? null
}

const PRIORITY_EXPLANATION =
  'Приоритет (0–100) се изчислява от Strategic Engine на база пазарен потенциал, възвръщаемост, осъществимост и риск. По-висок приоритет = по-обещаваща възможност.'

// === DiscoveryDetailDialog ===

export function DiscoveryDetailDialog({
  discovery,
  open,
  onOpenChange,
}: {
  discovery: any | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { setActiveView } = useNexusStore()

  if (!discovery) return null

  const agent = getDiscoveryAgent(discovery)
  const agentColor = agent ? DOMAIN_COLORS[agent.domain] || '#10b981' : '#10b981'
  const knowledgeCount = (() => {
    try {
      const ids = JSON.parse(discovery.knowledgeIds || '[]')
      return Array.isArray(ids) ? ids.length : 0
    } catch {
      return 0
    }
  })()

  const scores = [
    { label: 'Пазар', value: discovery.marketScore, icon: TrendingUp, color: '#10b981' },
    { label: 'Риск', value: discovery.riskScore, icon: ShieldAlert, color: '#f59e0b' },
    { label: 'Възвръщаемост', value: discovery.roiScore, icon: Target, color: '#06b6d4' },
    { label: 'Осъществимост', value: discovery.feasibility, icon: Wrench, color: '#a78bfa' },
  ]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-[#12141c] border-white/10 text-white max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-white flex items-start gap-2 pr-6">
            <Lightbulb className="h-5 w-5 shrink-0 mt-0.5" style={{ color: TYPE_COLORS[discovery.type] || '#10b981' }} />
            <span>{discovery.title}</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-white/40">
            AI-генерирано откритие от NEXUS Discovery Engine
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Тип, приоритет, дата */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-white/10 text-white/40">
              {TYPE_LABELS[discovery.type] || discovery.type}
            </Badge>
            <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-white/10 text-white/60">
              Приоритет: {discovery.priority}
            </Badge>
            {discovery.createdAt && (
              <span className="text-[10px] text-white/25">
                {new Date(discovery.createdAt).toLocaleString('bg-BG')}
              </span>
            )}
          </div>

          {/* Кой агент е открил */}
          <div className="p-3 rounded-lg bg-white/[0.03] border border-white/5 flex items-center gap-3">
            <div className="p-2 rounded-lg shrink-0" style={{ background: `${agentColor}15` }}>
              <Bot className="h-4 w-4" style={{ color: agentColor }} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] text-white/30">Открито от</p>
              {agent ? (
                <p className="text-sm font-medium text-white">
                  {agent.name} <span className="text-xs text-white/35">· {agent.domain}</span>
                </p>
              ) : (
                <p className="text-sm font-medium text-white/60">Системен иновационен анализ</p>
              )}
            </div>
          </div>

          {/* Пълно описание */}
          <div>
            <p className="text-[11px] font-medium text-white/50 mb-1">Описание</p>
            <p className="text-xs text-white/70 leading-relaxed">{discovery.description}</p>
          </div>

          {/* Оценки */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {scores.map((s) => (
              <div key={s.label} className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-white/40 flex items-center gap-1"><s.icon className="h-3 w-3" />{s.label}</span>
                  <span className="font-medium" style={{ color: s.color }}>{s.value ?? '—'}</span>
                </div>
                <Progress value={s.value ?? 0} className="h-1.5 bg-white/5" />
              </div>
            ))}
          </div>

          {/* AI Обосновка */}
          {discovery.reasoning && (
            <div className="p-3 rounded-lg bg-white/[0.03] border border-white/5">
              <p className="text-[11px] font-medium text-white/50 mb-1">AI Обосновка</p>
              <p className="text-xs text-white/60 leading-relaxed whitespace-pre-wrap">{discovery.reasoning}</p>
            </div>
          )}

          {/* Кръстосани домейни */}
          {discovery.crossDomains && (() => {
            try {
              const domains = JSON.parse(discovery.crossDomains)
              return Array.isArray(domains) && domains.length > 0 ? (
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] text-white/30">Свързани домейни:</span>
                  {domains.map((domain: string) => (
                    <Badge key={domain} variant="outline" className="text-[10px] px-1.5 py-0 border-white/10 text-white/40">{domain}</Badge>
                  ))}
                </div>
              ) : null
            } catch { return null }
          })()}

          {/* Свързани знания + Knowledge Graph */}
          <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-white/[0.03] border border-white/5">
            <div className="min-w-0">
              <p className="text-xs text-white/60">{knowledgeCount} свързани знания в графа</p>
              <p className="text-[10px] text-white/25 mt-0.5">{PRIORITY_EXPLANATION}</p>
            </div>
            <Button
              size="sm"
              variant="outline"
              className="shrink-0 bg-transparent border-white/10 text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10 gap-1.5"
              onClick={() => { onOpenChange(false); setActiveView('knowledge-graph') }}
            >
              <Network className="h-3.5 w-3.5" /> Knowledge Graph
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// === AgentDetailDialog ===

type AgentDetailData = {
  agent: any
  stats: { totalAnalyses: number; discoveriesCount: number; avgQuality: number | null }
  discoveries: any[]
  analyses: any[]
}

export function AgentDetailDialog({
  agentId,
  open,
  onOpenChange,
}: {
  agentId: string | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [data, setData] = useState<AgentDetailData | null>(null)
  const [loading, setLoading] = useState(false)
  const [selectedDiscovery, setSelectedDiscovery] = useState<any | null>(null)

  useEffect(() => {
    if (!open || !agentId) return
    let cancelled = false
    setLoading(true)
    setData(null)
    fetch(`/api/nexus/agents/${agentId}`)
      .then((res) => res.json())
      .then((json) => { if (!cancelled) setData(json) })
      .catch((e) => console.error('Failed to fetch agent details', e))
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [open, agentId])

  const handleClose = (o: boolean) => {
    if (!o) setSelectedDiscovery(null)
    onOpenChange(o)
  }

  const agent = data?.agent
  const color = agent ? DOMAIN_COLORS[agent.domain] || '#10b981' : '#10b981'

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="bg-[#12141c] border-white/10 text-white max-w-2xl max-h-[85vh] overflow-y-auto">
        {loading || !agent ? (
          <div className="space-y-3 py-4">
            <Skeleton className="h-16 w-full bg-white/5" />
            <Skeleton className="h-24 w-full bg-white/5" />
            <Skeleton className="h-32 w-full bg-white/5" />
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="text-lg font-bold text-white flex items-center gap-3 pr-6">
                <div className="p-2 rounded-lg shrink-0" style={{ background: `${color}15` }}>
                  <Bot className="h-5 w-5" style={{ color }} />
                </div>
                <div>
                  <span>{agent.name}</span>
                  <div className="flex items-center gap-1.5 mt-1">
                    <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-white/10" style={{ color }}>{agent.domain}</Badge>
                    <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-white/10 text-white/40">
                      {ROLE_LABELS[agent.role] || agent.role}
                    </Badge>
                    <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${agent.isActive ? 'border-emerald-500/30 text-emerald-400' : 'border-white/10 text-white/30'}`}>
                      {agent.isActive ? 'Активен' : 'Паузиран'}
                    </Badge>
                  </div>
                </div>
              </DialogTitle>
              <DialogDescription className="text-xs text-white/40">
                Детайлна информация за агента и неговите резултати
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              {/* Статистики */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { label: 'Изпълнения', value: agent.runCount, icon: Play },
                  { label: 'Анализи', value: data.stats.totalAnalyses, icon: Hash },
                  { label: 'Открития', value: data.stats.discoveriesCount, icon: Lightbulb },
                  { label: 'Средно качество', value: data.stats.avgQuality != null ? `${data.stats.avgQuality}%` : '—', icon: Target },
                ].map((s) => (
                  <div key={s.label} className="p-2.5 rounded-lg bg-white/[0.03] border border-white/5 text-center">
                    <s.icon className="h-3.5 w-3.5 mx-auto mb-1 text-white/30" />
                    <p className="text-sm font-bold text-white">{s.value}</p>
                    <p className="text-[10px] text-white/30">{s.label}</p>
                  </div>
                ))}
              </div>

              {/* Роля и задачи (пълен system prompt) */}
              <div>
                <p className="text-[11px] font-medium text-white/50 mb-1">Роля и задачи</p>
                <ScrollArea className="h-24 rounded-lg bg-white/[0.03] border border-white/5">
                  <p className="text-xs text-white/60 leading-relaxed p-3 whitespace-pre-wrap">{agent.systemPrompt}</p>
                </ScrollArea>
              </div>

              {/* Открития на агента */}
              <div>
                <p className="text-[11px] font-medium text-white/50 mb-1.5">
                  Открития на агента ({data.discoveries.length})
                </p>
                {data.discoveries.length ? (
                  <div className="space-y-1.5">
                    {data.discoveries.map((d: any) => (
                      <button
                        key={d.id}
                        onClick={() => setSelectedDiscovery(d)}
                        className="w-full flex items-center gap-2 p-2.5 rounded-lg bg-white/[0.02] border border-transparent hover:border-white/10 hover:bg-white/[0.04] transition-colors text-left"
                      >
                        <Lightbulb className="h-3.5 w-3.5 shrink-0" style={{ color: TYPE_COLORS[d.type] || '#10b981' }} />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium text-white truncate">{d.title}</p>
                          <p className="text-[10px] text-white/30">
                            {TYPE_LABELS[d.type] || d.type} · {STATUS_LABELS[d.status] || d.status}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-xs font-bold text-white">{d.priority}</p>
                          <p className="text-[9px] text-white/25">приоритет</p>
                        </div>
                        <ChevronRight className="h-3.5 w-3.5 text-white/20 shrink-0" />
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-white/25 p-2">Агентът все още няма открития.</p>
                )}
              </div>

              {/* Последни анализи */}
              <div>
                <p className="text-[11px] font-medium text-white/50 mb-1.5">
                  Последни анализи ({data.analyses.length})
                </p>
                {data.analyses.length ? (
                  <div className="space-y-1.5">
                    {data.analyses.slice(0, 5).map((a: any) => (
                      <div key={a.id} className="p-2.5 rounded-lg bg-white/[0.02] border border-white/5">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-white/10 text-white/40">
                            {ANALYSIS_TYPE_LABELS[a.type] || a.type}
                          </Badge>
                          <span className="text-[10px] text-white/25 flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {new Date(a.createdAt).toLocaleDateString('bg-BG')}
                            {a.quality != null && ` · качество ${Math.round(a.quality * 100)}%`}
                          </span>
                        </div>
                        <p className="text-xs text-white/50 line-clamp-2">{a.output}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-white/25 p-2">Агентът все още не е извършвал анализи.</p>
                )}
              </div>

              {agent.lastRunAt && (
                <p className="text-[10px] text-white/25 flex items-center gap-1">
                  <Clock className="h-3 w-3" /> Последно изпълнение: {new Date(agent.lastRunAt).toLocaleString('bg-BG')} · Модел: {agent.model}
                </p>
              )}
            </div>
          </>
        )}
      </DialogContent>

      {/* Вложен диалог: детайли за откритие на агента */}
      <DiscoveryDetailDialog
        discovery={selectedDiscovery}
        open={!!selectedDiscovery}
        onOpenChange={(o) => { if (!o) setSelectedDiscovery(null) }}
      />
    </Dialog>
  )
}

// === AgencyDetailDialog ===

export function AgencyDetailDialog({
  domain,
  agents,
  open,
  onOpenChange,
}: {
  domain: string | null
  agents: any[]
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null)

  const handleClose = (o: boolean) => {
    if (!o) setSelectedAgentId(null)
    onOpenChange(o)
  }

  if (!domain) return null

  const color = DOMAIN_COLORS[domain] || '#10b981'
  const DomainIcon = DOMAIN_ICONS[domain] || Bot
  const totalDiscoveries = agents.reduce((s, a) => s + (a.discoveriesCount || 0), 0)
  const totalRuns = agents.reduce((s, a) => s + (a.runCount || 0), 0)
  const activeCount = agents.filter((a) => a.isActive).length

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="bg-[#12141c] border-white/10 text-white max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-white flex items-center gap-3 pr-6">
            <div className="p-2 rounded-lg shrink-0" style={{ background: `${color}15` }}>
              <DomainIcon className="h-5 w-5" style={{ color }} />
            </div>
            <div>
              <span>Агенция „{domain}“</span>
              <p className="text-[11px] text-white/40 font-normal mt-0.5">
                {activeCount}/{agents.length} активни · {totalDiscoveries} открития · {totalRuns} изпълнения
              </p>
            </div>
          </DialogTitle>
          <DialogDescription className="text-xs text-white/40">
            {DOMAIN_DESCRIPTIONS[domain] || 'Специализирани AI агенти в тази научна област.'} Кликнете върху агент за пълни детайли.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-1.5">
          {agents.map((a) => (
            <button
              key={a.id}
              onClick={() => setSelectedAgentId(a.id)}
              className="w-full flex items-center gap-3 p-3 rounded-lg bg-white/[0.02] border border-transparent hover:border-white/10 hover:bg-white/[0.04] transition-colors text-left"
            >
              <div className="p-1.5 rounded-md shrink-0" style={{ background: `${color}15` }}>
                <Bot className="h-4 w-4" style={{ color }} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="text-xs font-medium text-white truncate">{a.name}</p>
                  {!a.isActive && (
                    <Badge variant="outline" className="text-[9px] px-1 py-0 border-white/10 text-white/30 shrink-0">пауза</Badge>
                  )}
                </div>
                <p className="text-[10px] text-white/30 mt-0.5">
                  {ROLE_LABELS[a.role] || a.role} · {a.runCount} изпълнения · {a.discoveriesCount || 0} открития
                </p>
              </div>
              <ChevronRight className="h-4 w-4 text-white/20 shrink-0" />
            </button>
          ))}
          {agents.length === 0 && (
            <p className="text-xs text-white/25 p-2 text-center">Няма агенти в тази агенция.</p>
          )}
        </div>
      </DialogContent>

      {/* Вложен диалог: детайли за агент */}
      <AgentDetailDialog
        agentId={selectedAgentId}
        open={!!selectedAgentId}
        onOpenChange={(o) => { if (!o) setSelectedAgentId(null) }}
      />
    </Dialog>
  )
}
