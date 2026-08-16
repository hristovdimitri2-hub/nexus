import { create } from 'zustand'

export type NexusView =
  | 'overview'
  | 'discoveries'
  | 'knowledge'
  | 'agents'
  | 'innovation'
  | 'business'
  | 'strategic'
  | 'evolution'
  | 'knowledge-graph'
  | 'settings'

export interface NexusNotification {
  id: string
  type: string
  message: string
  timestamp: string
  read: boolean
}

interface DashboardStats {
  totalDiscoveries: number
  totalKnowledge: number
  totalAgents: number
  totalAnalyses: number
  recentDiscoveries: any[]
  domainDistribution: { domain: string; _count: number }[]
  discoveryTypeBreakdown: { type: string; _count: number }[]
  engineStatus: Record<string, string>
  avgScores: { market: number; risk: number; roi: number; feasibility: number }
}

interface NexusState {
  activeView: NexusView
  sidebarOpen: boolean
  dashboardStats: DashboardStats | null
  isScanning: boolean
  analysisResult: string | null
  isAnalyzing: boolean
  notifications: NexusNotification[]
  wsConnected: boolean

  setActiveView: (view: NexusView) => void
  setSidebarOpen: (open: boolean) => void
  setDashboardStats: (stats: DashboardStats) => void
  setScanning: (scanning: boolean) => void
  setAnalysisResult: (result: string | null) => void
  setAnalyzing: (analyzing: boolean) => void
  addNotification: (notification: Omit<NexusNotification, 'id' | 'read'>) => void
  markNotificationRead: (id: string) => void
  clearNotifications: () => void
  setWsConnected: (connected: boolean) => void
}

export const useNexusStore = create<NexusState>((set) => ({
  activeView: 'overview',
  sidebarOpen: true,
  dashboardStats: null,
  isScanning: false,
  analysisResult: null,
  isAnalyzing: false,
  notifications: [],
  wsConnected: false,

  setActiveView: (view) => set({ activeView: view }),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  setDashboardStats: (stats) => set({ dashboardStats: stats }),
  setScanning: (scanning) => set({ isScanning: scanning }),
  setAnalysisResult: (result) => set({ analysisResult: result }),
  setAnalyzing: (analyzing) => set({ isAnalyzing: analyzing }),
  addNotification: (notification) =>
    set((state) => ({
      notifications: [
        {
          ...notification,
          id: crypto.randomUUID(),
          read: false,
        },
        ...state.notifications,
      ].slice(0, 50), // keep max 50 notifications
    })),
  markNotificationRead: (id) =>
    set((state) => ({
      notifications: state.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n
      ),
    })),
  clearNotifications: () => set({ notifications: [] }),
  setWsConnected: (connected) => set({ wsConnected: connected }),
}))
