/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string
  readonly VITE_SUPABASE_ANON_KEY?: string
  readonly VITE_TELEGRAM_CHANNEL_URL?: string
}

interface ImportMeta { readonly env: ImportMetaEnv }

interface Window {
  Telegram?: { WebApp?: {
    initData?: string
    initDataUnsafe?: { user?: { id?: number; first_name?: string; last_name?: string; username?: string }; start_param?: string }
    ready?: () => void; expand?: () => void; disableVerticalSwipes?: () => void
    BackButton?: { show: () => void; hide: () => void; onClick: (fn: () => void) => void; offClick: (fn: () => void) => void }
    onEvent?: (event: string, fn: () => void) => void; offEvent?: (event: string, fn: () => void) => void
    safeAreaInset?: { top: number; bottom: number }; contentSafeAreaInset?: { top: number; bottom: number }
  } }
}

