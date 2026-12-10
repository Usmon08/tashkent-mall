import { useCallback, useEffect, useRef, useState } from 'react'
import type { RealtimeChannel } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'

export type MallPlayer = { character?: string | null; userId: string; username: string; floor: number; x: number; z: number; updatedAt: number; isOwner?: boolean; isVip?: boolean }
export type MallChatMessage = { id: string; userId: string; username: string; text: string; createdAt: number }
export type MallReaction = { userId: string; emoji: string; expiresAt: number }

export function useMallPresence(floor: number, userId: string | null, username: string, character: string | null, enabled: boolean, isOwner: boolean, isVip: boolean) {
  const [players, setPlayers] = useState<MallPlayer[]>([])
  const [connected, setConnected] = useState(false)
  const [messages, setMessages] = useState<MallChatMessage[]>([])
  const [reactions, setReactions] = useState<MallReaction[]>([])
  const channelRef = useRef<RealtimeChannel | null>(null)
  const positionRef = useRef({ x: 0, z: 2 })
  const lastSentRef = useRef(0)
  const usernameRef = useRef(username)
  const lastSocialSend = useRef(0)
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
    channel.on('broadcast', { event: 'position' }, accept)
    channel.on('broadcast', { event: 'chat' }, ({ payload }) => {
      const item = payload as MallChatMessage
      if (!item || typeof item.text !== 'string' || typeof item.userId !== 'string' || item.text.length > 180 || Date.now() - item.createdAt > 60_000) return
      setMessages((current) => [...current, item].slice(-40))
    })
    channel.on('broadcast', { event: 'reaction' }, ({ payload }) => {
      const item = payload as MallReaction
      if (!item || !['👋','🔥','❤️','💰'].includes(item.emoji) || typeof item.userId !== 'string') return
      setReactions((current) => [...current.filter((reaction) => reaction.userId !== item.userId), { ...item, expiresAt: Date.now() + 4000 }])
      window.setTimeout(() => setReactions((current) => current.filter((reaction) => reaction.userId !== item.userId)), 4100)
    })
    channel.subscribe(async (status) => {
      if (disposed) return
      setConnected(status === 'SUBSCRIBED')
      if (status !== 'SUBSCRIBED') return
      await channel.track({ username: usernameRef.current, floor: floor + 1, isOwner, isVip })
      const pos = positionRef.current
      await channel.send({ type: 'broadcast', event: 'position', payload: { userId, username: usernameRef.current, floor, ...pos, updatedAt: Date.now(), character, isOwner, isVip } })
    })
    const heartbeat = window.setInterval(() => {
      const pos = positionRef.current
      void channel.send({ type: 'broadcast', event: 'position', payload: { userId, username: usernameRef.current, floor, ...pos, updatedAt: Date.now(), character, isOwner, isVip } })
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
  }, [enabled, floor, userId, character, isOwner, isVip])

  const publishPosition = useCallback((x: number, z: number) => {
    positionRef.current = { x, z }
    const now = Date.now()
    if (!channelRef.current || now - lastSentRef.current < 180) return
    lastSentRef.current = now
    void channelRef.current.send({ type: 'broadcast', event: 'position', payload: { userId, username: usernameRef.current, floor, x, z, updatedAt: now, isOwner, isVip } })
  }, [floor, userId, character, isOwner, isVip])

  const sendChat = useCallback((text: string) => {
    const clean = text.trim().replace(/[\u0000-\u001f]/g, '').slice(0, 180), channel = channelRef.current
    if (!clean || !channel || !userId || Date.now() - lastSocialSend.current < 800) return false
    lastSocialSend.current = Date.now()
    const item: MallChatMessage = { id: crypto.randomUUID(), userId, username: usernameRef.current.slice(0, 24), text: clean, createdAt: Date.now() }
    setMessages((current) => [...current, item].slice(-40))
    void channel.send({ type: 'broadcast', event: 'chat', payload: item })
    return true
  }, [userId])

  const sendReaction = useCallback((emoji: string) => {
    const channel = channelRef.current
    if (!channel || !userId || !['👋','🔥','❤️','💰'].includes(emoji) || Date.now() - lastSocialSend.current < 350) return
    lastSocialSend.current = Date.now()
    const item: MallReaction = { userId, emoji, expiresAt: Date.now() + 4000 }
    void channel.send({ type: 'broadcast', event: 'reaction', payload: item })
  }, [userId])

  return { players, publishPosition, connected, messages, reactions, sendChat, sendReaction }
}
