'use client'

import React, { useEffect, useState, useRef } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import {
  Dna, Play, CheckCircle2, AlertTriangle, Clock, Loader2,
  BarChart3, TrendingUp, Brain, RefreshCw, ThumbsUp, ThumbsDown,
  Send, RotateCcw, Zap,
} from 'lucide-react'
import ReactMarkdown from 'react-markdown'

interface EvolutionStats {
  avgQualityByType: Record<string, number>
  totalAnalyses: number
  analysesWithFeedback: number
  agents: Array<{ id: string; name: string; domain: string; role: string; runCount: number; systemPrompt: string }>
  recentAnalyses: Array<{ id: string; type: string; quality: number; createdAt: string; output: string; hasFeedback: boolean; feedback: string | null }>
  evolutionHistory: Array<{ id: string; type: string; quality: number; createdAt: string; output: string }>
}

interface EvolveResult {
  evolvedAgents: number
  improvements: Array<{ agentName: string; changes: string[] }>
}

const TYPE_LABELS: Record<string, string> = {
  innovation: 'Иновационен',
  business: 'Бизнес',
  strategic: 'Стратегически',
  evolution: 'Еволюция',
}
const TYPE_COLORS: Record<string, string> = {
  innovation: '#f59e0b',
  business: '#10b981',
  strategic: '#06b6d4',
  evolution: '#a78bfa',
}

export function NexusEvolution() {
  const [stats, setStats] = useState<EvolutionStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [evolving, setEvolving] = useState(false)
  const [evolveResult, setEvolveResult] = useState<EvolveResult | null>(null)
  const [selectedAgent, setSelectedAgent] = useState<string | null>(null)
  const [autoEvolve, setAutoEvolve] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [resetMsg, setResetMsg] = useState<string | null>(null)

  // Feedback state
  const [feedbackText, setFeedbackText] = useState<Record<string, string>>({})
  const [submittingFeedback, setSubmittingFeedback] = useState<Record<string, boolean>>({})

  const autoEvolveRef = useRef(autoEvolve)
  autoEvolveRef.current = autoEvolve
  const totalAnalysesRef = useRef(0)

  const fetchStats = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/nexus/evolution', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'analyze' }),
      })
      const data = await res.json()
      setStats(data)
      totalAnalysesRef.current = data.totalAnalyses
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  useEffect(() => { fetchStats() }, [])

  // Auto-evolve: trigger when totalAnalyses % 5 === 0
  useEffect(() => {
    if (autoEvolveRef.current && stats && stats.totalAnalyses > 0 && stats.totalAnalyses % 5 === 0 && !evolving) {
      handleEvolve()
    }
  }, [stats?.totalAnalyses])

  const handleEvolve = async () => {
    setEvolving(true)
    setEvolveResult(null)
    try {
      const res = await fetch('/api/nexus/evolution', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'evolve' }),
      })
      const data = await res.json()
      setEvolveResult(data)
      await fetchStats()
    } catch (e) { console.error(e) }
    finally { setEvolving(false) }
  }

  const handleResetPrompts = async () => {
    setResetting(true)
    setResetMsg(null)
    try {
      const res = await fetch('/api/nexus/evolution', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'reset-prompts' }),
      })
      const data = await res.json()
      setResetMsg(data.message || `Върнати са ${data.resetCount} промпта.`)
      await fetchStats()
    } catch (e: any) {
      setResetMsg(`Грешка: ${e.message}`)
    }
    finally { setResetting(false) }
  }

  const handleSubmitFeedback = async (analysisId: string) => {
    const text = feedbackText[analysisId]?.trim()
    if (!text) return
    setSubmittingFeedback(prev => ({ ...prev, [analysisId]: true }))
    try {
      await fetch('/api/nexus/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ analysisId, feedback: text }),
      })
      setFeedbackText(prev => ({ ...prev, [analysisId]: '' }))
      await fetchStats()
    } catch (e) { console.error(e) }
    finally { setSubmittingFeedback(prev => ({ ...prev, [analysisId]: false })) }
  }

  const handleThumbClick = async (analysisId: string, isUp: boolean) => {
    setSubmittingFeedback(prev => ({ ...prev, [analysisId]: true }))
    try {
      await fetch('/api/nexus/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ analysisId, quality: isUp ? 0.9 : 0.3, feedback: isUp ? 'Положителна оценка (thumbs up)' : 'Отрицателна оценка (thumbs down)' }),
      })
      await fetchStats()
    } catch (e) { console.error(e) }
    finally { setSubmittingFeedback(prev => ({ ...prev, [analysisId]: false })) }
  }

  const overallQuality = stats
    ? Object.values(stats.avgQualityByType).reduce((a, b) => a + b, 0) /
      Math.max(1, Object.values(stats.avgQualityByType).length)
    : 0

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Dna className="h-6 w-6 text-violet-400" /> Evolution Engine
          </h2>
          <p className="text-sm text-white/40 mt-0.5">Контролирано самоусъвършенстване на NEXUS чрез анализ на паметта</p>
        </div>
        <div className="flex items-center gap-2 self-start flex-wrap">
          {/* Auto-Evolve Toggle */}
          <div className="flex items-center gap-2 bg-[#12141c] border border-white/10 rounded-lg px-3 py-1.5">
            <Zap className="h-3.5 w-3.5 text-amber-400" />
            <span className="text-xs text-white/60">Авто-еволюция</span>
            <Switch
              checked={autoEvolve}
              onCheckedChange={setAutoEvolve}
              className="data-[state=checked]:bg-amber-500"
            />
          </div>
          {/* Reset Prompts */}
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="text-white/40 hover:text-red-400 hover:bg-red-500/10 gap-1.5 text-xs h-8"
                disabled={resetting}
              >
                {resetting ? <Loader2 className="h-3 w-3 animate-spin" /> : <RotateCcw className="h-3 w-3" />}
                Нулиране на промптове
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent className="bg-[#12141c] border-white/10">
              <AlertDialogHeader>
                <AlertDialogTitle className="text-white">Нулиране на промптовете</AlertDialogTitle>
                <AlertDialogDescription className="text-white/50">
                  Сигурни ли сте, че искате да върнете всички промптове на агентите към техните оригинални стойности?
                  Това действие ще изтрие всички подобрения, направени от еволюционния процес.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="border-white/10 text-white/60 hover:bg-white/5">Отказ</AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleResetPrompts}
                  className="bg-red-600 hover:bg-red-500 text-white"
                >
                  Нулирай
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          <Button
            onClick={handleEvolve}
            disabled={evolving}
            className="bg-violet-600 hover:bg-violet-500 text-white gap-2"
          >
            {evolving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Dna className="h-4 w-4" />}
            {evolving ? 'Еволюция в процес...' : 'Стартирай еволюция'}
          </Button>
        </div>
      </div>

      {resetMsg && (
        <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
          <p className="text-xs text-amber-400">{resetMsg}</p>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 w-full bg-white/5" />)}
        </div>
      ) : (
        <>
          {/* Stats cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="bg-[#12141c] border-white/5">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Brain className="h-4 w-4 text-emerald-400" />
                  <span className="text-[10px] text-white/40 uppercase">Средно качество</span>
                </div>
                <p className="text-2xl font-bold text-emerald-400">{(overallQuality * 100).toFixed(0)}%</p>
                <Progress value={overallQuality * 100} className="h-1.5 bg-white/5 mt-2" />
              </CardContent>
            </Card>
            <Card className="bg-[#12141c] border-white/5">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <BarChart3 className="h-4 w-4 text-cyan-400" />
                  <span className="text-[10px] text-white/40 uppercase">Общо анализи</span>
                </div>
                <p className="text-2xl font-bold text-white">{stats?.totalAnalyses || 0}</p>
              </CardContent>
            </Card>
            <Card className="bg-[#12141c] border-white/5">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <AlertTriangle className="h-4 w-4 text-amber-400" />
                  <span className="text-[10px] text-white/40 uppercase">С обратна връзка</span>
                </div>
                <p className="text-2xl font-bold text-white">{stats?.analysesWithFeedback || 0}</p>
              </CardContent>
            </Card>
            <Card className="bg-[#12141c] border-white/5">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <RefreshCw className="h-4 w-4 text-violet-400" />
                  <span className="text-[10px] text-white/40 uppercase">Еволюции</span>
                </div>
                <p className="text-2xl font-bold text-white">{stats?.evolutionHistory?.length || 0}</p>
              </CardContent>
            </Card>
          </div>

          {/* Quality by type */}
          <Card className="bg-[#12141c] border-white/5">
            <CardHeader className="pb-2 pt-4 px-4">
              <CardTitle className="text-sm font-medium text-white/70 flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-cyan-400" /> Качество по тип анализ
              </CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4">
              <div className="space-y-3">
                {stats?.avgQualityByType && Object.entries(stats.avgQualityByType).map(([type, quality]) => (
                  <div key={type} className="flex items-center gap-3">
                    <span className="text-xs text-white/50 w-28">{TYPE_LABELS[type] || type}</span>
                    <div className="flex-1">
                      <Progress value={quality * 100} className="h-2 bg-white/5" />
                    </div>
                    <span className="text-xs font-medium w-10 text-right" style={{ color: TYPE_COLORS[type] || '#fff' }}>
                      {(quality * 100).toFixed(0)}%
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Evolve result */}
          {evolveResult && (
            <Card className="bg-[#12141c] border-violet-500/20">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-3">
                  <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                  <h3 className="text-sm font-medium text-white">
                    Еволюцията завърши — {evolveResult.evolvedAgents} агента подобрени
                  </h3>
                </div>
                <div className="space-y-2">
                  {evolveResult.improvements.map((imp, i) => (
                    <div key={i} className="p-3 rounded-lg bg-white/[0.02] border border-white/5">
                      <p className="text-xs font-medium text-violet-400 mb-1">{imp.agentName}</p>
                      <ul className="space-y-0.5">
                        {imp.changes.map((c, j) => (
                          <li key={j} className="text-[11px] text-white/50 flex items-start gap-1.5">
                            <span className="text-emerald-400 mt-0.5">+</span>{c}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Recent Analyses with Feedback */}
          {stats?.recentAnalyses && stats.recentAnalyses.length > 0 && (
            <Card className="bg-[#12141c] border-white/5">
              <CardHeader className="pb-2 pt-4 px-4">
                <CardTitle className="text-sm font-medium text-white/70 flex items-center gap-2">
                  <Send className="h-4 w-4 text-cyan-400" /> Последни анализи — обратна връзка
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4 space-y-3">
                {stats.recentAnalyses.map((analysis) => (
                  <div key={analysis.id} className="p-3 rounded-lg bg-white/[0.02] border border-white/5">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Badge
                          variant="outline"
                          className="text-[10px] px-1.5 py-0 border-white/10"
                          style={{ color: TYPE_COLORS[analysis.type] || '#fff', borderColor: (TYPE_COLORS[analysis.type] || '#fff') + '40' }}
                        >
                          {TYPE_LABELS[analysis.type] || analysis.type}
                        </Badge>
                        <span className="text-[10px] text-white/30">
                          {new Date(analysis.createdAt).toLocaleString('bg-BG')}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {analysis.quality !== null && analysis.quality !== undefined && (
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-white/10 text-white/40">
                            {(analysis.quality * 100).toFixed(0)}%
                          </Badge>
                        )}
                        {analysis.hasFeedback && (
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-emerald-500/30 text-emerald-400">
                            С обратна връзка
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* Thumbs up/down */}
                    <div className="flex items-center gap-2 mb-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 hover:bg-emerald-500/10 hover:text-emerald-400"
                        onClick={() => handleThumbClick(analysis.id, true)}
                        disabled={submittingFeedback[analysis.id]}
                      >
                        {submittingFeedback[analysis.id] ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <ThumbsUp className="h-3 w-3 text-white/40" />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 hover:bg-red-500/10 hover:text-red-400"
                        onClick={() => handleThumbClick(analysis.id, false)}
                        disabled={submittingFeedback[analysis.id]}
                      >
                        {submittingFeedback[analysis.id] ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <ThumbsDown className="h-3 w-3 text-white/40" />
                        )}
                      </Button>
                      <span className="text-[10px] text-white/25">Бърза оценка</span>
                    </div>

                    {/* Feedback text input */}
                    <div className="flex gap-2">
                      <Input
                        value={feedbackText[analysis.id] || ''}
                        onChange={(e) => setFeedbackText(prev => ({ ...prev, [analysis.id]: e.target.value }))}
                        placeholder="Въведете подробна обратна връзка..."
                        className="flex-1 bg-black/20 border-white/5 text-white text-[11px] h-7"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !submittingFeedback[analysis.id]) {
                            handleSubmitFeedback(analysis.id)
                          }
                        }}
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 shrink-0 text-cyan-400 hover:bg-cyan-500/10"
                        onClick={() => handleSubmitFeedback(analysis.id)}
                        disabled={submittingFeedback[analysis.id] || !feedbackText[analysis.id]?.trim()}
                      >
                        <Send className="h-3 w-3" />
                      </Button>
                    </div>

                    {/* Show existing feedback */}
                    {analysis.feedback && (
                      <p className="text-[10px] text-white/30 mt-1.5 italic truncate">{analysis.feedback}</p>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Agents with prompts */}
          <Card className="bg-[#12141c] border-white/5">
            <CardHeader className="pb-2 pt-4 px-4">
              <CardTitle className="text-sm font-medium text-white/70">Агенти и техните промптове</CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4 space-y-2">
              {stats?.agents?.map((agent) => (
                <div
                  key={agent.id}
                  className="p-3 rounded-lg bg-white/[0.02] border border-white/5 cursor-pointer hover:bg-white/[0.04] transition-colors"
                  onClick={() => setSelectedAgent(selectedAgent === agent.id ? null : agent.id)}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-white">{agent.name}</p>
                      <p className="text-[10px] text-white/30">{agent.domain} — {agent.runCount} изпълнения</p>
                    </div>
                    <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-white/10 text-white/40">
                      {selectedAgent === agent.id ? 'Затвори' : 'Преглед'}
                    </Badge>
                  </div>
                  {selectedAgent === agent.id && (
                    <div className="mt-3 p-3 rounded bg-black/20 border border-white/5">
                      <p className="text-[10px] text-white/30 mb-1">Системен промпт:</p>
                      <p className="text-xs text-white/60 leading-relaxed">{agent.systemPrompt}</p>
                    </div>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Recent evolution history */}
          {stats?.evolutionHistory && stats.evolutionHistory.length > 0 && (
            <Card className="bg-[#12141c] border-white/5">
              <CardHeader className="pb-2 pt-4 px-4">
                <CardTitle className="text-sm font-medium text-white/70">История на еволюциите</CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4 space-y-2">
                {stats.evolutionHistory.slice(0, 5).map((evo) => (
                  <div key={evo.id} className="flex items-center justify-between p-2 rounded bg-white/[0.02]">
                    <div>
                      <p className="text-xs text-white/50">Еволюция — {new Date(evo.createdAt).toLocaleString('bg-BG')}</p>
                    </div>
                    <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-emerald-500/30 text-emerald-400">
                      качество {(evo.quality * 100).toFixed(0)}%
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  )
}
