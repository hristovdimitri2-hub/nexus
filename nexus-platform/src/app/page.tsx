'use client'

import React, { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useNexusStore } from '@/store/nexus-store'
import { useNexusSocket } from '@/hooks/use-nexus-socket'
import { NexusSidebar } from '@/components/nexus/nexus-layout'
import { NexusOverview } from '@/components/nexus/nexus-overview'
import { NexusDiscoveries } from '@/components/nexus/nexus-discoveries'
import { NexusKnowledge } from '@/components/nexus/nexus-knowledge'
import { NexusAgents } from '@/components/nexus/nexus-agents'
import { NexusInnovation } from '@/components/nexus/nexus-innovation'
import { NexusBusiness, NexusStrategic } from '@/components/nexus/nexus-engines'
import { NexusEvolution as NexusEvolutionReal } from '@/components/nexus/nexus-evolution-real'
import { NexusKnowledgeGraph } from '@/components/nexus/nexus-knowledge-graph'
import { NexusSettings } from '@/components/nexus/nexus-settings'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Badge } from '@/components/ui/badge'
import { Bell, Check, Trash2, Radio, LogOut, Loader2 } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { bg } from 'date-fns/locale'

const VIEW_MAP: Record<string, React.ComponentType> = {
  overview: NexusOverview,
  discoveries: NexusDiscoveries,
  knowledge: NexusKnowledge,
  agents: NexusAgents,
  innovation: NexusInnovation,
  business: NexusBusiness,
  strategic: NexusStrategic,
  evolution: NexusEvolutionReal,
  'knowledge-graph': NexusKnowledgeGraph,
  settings: NexusSettings,
}

function NotificationBell() {
  const { notifications, markNotificationRead, clearNotifications } = useNexusStore()
  const unreadCount = notifications.filter((n) => !n.read).length
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="relative p-2 rounded-lg text-white/40 hover:text-emerald-400 hover:bg-white/5 transition-colors" aria-label="Notifications">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <Badge className="absolute -top-1 -right-1 h-5 min-w-5 px-1.5 text-[10px] font-bold bg-emerald-500 hover:bg-emerald-500 text-white border-0 rounded-full flex items-center justify-center">
              {unreadCount > 99 ? '99+' : unreadCount}
            </Badge>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 bg-[#12131a] border-white/10 text-white">
        <DropdownMenuLabel className="flex items-center justify-between text-sm font-semibold text-white">
          <span>Notifications</span>
          {notifications.length > 0 && (
            <button onClick={(e) => { e.preventDefault(); clearNotifications() }} className="text-xs text-white/40 hover:text-red-400 flex items-center gap-1">
              <Trash2 className="h-3 w-3" /> Clear
            </button>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="bg-white/10" />
        <div className="max-h-80 overflow-y-auto">
          {notifications.length === 0 ? (
            <div className="py-6 text-center text-sm text-white/30">No notifications</div>
          ) : notifications.slice(0, 20).map((n) => (
            <DropdownMenuItem key={n.id} onClick={() => markNotificationRead(n.id)} className="flex items-start gap-3 p-3 cursor-pointer hover:bg-white/5">
              <div className="flex-1 min-w-0">
                <p className={`text-sm leading-snug ${n.read ? 'text-white/40' : 'text-white/80'}`}>{n.message}</p>
                <p className="text-xs text-white/25 mt-1">{formatDistanceToNow(new Date(n.timestamp), { addSuffix: true, locale: bg })}</p>
              </div>
              {!n.read && <div className="mt-0.5 w-2 h-2 rounded-full bg-emerald-400 shrink-0" />}
              {n.read && <Check className="h-3.5 w-3.5 text-white/20 mt-0.5 shrink-0" />}
            </DropdownMenuItem>
          ))}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export default function Home() {
  const { activeView } = useNexusStore()
  const ActiveComponent = VIEW_MAP[activeView] || NexusOverview
  const router = useRouter()
  const [user, setUser] = useState<{ email: string; name: string } | null>(null)
  const [authLoading, setAuthLoading] = useState(true)

  useNexusSocket()

  const checkAuth = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/login')
      const data = await res.json()
      if (data.user) setUser(data.user)
      else router.push('/login')
    } catch { router.push('/login') }
    finally { setAuthLoading(false) }
  }, [router])

  useEffect(() => { checkAuth() }, [checkAuth])

  const handleLogout = async () => {
    await fetch('/api/auth/login', { method: 'DELETE' })
    router.push('/login')
  }

  if (authLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#0a0b10]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-400 flex items-center justify-center animate-pulse">
            <Radio className="h-5 w-5 text-black" />
          </div>
          <p className="text-sm text-white/40">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#0a0b10]">
      <NexusSidebar user={user} onLogout={handleLogout} />
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-6xl mx-auto p-4 md:p-6 lg:p-8">
          <div className="flex items-center justify-end gap-2 mb-4">
            {user && (
              <span className="text-xs text-white/30 hidden sm:inline">{user.name}</span>
            )}
            <NotificationBell />
          </div>
          <ActiveComponent />
        </div>
      </main>
    </div>
  )
}