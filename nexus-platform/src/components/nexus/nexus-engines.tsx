'use client'

import React, { useEffect, useState, useCallback } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { TrendingUp, Target, ArrowRight } from 'lucide-react'

export function NexusBusiness() {
  const [discoveries, setDiscoveries] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const fetchDiscoveries = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/nexus/discoveries')
      const data = await res.json()
      setDiscoveries(Array.isArray(data) ? data : [])
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { fetchDiscoveries() }, [fetchDiscoveries])

  const avgMarket = discoveries.length
    ? (discoveries.reduce((a: number, d: any) => a + (d.marketScore || 0), 0) / discoveries.length).toFixed(0)
    : '0'
  const avgRisk = discoveries.length
    ? (discoveries.reduce((a: number, d: any) => a + (d.riskScore || 0), 0) / discoveries.length).toFixed(0)
    : '0'
  const avgRoi = discoveries.length
    ? (discoveries.reduce((a: number, d: any) => a + (d.roiScore || 0), 0) / discoveries.length).toFixed(0)
    : '0'
  const avgFeasibility = discoveries.length
    ? (discoveries.reduce((a: number, d: any) => a + (d.feasibility || 0), 0) / discoveries.length).toFixed(0)
    : '0'

  const metrics = [
    { label: 'Среден пазарен потенциал', value: Number(avgMarket), color: '#10b981' },
    { label: 'Средна оценка на риска', value: Number(avgRisk), color: '#f59e0b' },
    { label: 'Средна възвръщаемост', value: Number(avgRoi), color: '#06b6d4' },
    { label: 'Средна осъществимост', value: Number(avgFeasibility), color: '#a78bfa' },
  ]

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <TrendingUp className="h-6 w-6 text-amber-400" /> Business Engine
        </h2>
        <p className="text-sm text-white/40 mt-0.5">Оценка на пазар, риск и възвръщаемост на откритията</p>
      </div>
      {loading ? (
        <div className="grid grid-cols-2 gap-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 bg-white/5" />)}</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {metrics.map(m => (
            <Card key={m.label} className="bg-[#12141c] border-white/5">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-white/50">{m.label}</span>
                  <span className="text-lg font-bold" style={{ color: m.color }}>{m.value}</span>
                </div>
                <Progress value={m.value} className="h-2 bg-white/5" />
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      <Card className="bg-[#12141c] border-white/5">
        <CardContent className="p-4">
          <p className="text-xs text-white/40 leading-relaxed">
            Business Engine автоматично оценява всяко ново откритие спрямо пазарен потенциал, инвестиционен риск и очаквана възвръщаемост. Метриките по-горе се изчисляват в реално време от всички открития в системата. Оценките се генерират от AI при създаване на откритието и се използват от Strategic Engine за приоритизация.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

export function NexusStrategic() {
  const [discoveries, setDiscoveries] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/nexus/discoveries')
      .then(r => r.json())
      .then(d => setDiscoveries(Array.isArray(d) ? d : []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const sorted = [...discoveries].sort((a: any, b: any) => (b.priority || 0) - (a.priority || 0))

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <Target className="h-6 w-6 text-cyan-400" /> Strategic Engine
        </h2>
        <p className="text-sm text-white/40 mt-0.5">Приоритизация на откритията въз основа на множество критерии</p>
      </div>
      {loading ? (
        <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16 bg-white/5" />)}</div>
      ) : (
        <div className="space-y-3">
          {sorted.map((item: any, i: number) => (
            <Card key={item.id} className="bg-[#12141c] border-white/5">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-cyan-500/10 flex items-center justify-center text-sm font-bold text-cyan-400 shrink-0">
                    #{i + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-medium text-white">{item.title}</h3>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <Badge variant="outline" className="text-[9px] px-1.5 py-0 border-white/10 text-white/40">
                        Пазар: {item.marketScore ?? '-'}
                      </Badge>
                      <Badge variant="outline" className="text-[9px] px-1.5 py-0 border-white/10 text-white/40">
                        ROI: {item.roiScore ?? '-'}
                      </Badge>
                      <Badge variant="outline" className="text-[9px] px-1.5 py-0 border-white/10 text-white/40">
                        Риск: {item.riskScore ?? '-'}
                      </Badge>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xl font-bold text-white">{item.priority}</p>
                    <p className="text-[10px] text-white/30">приоритет</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
