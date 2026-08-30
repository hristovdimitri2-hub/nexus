'use client'

import React, { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { AgentDetailDialog } from '@/components/nexus/nexus-detail-dialogs'
import { Bot, Play, Clock, Hash, ChevronRight } from 'lucide-react'

const ROLE_LABELS: Record<string, string> = {
  researcher: 'Изследовател',
  analyst: 'Анализатор',
  innovator: 'Иноватор',
  strategist: 'Стратег',
}

const DOMAIN_COLORS: Record<string, string> = {
  'Физика': '#10b981',
  'Химия': '#06b6d4',
  'Инженерство': '#f59e0b',
  'Математика': '#a78bfa',
  'Медицина': '#f472b6',
  'Бизнес': '#fb923c',
}

export function NexusAgents() {
  const [agents, setAgents] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null)

  const fetchAgents = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/nexus/agents')
      const data = await res.json()
      setAgents(Array.isArray(data) ? data : [])
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  useEffect(() => { fetchAgents() }, [])

  const toggleAgent = async (id: string, isActive: boolean) => {
    try {
      await fetch('/api/nexus/agents', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, isActive: !isActive }),
      })
      fetchAgents()
    } catch (e) { console.error(e) }
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold text-white">AI Агенти</h2>
        <p className="text-sm text-white/40 mt-0.5">Специализирани агенти по научни области</p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32 w-full bg-white/5" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {agents.map((agent: any) => {
            const color = DOMAIN_COLORS[agent.domain] || '#10b981'
            return (
              <Card
                key={agent.id}
                onClick={() => setSelectedAgentId(agent.id)}
                className={`bg-[#12141c] border transition-colors cursor-pointer hover:border-emerald-500/30 ${agent.isActive ? 'border-white/10' : 'border-white/5 opacity-60'}`}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg" style={{ background: `${color}15` }}>
                        <Bot className="h-5 w-5" style={{ color }} />
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-white">{agent.name}</h3>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-white/10" style={{ color }}>{agent.domain}</Badge>
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-white/10 text-white/40">
                            {ROLE_LABELS[agent.role] || agent.role}
                          </Badge>
                        </div>
                      </div>
                    </div>
                    <div onClick={(e) => e.stopPropagation()}>
                      <Switch checked={agent.isActive} onCheckedChange={() => toggleAgent(agent.id, agent.isActive)} />
                    </div>
                  </div>
                  <p className="text-xs text-white/35 line-clamp-2 mb-3">{agent.systemPrompt}</p>
                  <div className="flex items-center gap-4 text-[10px] text-white/25">
                    <span className="flex items-center gap-1"><Play className="h-3 w-3" /> {agent.runCount} изпълнения</span>
                    {agent.lastRunAt && (
                      <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {new Date(agent.lastRunAt).toLocaleDateString('bg-BG')}</span>
                    )}
                    <span className="flex items-center gap-1"><Hash className="h-3 w-3" /> {agent.model}</span>
                    <span className="ml-auto flex items-center gap-1 text-emerald-400/70">детайли <ChevronRight className="h-3 w-3" /></span>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Диалог с детайли за агент */}
      <AgentDetailDialog
        agentId={selectedAgentId}
        open={!!selectedAgentId}
        onOpenChange={(o) => { if (!o) setSelectedAgentId(null) }}
      />
    </div>
  )
}