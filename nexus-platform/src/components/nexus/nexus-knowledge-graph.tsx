'use client'

import React, { useEffect, useState, useRef, useCallback } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Progress } from '@/components/ui/progress'
import { Network, ZoomIn, ZoomOut, RefreshCw, Filter, Search, X } from 'lucide-react'

const DOMAIN_COLORS: Record<string, string> = {
  'Физика': '#10b981',
  'Химия': '#06b6d4',
  'Инженерство': '#f59e0b',
  'Математика': '#a78bfa',
  'Медицина': '#f472b6',
}

const DISCOVERY_COLOR = '#fb923c'

const LINK_TYPE_COLORS: Record<string, string> = {
  related: 'rgba(255,255,255,0.2)',
  supports: '#10b981',
  contradicts: '#ef4444',
  extends: '#3b82f6',
}

const LINK_TYPE_LABELS: Record<string, string> = {
  related: 'Свързан',
  supports: 'Подкрепя',
  contradicts: 'Противоречи',
  extends: 'Разширява',
}

interface GraphNode {
  id: string
  label: string
  fullTitle?: string
  type: 'knowledge' | 'discovery'
  domain: string
  group: number
  summary?: string
  tags?: string
  relevance?: number
  description?: string
  discoveryType?: string
  status?: string
  marketScore?: number | null
  riskScore?: number | null
  roiScore?: number | null
  feasibility?: number | null
  x?: number
  y?: number
  vx?: number
  vy?: number
}

interface GraphLink {
  source: string
  target: string
  strength: number
  type: string
}

export function NexusKnowledgeGraph() {
  const [nodes, setNodes] = useState<GraphNode[]>([])
  const [links, setLinks] = useState<GraphLink[]>([])
  const [domains, setDomains] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedDomain, setSelectedDomain] = useState<string>('all')
  const [hoveredNode, setHoveredNode] = useState<string | null>(null)
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null)
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [searchQuery, setSearchQuery] = useState('')
  const [svgSize, setSvgSize] = useState({ width: 800, height: 600 })
  const animFrameRef = useRef<number>(0)
  const svgRef = useRef<SVGSVGElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const isDragging = useRef(false)
  const dragStart = useRef({ x: 0, y: 0 })
  const dragNode = useRef<string | null>(null)
  const nodesRef = useRef<GraphNode[]>([])
  const linksRef = useRef<GraphLink[]>([])

  // Responsive SVG via ResizeObserver
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width } = entry.contentRect
        const height = Math.max(400, Math.min(600, width * 0.65))
        setSvgSize({ width, height })
      }
    })
    observer.observe(container)
    return () => observer.disconnect()
  }, [])

  const fetchGraph = useCallback(async () => {
    setLoading(true)
    setSelectedNode(null)
    try {
      const params = new URLSearchParams()
      if (selectedDomain !== 'all') params.set('domain', selectedDomain)
      const res = await fetch(`/api/nexus/knowledge-graph?${params}`)
      const data = await res.json()

      const cx = svgSize.width / 2
      const cy = svgSize.height / 2
      const n = (data.nodes || []).map((node: any, i: number) => ({
        ...node,
        fullTitle: node.label,
        x: cx + Math.cos((i / (data.nodes || []).length) * Math.PI * 2) * (200 + Math.random() * 100),
        y: cy + Math.sin((i / (data.nodes || []).length) * Math.PI * 2) * (200 + Math.random() * 100),
        vx: 0, vy: 0,
      }))

      setNodes(n)
      setLinks(data.links || [])
      setDomains(data.domains || [])

      // Store refs for animation
      nodesRef.current = n
      linksRef.current = data.links || []

      // Start smooth animation
      runSmoothSimulation(n, data.links || [], cx, cy)
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }, [selectedDomain, svgSize])

  useEffect(() => { fetchGraph() }, [fetchGraph])

  // Smooth animation via requestAnimationFrame
  const runSmoothSimulation = (n: GraphNode[], l: GraphLink[], cx: number, cy: number) => {
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)

    const nodeMap = new Map(n.map(nd => [nd.id, nd]))
    const totalIterations = 120
    const iterationsPerFrame = 5
    const totalFrames = Math.ceil(totalIterations / iterationsPerFrame)
    let currentIteration = 0

    const step = () => {
      const endIter = Math.min(currentIteration + iterationsPerFrame, totalIterations)

      for (let iter = currentIteration; iter < endIter; iter++) {
        const temp = 1 - iter / totalIterations
        for (const node of n) {
          if (dragNode.current === node.id) continue
          let fx = 0, fy = 0
          // Repulsion
          for (const other of n) {
            if (other.id === node.id) continue
            const dx = (node.x || 0) - (other.x || 0)
            const dy = (node.y || 0) - (other.y || 0)
            const dist = Math.sqrt(dx * dx + dy * dy) || 1
            const force = 3000 / (dist * dist)
            fx += (dx / dist) * force
            fy += (dy / dist) * force
          }
          // Attraction along links
          for (const link of l) {
            const otherId = link.source === node.id ? link.target : link.target === node.id ? link.source : null
            if (!otherId) continue
            const other = nodeMap.get(otherId)
            if (!other) continue
            const dx = (other.x || 0) - (node.x || 0)
            const dy = (other.y || 0) - (node.y || 0)
            const dist = Math.sqrt(dx * dx + dy * dy) || 1
            const force = dist * 0.005 * (link.strength || 0.5)
            fx += (dx / dist) * force
            fy += (dy / dist) * force
          }
          // Center gravity
          fx += (cx - (node.x || 0)) * 0.001
          fy += (cy - (node.y || 0)) * 0.001
          node.vx = ((node.vx || 0) + fx * temp) * 0.6
          node.vy = ((node.vy || 0) + fy * temp) * 0.6
          node.x = (node.x || 0) + node.vx
          node.y = (node.y || 0) + node.vy
        }
      }

      currentIteration = endIter
      setNodes([...n])

      if (currentIteration < totalIterations) {
        animFrameRef.current = requestAnimationFrame(step)
      }
    }

    animFrameRef.current = requestAnimationFrame(step)
  }

  // Filter nodes by search query
  const filteredNodes = searchQuery.trim()
    ? nodes.filter(n => n.label.toLowerCase().includes(searchQuery.toLowerCase()) || n.domain.toLowerCase().includes(searchQuery.toLowerCase()))
    : nodes

  // Links for filtered nodes
  const filteredNodeIds = new Set(filteredNodes.map(n => n.id))
  const filteredLinks = links.filter(l => filteredNodeIds.has(l.source) && filteredNodeIds.has(l.target))

  const connectedNodeIds = hoveredNode
    ? new Set([
        hoveredNode,
        ...links
          .filter(l => l.source === hoveredNode || l.target === hoveredNode)
          .map(l => l.source === hoveredNode ? l.target : l.source),
      ])
    : null

  const getNodeColor = (node: GraphNode) => {
    if (node.type === 'discovery') return DISCOVERY_COLOR
    return DOMAIN_COLORS[node.domain] || '#6b7280'
  }

  const getLinkColor = (link: GraphLink, isHighlighted: boolean) => {
    const baseColor = LINK_TYPE_COLORS[link.type] || LINK_TYPE_COLORS.related
    if (!isHighlighted) {
      return 'rgba(255,255,255,0.03)'
    }
    return baseColor
  }

  const getNeighborNodes = (nodeId: string): GraphNode[] => {
    const neighborIds = new Set<string>()
    links.forEach(l => {
      if (l.source === nodeId) neighborIds.add(l.target)
      if (l.target === nodeId) neighborIds.add(l.source)
    })
    return nodes.filter(n => neighborIds.has(n.id))
  }

  const handleMouseDown = (nodeId: string) => (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    isDragging.current = true
    dragNode.current = nodeId
    dragStart.current = { x: e.clientX - pan.x, y: e.clientY - pan.y }
  }

  const handleNodeClick = (node: GraphNode) => (e: React.MouseEvent) => {
    e.stopPropagation()
    setSelectedNode(prev => prev?.id === node.id ? null : node)
  }

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (dragNode.current && isDragging.current) {
      const svgRect = svgRef.current?.getBoundingClientRect()
      if (!svgRect) return
      const x = (e.clientX - svgRect.left - pan.x) / zoom
      const y = (e.clientY - svgRect.top - pan.y) / zoom
      setNodes(prev => prev.map(n => n.id === dragNode.current ? { ...n, x, y } : n))
    } else if (isDragging.current) {
      setPan({
        x: e.clientX - dragStart.current.x,
        y: e.clientY - dragStart.current.y,
      })
    }
  }, [zoom, pan])

  const handleMouseUp = useCallback(() => {
    isDragging.current = false
    dragNode.current = null
  }, [])

  useEffect(() => {
    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', handleMouseUp)
    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
    }
  }, [handleMouseMove, handleMouseUp])

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault()
    const delta = e.deltaY > 0 ? 0.9 : 1.1
    setZoom(prev => Math.min(3, Math.max(0.3, prev * delta)))
  }

  const displayNodes = searchQuery.trim() ? filteredNodes : nodes
  const displayLinks = searchQuery.trim() ? filteredLinks : links

  const statusLabels: Record<string, string> = { new: 'Ново', analyzing: 'Анализ', validated: 'Валидирано', archived: 'Архивирано' }
  const discoveryTypeLabels: Record<string, string> = { scientific: 'Научно', engineering: 'Инженерно', business: 'Бизнес', hypothesis: 'Хипотеза' }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Network className="h-6 w-6 text-emerald-400" /> Knowledge Graph
          </h2>
          <p className="text-sm text-white/40 mt-0.5">Интерактивна визуализация на връзките между знания и открития</p>
        </div>
        <div className="flex items-center gap-2 self-start flex-wrap">
          {/* Search input */}
          <div className="relative">
            <Search className="h-3 w-3 text-white/30 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Търсене по заглавие..."
              className="w-[160px] bg-[#12141c] border-white/10 text-white text-xs h-8 pl-7"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
          <Select value={selectedDomain} onValueChange={setSelectedDomain}>
            <SelectTrigger className="w-[150px] bg-[#12141c] border-white/10 text-white/70 text-xs h-8">
              <Filter className="h-3 w-3 mr-1" /><SelectValue placeholder="Домейн" />
            </SelectTrigger>
            <SelectContent className="bg-[#1a1c26] border-white/10">
              <SelectItem value="all">Всички домейни</SelectItem>
              {domains.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button variant="ghost" size="icon" className="h-8 w-8 text-white/40 hover:text-white" onClick={() => setZoom(z => Math.min(3, z * 1.2))}>
            <ZoomIn className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8 text-white/40 hover:text-white" onClick={() => setZoom(z => Math.max(0.3, z * 0.8))}>
            <ZoomOut className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8 text-white/40 hover:text-white" onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); fetchGraph() }}>
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Legend: domains + link types */}
      <div className="flex flex-wrap gap-3">
        {Object.entries(DOMAIN_COLORS).map(([domain, color]) => (
          <div key={domain} className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
            <span className="text-[10px] text-white/40">{domain}</span>
          </div>
        ))}
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: DISCOVERY_COLOR }} />
          <span className="text-[10px] text-white/40">Откритие</span>
        </div>
        <div className="w-px h-3 bg-white/10 mx-1" />
        {Object.entries(LINK_TYPE_COLORS).map(([type, color]) => (
          <div key={type} className="flex items-center gap-1.5">
            <div className="w-4 h-0.5 rounded-full" style={{ backgroundColor: color }} />
            <span className="text-[10px] text-white/40">{LINK_TYPE_LABELS[type] || type}</span>
          </div>
        ))}
      </div>

      {/* Graph + Inspect Panel */}
      <div className="flex gap-4">
        {/* Graph area */}
        <div className="flex-1 min-w-0">
          <Card className="bg-[#12141c] border-white/5 overflow-hidden">
            <CardContent className="p-0" ref={containerRef}>
              {loading ? (
                <div className="flex items-center justify-center h-[500px]">
                  <Skeleton className="h-full w-full bg-white/5" />
                </div>
              ) : !displayNodes.length ? (
                <div className="flex flex-col items-center justify-center h-[500px] text-white/20">
                  <Network className="h-12 w-12 mb-3" />
                  <p className="text-sm">Няма данни за визуализация</p>
                  <p className="text-xs mt-1">Съберете знания или стартирайте сканиране</p>
                </div>
              ) : (
                <svg
                  ref={svgRef}
                  width="100%"
                  height={svgSize.height}
                  viewBox={`0 0 ${svgSize.width} ${svgSize.height}`}
                  className="cursor-grab active:cursor-grabbing"
                  onWheel={handleWheel}
                  onMouseDown={(e) => {
                    if (e.target === svgRef.current) {
                      isDragging.current = true
                      dragStart.current = { x: e.clientX - pan.x, y: e.clientY - pan.y }
                      setSelectedNode(null)
                    }
                  }}
                >
                  <g transform={`translate(${pan.x},${pan.y}) scale(${zoom})`}>
                    {/* Links colored by type */}
                    {displayLinks.map((link, i) => {
                      const source = displayNodes.find(n => n.id === link.source)
                      const target = displayNodes.find(n => n.id === link.target)
                      if (!source || !target) return null
                      const isHighlighted = !hoveredNode ||
                        (link.source === hoveredNode || link.target === hoveredNode)
                      return (
                        <line
                          key={`link-${i}`}
                          x1={source.x} y1={source.y}
                          x2={target.x} y2={target.y}
                          stroke={getLinkColor(link, isHighlighted)}
                          strokeWidth={isHighlighted ? (link.strength || 0.5) * 2.5 : 0.5}
                          strokeLinecap="round"
                        />
                      )
                    })}
                    {/* Nodes */}
                    {displayNodes.map(node => {
                      const isHovered = hoveredNode === node.id
                      const isSelected = selectedNode?.id === node.id
                      const isConnected = connectedNodeIds?.has(node.id)
                      const isDimmed = connectedNodeIds && !isConnected
                      const color = getNodeColor(node)
                      const r = node.type === 'discovery' ? 8 : 6
                      return (
                        <g
                          key={node.id}
                          transform={`translate(${node.x},${node.y})`}
                          onMouseEnter={() => setHoveredNode(node.id)}
                          onMouseLeave={() => setHoveredNode(null)}
                          onMouseDown={handleMouseDown(node.id)}
                          onClick={handleNodeClick(node)}
                          style={{ cursor: 'pointer' }}
                          opacity={isDimmed ? 0.2 : 1}
                        >
                          {(isHovered || isSelected) && (
                            <circle r={r + 10} fill={color} opacity={0.08} />
                          )}
                          {isSelected && (
                            <circle r={r + 5} fill="none" stroke={color} strokeWidth={1.5} opacity={0.5} strokeDasharray="3,2" />
                          )}
                          <circle
                            r={isHovered || isSelected ? r + 2 : r}
                            fill={color}
                            stroke={isHovered || isSelected ? '#fff' : 'transparent'}
                            strokeWidth={isHovered || isSelected ? 1.5 : 0}
                            opacity={0.85}
                          />
                          {(isHovered || isConnected || isSelected) && node.label && (
                            <text
                              y={-r - 6}
                              textAnchor="middle"
                              fill="rgba(255,255,255,0.8)"
                              fontSize="10"
                              fontWeight={isHovered || isSelected ? 600 : 400}
                            >
                              {node.label.length > 35 ? node.label.substring(0, 35) + '...' : node.label}
                            </text>
                          )}
                          {node.type === 'discovery' && (isHovered || isSelected) && (
                            <text
                              y={r + 14}
                              textAnchor="middle"
                              fill={DISCOVERY_COLOR}
                              fontSize="8"
                              opacity={0.6}
                            >
                              ОТКРИТИЕ
                            </text>
                          )}
                        </g>
                      )
                    })}
                  </g>
                </svg>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Inspect Panel */}
        {selectedNode && (
          <div className="hidden md:block w-[320px] shrink-0">
            <Card className="bg-[#12141c] border-white/5 sticky top-4">
              <CardHeader className="pb-2 pt-4 px-4 flex flex-row items-center justify-between">
                <CardTitle className="text-sm font-medium text-white/70">Детайли на възел</CardTitle>
                <Button variant="ghost" size="icon" className="h-6 w-6 text-white/30 hover:text-white" onClick={() => setSelectedNode(null)}>
                  <X className="h-3.5 w-3.5" />
                </Button>
              </CardHeader>
              <CardContent className="px-4 pb-4 space-y-3">
                {/* Title */}
                <div>
                  <p className="text-[10px] text-white/30 mb-0.5">Заглавие</p>
                  <p className="text-sm font-medium text-white leading-snug">{selectedNode.fullTitle || selectedNode.label}</p>
                </div>

                {/* Domain badge + Type */}
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge
                    variant="outline"
                    className="text-[10px] px-1.5 py-0"
                    style={{ color: getNodeColor(selectedNode), borderColor: getNodeColor(selectedNode) + '40' }}
                  >
                    {selectedNode.domain}
                  </Badge>
                  <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-white/10 text-white/50">
                    {selectedNode.type === 'knowledge' ? 'Знание' : 'Откритие'}
                  </Badge>
                </div>

                {/* Knowledge-specific info */}
                {selectedNode.type === 'knowledge' && (
                  <>
                    {selectedNode.summary && (
                      <div>
                        <p className="text-[10px] text-white/30 mb-0.5">Резюме</p>
                        <p className="text-xs text-white/50 leading-relaxed">{selectedNode.summary}</p>
                      </div>
                    )}
                    {selectedNode.tags && (
                      <div>
                        <p className="text-[10px] text-white/30 mb-1">Тагове</p>
                        <div className="flex flex-wrap gap-1">
                          {(() => {
                            try {
                              const tags = JSON.parse(selectedNode.tags)
                              return tags.slice(0, 8).map((tag: string) => (
                                <Badge key={tag} variant="outline" className="text-[9px] px-1.5 py-0 border-white/5 text-white/25">{tag}</Badge>
                              ))
                            } catch { return null }
                          })()}
                        </div>
                      </div>
                    )}
                    {selectedNode.relevance !== undefined && selectedNode.relevance !== null && (
                      <div>
                        <p className="text-[10px] text-white/30 mb-1">Релевантност</p>
                        <div className="flex items-center gap-2">
                          <Progress value={selectedNode.relevance * 100} className="h-1.5 bg-white/5 flex-1" />
                          <span className="text-xs text-emerald-400 font-medium">{(selectedNode.relevance * 100).toFixed(0)}%</span>
                        </div>
                      </div>
                    )}
                  </>
                )}

                {/* Discovery-specific info */}
                {selectedNode.type === 'discovery' && (
                  <>
                    {selectedNode.description && (
                      <div>
                        <p className="text-[10px] text-white/30 mb-0.5">Описание</p>
                        <p className="text-xs text-white/50 leading-relaxed">{selectedNode.description}</p>
                      </div>
                    )}
                    <div className="flex items-center gap-2 flex-wrap">
                      {selectedNode.discoveryType && (
                        <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-white/10 text-amber-400/70">
                          {discoveryTypeLabels[selectedNode.discoveryType] || selectedNode.discoveryType}
                        </Badge>
                      )}
                      {selectedNode.status && (
                        <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-white/10 text-cyan-400/70">
                          {statusLabels[selectedNode.status] || selectedNode.status}
                        </Badge>
                      )}
                    </div>
                    {/* Scores */}
                    {(selectedNode.marketScore || selectedNode.riskScore || selectedNode.roiScore || selectedNode.feasibility) && (
                      <div className="space-y-1.5">
                        <p className="text-[10px] text-white/30">Оценки</p>
                        {selectedNode.marketScore !== null && selectedNode.marketScore !== undefined && (
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] text-white/40 w-16">Пазар</span>
                            <Progress value={selectedNode.marketScore} className="h-1 bg-white/5 flex-1" />
                            <span className="text-[10px] text-emerald-400 w-8 text-right">{selectedNode.marketScore}</span>
                          </div>
                        )}
                        {selectedNode.riskScore !== null && selectedNode.riskScore !== undefined && (
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] text-white/40 w-16">Риск</span>
                            <Progress value={selectedNode.riskScore} className="h-1 bg-white/5 flex-1" />
                            <span className="text-[10px] text-red-400 w-8 text-right">{selectedNode.riskScore}</span>
                          </div>
                        )}
                        {selectedNode.roiScore !== null && selectedNode.roiScore !== undefined && (
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] text-white/40 w-16">ROI</span>
                            <Progress value={selectedNode.roiScore} className="h-1 bg-white/5 flex-1" />
                            <span className="text-[10px] text-cyan-400 w-8 text-right">{selectedNode.roiScore}</span>
                          </div>
                        )}
                        {selectedNode.feasibility !== null && selectedNode.feasibility !== undefined && (
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] text-white/40 w-16">Осъществим.</span>
                            <Progress value={selectedNode.feasibility} className="h-1 bg-white/5 flex-1" />
                            <span className="text-[10px] text-violet-400 w-8 text-right">{selectedNode.feasibility}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}

                {/* Connected neighbors */}
                {(() => {
                  const neighbors = getNeighborNodes(selectedNode.id)
                  if (neighbors.length === 0) return null
                  return (
                    <div>
                      <p className="text-[10px] text-white/30 mb-1.5">Свързани възли ({neighbors.length})</p>
                      <div className="space-y-1 max-h-48 overflow-y-auto custom-scrollbar">
                        {neighbors.map(nb => (
                          <div
                            key={nb.id}
                            className="flex items-center gap-2 p-1.5 rounded bg-white/[0.02] hover:bg-white/[0.04] cursor-pointer transition-colors"
                            onClick={() => setSelectedNode(nb)}
                          >
                            <div
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: getNodeColor(nb) }}
                            />
                            <span className="text-[11px] text-white/50 truncate">{nb.label}</span>
                            <Badge variant="outline" className="text-[8px] px-1 py-0 border-white/5 text-white/25 shrink-0 ml-auto">
                              {nb.type === 'knowledge' ? 'Знание' : 'Откр.'}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </div>
                  )
                })()}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Mobile Inspect Panel (overlay) */}
        {selectedNode && (
          <div className="md:hidden fixed inset-0 z-50 bg-black/60 flex items-end" onClick={() => setSelectedNode(null)}>
            <div
              className="w-full max-h-[70vh] overflow-y-auto bg-[#12141c] border-t border-white/10 rounded-t-xl p-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-10 h-1 rounded-full bg-white/20 mx-auto mb-4" />
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-[10px] px-1.5 py-0" style={{ color: getNodeColor(selectedNode), borderColor: getNodeColor(selectedNode) + '40' }}>{selectedNode.domain}</Badge>
                    <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-white/10 text-white/50">
                      {selectedNode.type === 'knowledge' ? 'Знание' : 'Откритие'}
                    </Badge>
                  </div>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-white/30" onClick={() => setSelectedNode(null)}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
                <p className="text-sm font-medium text-white">{selectedNode.fullTitle || selectedNode.label}</p>
                {selectedNode.type === 'knowledge' && selectedNode.summary && (
                  <p className="text-xs text-white/50 leading-relaxed">{selectedNode.summary}</p>
                )}
                {selectedNode.type === 'discovery' && selectedNode.description && (
                  <p className="text-xs text-white/50 leading-relaxed">{selectedNode.description}</p>
                )}
                {(() => {
                  const neighbors = getNeighborNodes(selectedNode.id)
                  if (neighbors.length === 0) return null
                  return (
                    <div>
                      <p className="text-[10px] text-white/30 mb-1">Свързани възли ({neighbors.length})</p>
                      <div className="space-y-1">
                        {neighbors.map(nb => (
                          <div key={nb.id} className="flex items-center gap-2 p-1.5 rounded bg-white/[0.02] cursor-pointer" onClick={() => setSelectedNode(nb)}>
                            <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: getNodeColor(nb) }} />
                            <span className="text-[11px] text-white/50 truncate">{nb.label}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )
                })()}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
