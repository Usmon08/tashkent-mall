/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string
  readonly VITE_SUPABASE_ANON_KEY?: string
  readonly VITE_TELEGRAM_CHANNEL_URL?: string
}

interface ImportMeta { readonly env: ImportMetaEnv }

interface Window {
  Telegram?: { WebApp?: { initData?: string; initDataUnsafe?: { user?: { id?: number } } } }
}

