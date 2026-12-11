import { createClient } from '@supabase/supabase-js'

const enabled = import.meta.env.VITE_ENABLE_TEST_AUTH === 'true'
const url = enabled ? import.meta.env.VITE_SUPABASE_URL : undefined
const anonKey = enabled ? import.meta.env.VITE_SUPABASE_ANON_KEY : undefined

export const supabase = url && anonKey
  ? createClient(url, anonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'orbit-user-session' } })
  : null

export const telegramChannelUrl = import.meta.env.VITE_TELEGRAM_CHANNEL_URL || 'https://t.me/'

