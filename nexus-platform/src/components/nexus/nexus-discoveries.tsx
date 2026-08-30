'use client'

import React, { useEffect, useState, useCallback } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { Input } from '@/components/ui/input'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import {
  Lightbulb, Filter, Plus, ChevronRight, TrendingUp, ShieldAlert, Target, Wrench,
} from 'lucide-react'
import { DiscoveryDetailDialog, getDiscoveryAgent } from '@/components/nexus/nexus-detail-dialogs'

const DOMAIN_LIST = ['Физика', 'Химия', 'Инженерство', 'Математика', 'Медицина', 'Бизнес']

const TYPE_COLORS: Record<string, string> = {
  scientific: '#10b981', engineering: '#06b6d4', business: '#f59e0b', hypothesis: '#a78bfa',
}
const TYPE_LABELS: Record<string, string> = {
  scientific: 'Научно', engineering: 'Инженерно', business: 'Бизнес', hypothesis: 'Хипотеза',
}
const STATUS_VARIANT: Record<string, string> = {
  new: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30',
  analyzing: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  validated: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  archived: 'bg-zinc-500/20 text-zinc-400 border-zinc-500/30',
}
const STATUS_LABELS: Record<string, string> = {
  new: 'Ново', analyzing: 'Анализира се', validated: 'Валидирано', archived: 'Архивирано',
}

export function NexusDiscoveries() {
  const [discoveries, setDiscoveries] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [typeFilter, setTypeFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [domainFilter, setDomainFilter] = useState<string>('all')
  const [expanded, setExpanded] = useState<string | null>(null)
  const [detailDiscovery, setDetailDiscovery] = useState<any | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState({ title: '', description: '', type: 'scientific' })

  const fetchDiscoveries = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (typeFilter !== 'all') params.set('type', typeFilter)
      if (statusFilter !== 'all') params.set('status', statusFilter)
      const res = await fetch(`/api/nexus/discoveries?${params}`)
      const data = await res.json()
      setDiscoveries(Array.isArray(data) ? data : [])
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }, [typeFilter, statusFilter])

  useEffect(() => { fetchDiscoveries() }, [fetchDiscoveries])

  const handleCreate = async () => {
    if (!form.title || !form.description) return
    try {
      await fetch('/api/nexus/discoveries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      setDialogOpen(false)
      setForm({ title: '', description: '', type: 'scientific' })
      fetchDiscoveries()
    } catch (e) { console.error(e) }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-white">Открития</h2>
          <p className="text-sm text-white/40 mt-0.5">AI-генерирани възможности, сортирани по приоритет</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-emerald-600 hover:bg-emerald-500 text-white gap-2 self-start">
              <Plus className="h-4 w-4" /> Ново откритие
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-[#12141c] border-white/10 text-white">
            <DialogHeader><DialogTitle>Създаване на ново откритие</DialogTitle></DialogHeader>
            <div className="space-y-4 pt-2">
              <div><Label>Заглавие</Label><Input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} className="bg-white/5 border-white/10 text-white mt-1" placeholder="Въведете заглавие..." /></div>
              <div><Label>Тип</Label>
                <Select value={form.type} onValueChange={v => setForm({ ...form, type: v })}>
                  <SelectTrigger className="bg-white/5 border-white/10 text-white mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent className="bg-[#1a1c26] border-white/10">
                    {Object.entries(TYPE_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Описание</Label><Textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="bg-white/5 border-white/10 text-white mt-1 min-h-[100px]" placeholder="Опишете откритието..." /></div>
              <Button onClick={handleCreate} className="w-full bg-emerald-600 hover:bg-emerald-500 text-white">Запази</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-[150px] bg-[#12141c] border-white/10 text-white/70 text-xs"><Filter className="h-3 w-3 mr-1" /><SelectValue placeholder="Тип" /></SelectTrigger>
          <SelectContent className="bg-[#1a1c26] border-white/10">
            <SelectItem value="all">Всички типове</SelectItem>
            {Object.entries(TYPE_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[150px] bg-[#12141c] border-white/10 text-white/70 text-xs"><Filter className="h-3 w-3 mr-1" /><SelectValue placeholder="Статус" /></SelectTrigger>
          <SelectContent className="bg-[#1a1c26] border-white/10">
            <SelectItem value="all">Всички статуси</SelectItem>
            {Object.entries(STATUS_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={domainFilter} onValueChange={setDomainFilter}>
          <SelectTrigger className="w-[150px] bg-[#12141c] border-white/10 text-white/70 text-xs"><Filter className="h-3 w-3 mr-1" /><SelectValue placeholder="Домейн" /></SelectTrigger>
          <SelectContent className="bg-[#1a1c26] border-white/10">
            <SelectItem value="all">Всички домейни</SelectItem>
            {DOMAIN_LIST.map((domain) => <SelectItem key={domain} value={domain}>{domain}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Discovery cards */}
      {loading ? (
        <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 w-full bg-white/5" />)}</div>
      ) : !discoveries.length ? (
        <Card className="bg-[#12141c] border-white/5"><CardContent className="py-12 text-center text-white/30">Няма открития за показване</CardContent></Card>
      ) : (
        <div className="space-y-3">
          {discoveries
            .filter((d: any) => domainFilter === 'all' || getDiscoveryAgent(d)?.domain === domainFilter)
            .map((d: any) => (
            <Card key={d.id} className="bg-[#12141c] border-white/5 hover:border-white/10 transition-all cursor-pointer"
              onClick={() => setExpanded(expanded === d.id ? null : d.id)}>
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className={`mt-1 p-2 rounded-lg shrink-0`} style={{ background: `${TYPE_COLORS[d.type]}15` }}>
                    <Lightbulb className="h-4 w-4" style={{ color: TYPE_COLORS[d.type] }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <h3 className="text-sm font-semibold text-white">{d.title}</h3>
                      <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${STATUS_VARIANT[d.status] || ''}`}>
                        {STATUS_LABELS[d.status] || d.status}
                      </Badge>
                      <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-white/10 text-white/40">
                        {TYPE_LABELS[d.type] || d.type}
                      </Badge>
                      {getDiscoveryAgent(d) && (
                        <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-white/10 text-white/40">
                          от {getDiscoveryAgent(d)!.name}
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-white/40 line-clamp-2">{d.description}</p>

                    {expanded === d.id && (
                      <div className="mt-3 space-y-3 animate-in fade-in slide-in-from-top-2 duration-200">
                        {/* Score bars */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                          {[
                            { label: 'Пазар', value: d.marketScore, icon: TrendingUp, color: '#10b981' },
                            { label: 'Риск', value: d.riskScore, icon: ShieldAlert, color: '#f59e0b' },
                            { label: 'Възвръщаемост', value: d.roiScore, icon: Target, color: '#06b6d4' },
                            { label: 'Осъществимост', value: d.feasibility, icon: Wrench, color: '#a78bfa' },
                          ].map(s => (
                            <div key={s.label} className="space-y-1">
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="text-white/40 flex items-center gap-1"><s.icon className="h-3 w-3" />{s.label}</span>
                                <span className="font-medium" style={{ color: s.color }}>{s.value}</span>
                              </div>
                              <Progress value={s.value} className="h-1.5 bg-white/5" />
                            </div>
                          ))}
                        </div>

                        {/* Reasoning */}
                        {d.reasoning && (
                          <div className="p-3 rounded-lg bg-white/[0.03] border border-white/5">
                            <p className="text-[11px] font-medium text-white/50 mb-1">AI Обосновка</p>
                            <p className="text-xs text-white/60 leading-relaxed">{d.reasoning}</p>
                          </div>
                        )}

                        {/* Cross-domains */}
                        {d.crossDomains && (
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[10px] text-white/30">Свързани домейни:</span>
                            {JSON.parse(d.crossDomains).map((domain: string) => (
                              <Badge key={domain} variant="outline" className="text-[10px] px-1.5 py-0 border-white/10 text-white/40">{domain}</Badge>
                            ))}
                          </div>
                        )}

                        {/* Пълни детайли */}
                        <div>
                          <Button
                            size="sm"
                            variant="outline"
                            className="bg-transparent border-white/10 text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10"
                            onClick={(e) => { e.stopPropagation(); setDetailDiscovery(d) }}
                          >
                            Пълни детайли
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="text-right shrink-0 self-center">
                    <p className="text-xl font-bold text-white">{d.priority}</p>
                    <p className="text-[10px] text-white/30">приоритет</p>
                    <ChevronRight className={`h-4 w-4 text-white/20 mx-auto mt-1 transition-transform ${expanded === d.id ? 'rotate-90' : ''}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Диалог с пълни детайли за откритие */}
      <DiscoveryDetailDialog
        discovery={detailDiscovery}
        open={!!detailDiscovery}
        onOpenChange={(o) => { if (!o) setDetailDiscovery(null) }}
      />
    </div>
  )
}