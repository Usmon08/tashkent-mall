import { createClient } from '@supabase/supabase-js'

const enabled = import.meta.env.PROD || import.meta.env.VITE_ENABLE_TEST_AUTH === 'true'
const url = enabled ? import.meta.env.VITE_SUPABASE_URL : undefined
const anonKey = enabled ? import.meta.env.VITE_SUPABASE_ANON_KEY : undefined

export const supabase = url && anonKey
  ? createClient(url, anonKey, { auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'orbit-user-session' } })
  : null

export const telegramChannelUrl = import.meta.env.VITE_TELEGRAM_CHANNEL_URL || 'https://t.me/'


export function authRedirectUrl() {
  const url = new URL(location.pathname,location.origin)
  const params = new URLSearchParams(location.search)
  for (const key of ['store','product','ref']) {
    const value=params.get(key)
    if(value) url.searchParams.set(key,value)
  }
  return url.toString()
}

export async function googleAuthAvailable() {
  if(!url || !anonKey) return false
  const response=await fetch(url+'/auth/v1/settings',{headers:{apikey:anonKey},signal:AbortSignal.timeout(10000)})
  if(!response.ok) throw new Error('Google kirishini tekshirib bo‘lmadi. Qayta urining.')
  const settings=await response.json()
  return settings.external?.google===true
}

