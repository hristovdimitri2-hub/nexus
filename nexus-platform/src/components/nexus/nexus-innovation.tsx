'use client'

import React, { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Zap, Loader2, Sparkles, RefreshCw } from 'lucide-react'
import { useNexusStore } from '@/store/nexus-store'
import ReactMarkdown from 'react-markdown'

export function NexusInnovation() {
  const { isAnalyzing, setAnalyzing, analysisResult, setAnalysisResult } = useNexusStore()
  const [context, setContext] = useState('')
  const [analysisType, setAnalysisType] = useState('innovation')
  const [selectedDiscovery, setSelectedDiscovery] = useState('')
  const [discoveries, setDiscoveries] = useState<any[]>([])

  const fetchDiscoveries = async () => {
    try {
      const res = await fetch('/api/nexus/discoveries')
      const data = await res.json()
      setDiscoveries(Array.isArray(data) ? data : [])
    } catch (e) { console.error(e) }
  }

  React.useEffect(() => { fetchDiscoveries() }, [])

  const runAnalysis = async () => {
    setAnalyzing(true)
    setAnalysisResult(null)
    try {
      const body: any = { type: analysisType, context }
      if (selectedDiscovery) body.discoveryId = selectedDiscovery
      const res = await fetch('/api/nexus/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      setAnalysisResult(data.analysis || data.result || JSON.stringify(data))
    } catch (e: any) {
      setAnalysisResult(`Грешка: ${e.message}`)
    }
    finally { setAnalyzing(false) }
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <Zap className="h-6 w-6 text-amber-400" /> Innovation Engine
        </h2>
        <p className="text-sm text-white/40 mt-0.5">Генериране на иновативни идеи чрез AI кръстосано-домейнов анализ</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Controls */}
        <div className="space-y-4">
          <Card className="bg-[#12141c] border-white/5">
            <CardHeader className="pb-2 pt-4 px-4">
              <CardTitle className="text-sm font-medium text-white/70 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-400" /> Конфигурация на анализа
              </CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4 space-y-4">
              <div>
                <Label className="text-xs text-white/50">Тип анализ</Label>
                <Select value={analysisType} onValueChange={setAnalysisType}>
                  <SelectTrigger className="bg-white/5 border-white/10 text-white mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[#1a1c26] border-white/10">
                    <SelectItem value="innovation">Иновационен анализ</SelectItem>
                    <SelectItem value="business">Бизнес оценка</SelectItem>
                    <SelectItem value="strategic">Стратегическа приоритизация</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {analysisType !== 'innovation' && (
                <div>
                  <Label className="text-xs text-white/50">Откритие за анализ</Label>
                  <Select value={selectedDiscovery} onValueChange={setSelectedDiscovery}>
                    <SelectTrigger className="bg-white/5 border-white/10 text-white mt-1">
                      <SelectValue placeholder="Изберете откритие" />
                    </SelectTrigger>
                    <SelectContent className="bg-[#1a1c26] border-white/10">
                      {discoveries.map((d: any) => (
                        <SelectItem key={d.id} value={d.id}>{d.title}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div>
                <Label className="text-xs text-white/50">Допълнителен контекст (незадължително)</Label>
                <Textarea
                  value={context}
                  onChange={e => setContext(e.target.value)}
                  className="bg-white/5 border-white/10 text-white mt-1 min-h-[80px] text-sm"
                  placeholder="Въведете допълнителна информация или фокус за анализа..."
                />
              </div>

              <Button
                onClick={runAnalysis}
                disabled={isAnalyzing}
                className="w-full bg-amber-600 hover:bg-amber-500 text-white gap-2"
              >
                {isAnalyzing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
                {isAnalyzing ? 'Анализира се...' : 'Стартирай анализ'}
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Result */}
        <div>
          <Card className="bg-[#12141c] border-white/5 min-h-[400px]">
            <CardHeader className="pb-2 pt-4 px-4">
              <CardTitle className="text-sm font-medium text-white/70 flex items-center gap-2">
                <RefreshCw className={`h-4 w-4 ${isAnalyzing ? 'animate-spin text-amber-400' : 'text-white/30'}`} />
                Резултат от анализа
              </CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4">
              {isAnalyzing ? (
                <div className="flex flex-col items-center justify-center py-16 text-white/30">
                  <Loader2 className="h-8 w-8 animate-spin mb-3" />
                  <p className="text-sm">NEXUS анализира знанията...</p>
                  <p className="text-xs text-white/20 mt-1">Кръстосано-домейнов анализ в процес</p>
                </div>
              ) : analysisResult ? (
                <div className="prose prose-invert prose-sm max-w-none text-white/70 leading-relaxed">
                  <ReactMarkdown>{analysisResult}</ReactMarkdown>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-16 text-white/20">
                  <Zap className="h-8 w-8 mb-3" />
                  <p className="text-sm">Конфигурирайте и стартирайте анализ</p>
                  <p className="text-xs mt-1">Резултатът ще се появи тук</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}