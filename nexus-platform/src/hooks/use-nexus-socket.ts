'use client'

import { useEffect, useRef } from 'react'
import { io, Socket } from 'socket.io-client'
import { useNexusStore } from '@/store/nexus-store'

const TYPE_MESSAGES: Record<string, string> = {
  connected: 'Успешна връзка с NEXUS WebSocket',
  scan_complete: 'Сканирането приключи',
  discovery_created: 'Ново откритие е създадено',
  analysis_complete: 'Анализът приключи',
  knowledge_fetched: 'Нови знания са извлечени от външен източник',
  evolution_complete: 'Evolution Engine приключи еволюция',
  agent_toggled: 'Статус на AI агент е променен',
}

export function useNexusSocket() {
  const addNotification = useNexusStore((s) => s.addNotification)
  const setWsConnected = useNexusStore((s) => s.setWsConnected)
  const socketRef = useRef<Socket | null>(null)

  useEffect(() => {
    const socket = io('/?XTransformPort=3003', {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 2000,
    })
    socketRef.current = socket

    socket.on('connect', () => {
      console.log('[NEXUS Socket] Connected')
      setWsConnected(true)
    })

    socket.on('disconnect', (reason) => {
      console.log('[NEXUS Socket] Disconnected:', reason)
      setWsConnected(false)
    })

    socket.on('nexus:event', (event: { type: string; data?: Record<string, unknown>; timestamp: string }) => {
      const messageType = TYPE_MESSAGES[event.type] || `Събитие: ${event.type}`
      let detail = messageType

      if (event.type === 'scan_complete' && event.data) {
        const d = event.data as { newDiscoveries?: number; agentsActive?: number }
        detail = `Сканирането приключи — ${d.newDiscoveries ?? 0} нови открития, ${d.agentsActive ?? 0} активни агенти`
      }

      addNotification({
        type: event.type,
        message: detail,
        timestamp: event.timestamp || new Date().toISOString(),
      })
    })

    return () => {
      setWsConnected(false)
      socket.disconnect()
      socketRef.current = null
    }
  }, [addNotification, setWsConnected])

  return socketRef
}
