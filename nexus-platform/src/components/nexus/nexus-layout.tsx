'use client'

import React from 'react'
import { useNexusStore, type NexusView } from '@/store/nexus-store'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  LayoutDashboard, Lightbulb, Database, Bot, Zap, TrendingUp, Target, Dna, Network, Settings, Radio, Menu, X, Activity, LogOut, User, ChevronUp,
} from 'lucide-react'

const NAV_ITEMS: { id: NexusView; label: string; icon: React.ElementType; engine?: string }[] = [
  { id: 'overview', label: 'Обзор', icon: LayoutDashboard },
  { id: 'discoveries', label: 'Открития', icon: Lightbulb, engine: 'Discovery' },
  { id: 'knowledge', label: 'База знания', icon: Database, engine: 'Знания' },
  { id: 'agents', label: 'AI Агенти', icon: Bot, engine: 'Агенти' },
  { id: 'innovation', label: 'Innovation Engine', icon: Zap, engine: 'Модул 4' },
  { id: 'business', label: 'Business Engine', icon: TrendingUp, engine: 'Модул 5' },
  { id: 'strategic', label: 'Strategic Engine', icon: Target, engine: 'Модул 6' },
  { id: 'evolution', label: 'Evolution Engine', icon: Dna, engine: 'Модул 7' },
  { id: 'knowledge-graph', label: 'Knowledge Graph', icon: Network, engine: 'Граф' },
  { id: 'settings', label: 'Настройки', icon: Settings },
]

interface NexusSidebarProps {
  user: { email: string; name: string } | null
  onLogout: () => void
}

export function NexusSidebar({ user, onLogout }: NexusSidebarProps) {
  const { activeView, setActiveView, sidebarOpen, setSidebarOpen, wsConnected } = useNexusStore()
  const userInitial = user?.name ? user.name.charAt(0).toUpperCase() : '?'

  return (
    <>
      <Button variant="ghost" size="icon" className="fixed top-3 left-3 z-50 md:hidden text-white/70 hover:text-white hover:bg-white/10"
        onClick={() => setSidebarOpen(!sidebarOpen)}>
        {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </Button>

      {sidebarOpen && <div className="fixed inset-0 z-30 bg-black/50 md:hidden" onClick={() => setSidebarOpen(false)} />}

      <aside className={`fixed top-0 left-0 z-40 h-full w-64 bg-[#0c0e14] border-r border-white/5 transform transition-transform duration-200 ease-in-out md:relative md:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex flex-col h-full">
          <div className="p-4 pb-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-400 to-cyan-400 flex items-center justify-center">
                <Activity className="h-4 w-4 text-black" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-white tracking-tight">NEXUS</h1>
                <p className="text-[10px] text-white/40 -mt-0.5 tracking-widest uppercase">Discovery Engine</p>
              </div>
            </div>
          </div>

          <Separator className="bg-white/5" />

          <ScrollArea className="flex-1 py-2">
            <nav className="px-2 space-y-0.5">
              {NAV_ITEMS.map((item) => {
                const isActive = activeView === item.id
                return (
                  <button key={item.id} onClick={() => { setActiveView(item.id); if (window.innerWidth < 768) setSidebarOpen(false) }}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all duration-150 group ${isActive ? 'bg-emerald-500/15 text-emerald-400' : 'text-white/50 hover:text-white/80 hover:bg-white/5'}`}>
                    <item.icon className={`h-4 w-4 ${isActive ? 'text-emerald-400' : 'text-white/30 group-hover:text-white/50'}`} />
                    <span className="flex-1 text-left">{item.label}</span>
                    {item.engine && <Badge variant="outline" className="text-[9px] px-1.5 py-0 border-white/10 text-white/30">{item.engine}</Badge>}
                  </button>
                )
              })}
            </nav>
          </ScrollArea>

          {user ? (
            <div className="border-t border-white/5">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="w-full flex items-center gap-3 px-4 py-3 hover:bg-white/5 transition-colors cursor-pointer">
                    <div className="w-8 h-8 rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 text-sm font-semibold shrink-0">{userInitial}</div>
                    <div className="flex-1 min-w-0 text-left">
                      <p className="text-sm font-medium text-white truncate">{user.name}</p>
                      <p className="text-xs text-white/40 truncate">{user.email}</p>
                    </div>
                    <ChevronUp className="h-4 w-4 text-white/30 shrink-0" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" side="top" className="w-56 bg-[#12131a] border-white/10 text-white">
                  <DropdownMenuLabel className="flex items-center gap-2 text-sm font-semibold"><User className="h-4 w-4 text-emerald-400" /> Профил</DropdownMenuLabel>
                  <DropdownMenuSeparator className="bg-white/10" />
                  <DropdownMenuItem className="cursor-pointer hover:bg-white/5"><p className="text-sm text-white/70">{user.name}</p></DropdownMenuItem>
                  <DropdownMenuItem className="cursor-pointer hover:bg-white/5"><p className="text-xs text-white/40">{user.email}</p></DropdownMenuItem>
                  <DropdownMenuSeparator className="bg-white/10" />
                  <DropdownMenuItem onClick={onLogout} className="cursor-pointer hover:bg-red-500/10 text-red-400">
                    <LogOut className="h-4 w-4 mr-2" /> Изход
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ) : null}

          <div className="p-3 border-t border-white/5">
            <div className="flex items-center gap-2 text-xs text-white/30">
              <span className={`h-2 w-2 rounded-full shrink-0 ${wsConnected ? 'bg-emerald-500' : 'bg-red-500'}`} />
              <Radio className={`h-3 w-3 ${wsConnected ? 'text-emerald-500 animate-pulse' : 'text-red-500/50'}`} />
              <span>Двигателят е активен</span>
            </div>
          </div>
        </div>
      </aside>
    </>
  )
}