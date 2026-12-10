import { createHmac, timingSafeEqual } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'

type Request = { method?: string; headers: Record<string, string | string[] | undefined>; body?: unknown }
type Response = { status: (code: number) => Response; json: (body: unknown) => void }
type TelegramUser = { id: number; username?: string; first_name?: string }

function verifyInitData(initData: string, botToken: string): TelegramUser | null {
  const params = new URLSearchParams(initData)
  const receivedHash = params.get('hash')
  const authDate = Number(params.get('auth_date'))
  const userValue = params.get('user')
  if (!receivedHash || !/^[a-f0-9]{64}$/i.test(receivedHash) || !authDate || !userValue) return null
  const ageSeconds = Math.floor(Date.now() / 1000) - authDate
  if (ageSeconds < -60 || ageSeconds > 3600) return null
  const dataCheckString = [...params.entries()].filter(([key]) => key !== 'hash').sort(([a], [b]) => a.localeCompare(b)).map(([key, value]) => `${key}=${value}`).join('\n')
  const secretKey = createHmac('sha256', 'WebAppData').update(botToken).digest()
  const expected = createHmac('sha256', secretKey).update(dataCheckString).digest()
  const supplied = Buffer.from(receivedHash, 'hex')
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return null
  try { return JSON.parse(userValue) as TelegramUser } catch { return null }
}

export default async function handler(req: Request, res: Response) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST so‘rovi kerak.' })
  const token = process.env.TELEGRAM_BOT_TOKEN
  const channelId = process.env.TELEGRAM_CHANNEL_ID
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
  const anonKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!token || !channelId || !url || !anonKey || !serviceKey) return res.status(503).json({ error: 'Server env sozlamalari to‘liq emas.' })

  const authHeader = req.headers.authorization
  const bearer = Array.isArray(authHeader) ? authHeader[0] : authHeader
  const accessToken = bearer?.startsWith('Bearer ') ? bearer.slice(7) : ''
  if (!accessToken) return res.status(401).json({ error: 'Profil sessiyasi topilmadi.' })

  const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body as { initData?: string } | undefined
  const initData = body?.initData
  if (typeof initData !== 'string' || initData.length > 10_000) return res.status(400).json({ error: 'Telegram Mini App initData yo‘q.' })
  const telegramUser = verifyInitData(initData, token)
  if (!telegramUser?.id) return res.status(401).json({ error: 'Telegram imzosi yaroqsiz yoki sessiya eskirgan.' })

  const publicClient = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } })
  const { data: authData, error: authError } = await publicClient.auth.getUser(accessToken)
  if (authError || !authData.user) return res.status(401).json({ error: 'Supabase foydalanuvchi sessiyasi yaroqsiz.' })

  const telegramResponse = await fetch(`https://api.telegram.org/bot${token}/getChatMember?chat_id=${encodeURIComponent(channelId)}&user_id=${telegramUser.id}`)
  if (!telegramResponse.ok) return res.status(502).json({ error: 'Telegram tekshiruv xizmati javob bermadi.' })
  const telegramResult = await telegramResponse.json() as { ok: boolean; result?: { status?: string; is_member?: boolean }; description?: string }
  const member = telegramResult.ok && (['creator', 'administrator', 'member'].includes(telegramResult.result?.status ?? '') || (telegramResult.result?.status === 'restricted' && telegramResult.result.is_member === true))
  if (!member) return res.status(403).json({ error: 'Kanalga a’zo ekaningiz tasdiqlanmadi.' })

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
  const { error: linkError } = await admin.from('profiles').update({ telegram_id: telegramUser.id }).eq('id', authData.user.id)
  if (linkError) return res.status(409).json({ error: 'Bu Telegram ID boshqa profilga bog‘langan yoki profil topilmadi.' })
  const { data: reward, error: rewardError } = await admin.rpc('award_task_reward', { p_user_id: authData.user.id, p_task_id: 'telegram-channel' })
  if (rewardError) return res.status(500).json({ error: 'Mukofotni hisobga yozib bo‘lmadi.' })
  return res.status(200).json({ ok: true, awardedCoins: Number(reward) || 0 })
}

