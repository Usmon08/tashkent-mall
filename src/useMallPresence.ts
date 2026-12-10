import { useCallback, useEffect, useRef, useState } from 'react'
import type { RealtimeChannel } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'

export type MallPlayer = { userId: string; username: string; floor: number; x: number; z: number; updatedAt: number }

export function useMallPresence(floor: number, userId: string | null, username: string, enabled: boolean) {
  const [players, setPlayers] = useState<MallPlayer[]>([])
  const [connected, setConnected] = useState(false)
  const channelRef = useRef<RealtimeChannel | null>(null)
  const positionRef = useRef({ x: 0, z: 2 })
  const lastSentRef = useRef(0)
  const usernameRef = useRef(username)
  usernameRef.current = username

  useEffect(() => {
    setPlayers([])
    setConnected(false)
    if (!supabase || !enabled || !userId) return
    let disposed = false
    const channel = supabase.channel(`mall-floor-${floor + 1}`, {
      config: { private: true, presence: { key: userId }, broadcast: { self: false, ack: false } },
    })
    channelRef.current = channel
    const accept = (payload: unknown) => {
      const player = (payload as { payload?: Partial<MallPlayer> })?.payload
      if (!player || typeof player.userId !== 'string' || player.userId === userId || player.floor !== floor) return
      if (!Number.isFinite(player.x) || !Number.isFinite(player.z) || !Number.isFinite(player.updatedAt)) return
      if (Math.abs(Date.now() - player.updatedAt!) > 5000) return
      if (Math.abs(player.x!) > 22 || Math.abs(player.z!) > 22) return
      if (typeof player.username !== 'string' || !player.username.trim()) return
      setPlayers((current) => [...current.filter((item) => item.userId !== player.userId), player as MallPlayer])
    }
    channel.on('broadcast', { event: 'position' }, accept).subscribe(async (status) => {
      if (disposed) return
      setConnected(status === 'SUBSCRIBED')
      if (status !== 'SUBSCRIBED') return
      await channel.track({ username: usernameRef.current, floor: floor + 1 })
      const pos = positionRef.current
      await channel.send({ type: 'broadcast', event: 'position', payload: { userId, username: usernameRef.current, floor, ...pos, updatedAt: Date.now() } })
    })
    const heartbeat = window.setInterval(() => {
      const pos = positionRef.current
      void channel.send({ type: 'broadcast', event: 'position', payload: { userId, username: usernameRef.current, floor, ...pos, updatedAt: Date.now() } })
      const cutoff = Date.now() - 3500
      setPlayers((current) => current.filter((item) => item.updatedAt > cutoff))
    }, 1000)
    return () => {
      disposed = true
      setConnected(false)
      window.clearInterval(heartbeat)
      channelRef.current = null
      void supabase?.removeChannel(channel)
    }
  }, [enabled, floor, userId])

  const publishPosition = useCallback((x: number, z: number) => {
    positionRef.current = { x, z }
    const now = Date.now()
    if (!channelRef.current || now - lastSentRef.current < 180) return
    lastSentRef.current = now
    void channelRef.current.send({ type: 'broadcast', event: 'position', payload: { userId, username: usernameRef.current, floor, x, z, updatedAt: now } })
  }, [floor, userId])

  return { players, publishPosition, connected }
}

