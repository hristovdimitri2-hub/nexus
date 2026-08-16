'use client'

import React, { useEffect, useState, useCallback } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Database, FileText, ExternalLink, Filter, Download, Loader2 } from 'lucide-react'

const DOMAINS = ['Физика', 'Химия', 'Инженерство', 'Математика', 'Медицина']

export function NexusKnowledge() {
  const [entries, setEntries] = useState<any[]>([])
  const [sources, setSources] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [domainFilter, setDomainFilter] = useState<string>('all')
  const [fetching, setFetching] = useState(false)
  const [fetchMsg, setFetchMsg] = useState<string | null>(null)
  const [fetchError, setFetchError] = useState(false)
  const [query, setQuery] = useState('breakthrough innovation discovery')
  const [maxResults, setMaxResults] = useState(5)
  const [fetchSource, setFetchSource] = useState<string | null>(null)

  const fetchEntries = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (domainFilter !== 'all') params.set('domain', domainFilter)
      const res = await fetch(`/api/nexus/knowledge?${params}`)
      const data = await res.json()
      const list = Array.isArray(data) ? data : []
      setEntries(list)
      const srcMap: Record<string, string> = {}
      list.forEach((e: any) => { if (e.source?.name) srcMap[e.sourceId] = e.source.name })
      setSources(srcMap)
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }, [domainFilter])

  useEffect(() => { fetchEntries() }, [fetchEntries])

  const handleFetch = async (source: 'arxiv' | 'pubmed') => {
    setFetching(true)
    setFetchMsg(null)
    setFetchError(false)
    setFetchSource(source)

    try {
      const res = await fetch('/api/nexus/fetch-external', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: query || 'breakthrough innovation discovery', maxResults, source }),
      })
      const data = await res.json()
      if (data.error) {
        setFetchMsg(`Грешка: ${data.error}`)
        setFetchError(true)
      } else {
        setFetchMsg(data.message || `Извлечени ${data.fetched || 0} публикации`)
        fetchEntries()
      }
    } catch (e: any) {
      setFetchMsg(`Грешка: ${e.message}`)
      setFetchError(true)
    }
    finally { setFetching(false); setFetchSource(null) }
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold text-white">База знания</h2>
        <p className="text-sm text-white/40 mt-0.5">Научни публикации, патенти и технически доклади</p>
      </div>

      {/* Search input + buttons + max results */}
      <div className="flex flex-col sm:flex-row gap-2">
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Търсене: breakthrough innovation discovery"
          className="flex-1 bg-[#12141c] border-white/10 text-white text-xs h-8 min-w-0"
          disabled={fetching}
        />
        <div className="flex items-center gap-2 shrink-0">
          <Button
            onClick={() => handleFetch('arxiv')}
            disabled={fetching}
            className="bg-cyan-600 hover:bg-cyan-500 text-white gap-2 text-xs h-8"
          >
            {fetchSource === 'arxiv' ? <Loader2 className="h-3 w-3 animate-spin" /> : <Download className="h-3 w-3" />}
            {fetchSource === 'arxiv' ? 'Търсене...' : 'Извлечи от arXiv'}
          </Button>
          <Button
            onClick={() => handleFetch('pubmed')}
            disabled={fetching}
            className="bg-emerald-600 hover:bg-emerald-500 text-white gap-2 text-xs h-8"
          >
            {fetchSource === 'pubmed' ? <Loader2 className="h-3 w-3 animate-spin" /> : <Database className="h-3 w-3" />}
            {fetchSource === 'pubmed' ? 'Търсене...' : 'Извлечи от PubMed'}
          </Button>
          <Select value={String(maxResults)} onValueChange={(v) => setMaxResults(Number(v))}>
            <SelectTrigger className="w-[70px] bg-[#12141c] border-white/10 text-white/70 text-xs h-8">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-[#1a1c26] border-white/10">
              <SelectItem value="5">5</SelectItem>
              <SelectItem value="10">10</SelectItem>
              <SelectItem value="20">20</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Domain filter */}
      <div className="flex gap-2 flex-wrap">
        <Select value={domainFilter} onValueChange={setDomainFilter}>
          <SelectTrigger className="w-[160px] bg-[#12141c] border-white/10 text-white/70 text-xs">
            <Filter className="h-3 w-3 mr-1" /><SelectValue placeholder="Домейн" />
          </SelectTrigger>
          <SelectContent className="bg-[#1a1c26] border-white/10">
            <SelectItem value="all">Всички домейни</SelectItem>
            {DOMAINS.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Progress / loading state */}
      {fetching && (
        <div className="space-y-2">
          <div className="p-3 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center gap-3">
            <Loader2 className="h-4 w-4 animate-spin text-cyan-400 shrink-0" />
            <p className="text-xs text-cyan-400">
              {fetchSource === 'pubmed'
                ? 'Търсене в PubMed...'
                : 'Търсене в arXiv...'}
            </p>
          </div>
          <div className="p-2 rounded-lg bg-white/[0.03] border border-white/5 flex items-center gap-2">
            <Loader2 className="h-3 w-3 animate-spin text-white/30 shrink-0" />
            <p className="text-[11px] text-white/40">Обработка на резултатите...</p>
          </div>
          <div className="p-2 rounded-lg bg-white/[0.03] border border-white/5 flex items-center gap-2">
            <Loader2 className="h-3 w-3 animate-spin text-white/30 shrink-0" />
            <p className="text-[11px] text-white/40">Създаване на връзки...</p>
          </div>
        </div>
      )}

      {fetchMsg && !fetching && (
        <div className={`p-3 rounded-lg border ${fetchError ? 'bg-red-500/10 border-red-500/20' : 'bg-cyan-500/10 border-cyan-500/20'}`}>
          <p className={`text-xs ${fetchError ? 'text-red-400' : 'text-cyan-400'}`}>{fetchMsg}</p>
        </div>
      )}

      {loading ? (
        <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 w-full bg-white/5" />)}</div>
      ) : !entries.length ? (
        <Card className="bg-[#12141c] border-white/5"><CardContent className="py-12 text-center text-white/30">Няма знания в този домейн</CardContent></Card>
      ) : (
        <div className="space-y-2">
          {entries.map((entry: any) => (
            <Card key={entry.id} className="bg-[#12141c] border-white/5 hover:border-white/10 transition-colors">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-cyan-500/10 shrink-0">
                    <FileText className="h-4 w-4 text-cyan-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <h3 className="text-sm font-medium text-white">{entry.title}</h3>
                      <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-white/10 text-cyan-400/70">{entry.domain}</Badge>
                    </div>
                    <p className="text-xs text-white/40 leading-relaxed line-clamp-2">{entry.summary}</p>
                    <div className="flex items-center gap-3 mt-2 flex-wrap">
                      <span className="text-[10px] text-white/25">{sources[entry.sourceId] || entry.sourceId}</span>
                      <div className="flex items-center gap-1">
                        <div className="w-12 h-1 bg-white/5 rounded-full overflow-hidden">
                          <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${entry.relevance * 100}%` }} />
                        </div>
                        <span className="text-[10px] text-white/25">релевантност {(entry.relevance * 100).toFixed(0)}%</span>
                      </div>
                      {entry.tags && JSON.parse(entry.tags).map((tag: string) => (
                        <Badge key={tag} variant="outline" className="text-[9px] px-1.5 py-0 border-white/5 text-white/25">{tag}</Badge>
                      ))}
                    </div>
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
