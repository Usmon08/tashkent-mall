import { characterByName } from './characters'
import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { commerceError, validateProduct } from './commerce'
import { Product, starterProducts, tasks } from './catalog'
import { supabase } from './lib/supabase'
import { stores, type StorefrontData } from './types'
import { presentStores } from './brands'

export type SyncMode = 'connecting' | 'local' | 'online' | 'offline'
type MallData = {
  coins: number
  products: Product[]
  storefronts: Record<string, StorefrontData>
  paymentRequests: { id: string; target_id: string; status: string; amount: number; currency: string; created_at: string }[]
  referralCode: string
  checkinStreak: number
  promoSlots: { slot_key: 'atrium' | 'escalator'; store_id: string | null; ends_at: string | null }[]
  completedTaskIds: string[]
  visitedStoreIds: string[]
  foundCoinIds: string[]
  claimedStoreIds: string[]
  ownedStoreIds: string[]
  ownedCosmeticIds: string[]
  userId: string | null
  username: string
  character: string | null
  syncMode: SyncMode
  syncError: string | null
}

type TaskResult = { ok: boolean; message: string }
type MallContextValue = MallData & {
  visitStore: (id: string) => Promise<void>
  collectCoin: (id: string) => Promise<void>
  completeTask: (id: string) => Promise<void>
  verifySubscription: () => Promise<TaskResult>
  claimStore: (id: string) => Promise<boolean>
  buyCosmetic: (id: string, cost: number) => Promise<void>
  saveProduct: (product: Product) => Promise<void>
  deleteProduct: (id: string) => Promise<void>
  saveStorefront: (id: string, data: StorefrontData) => Promise<void>
  requestPayment: (type: 'store' | 'product' | 'other', id: string, amount: number, currency: 'UZS' | 'COIN' | 'STARS', provider: 'manual' | 'click' | 'payme' | 'telegram_stars', contact: string) => Promise<void>
  claimDailyReward: () => Promise<number>
  trackEvent: (storeId: string, event: 'store_visit' | 'product_click' | 'order_click', productId?: string) => Promise<void>
  claimCheckin: () => Promise<{ streak: number; reward: number; already: boolean }>
  applyReferral: (code: string) => Promise<number>
  chooseCharacter: (name: string) => Promise<void>
  setUsername: (name: string) => Promise<void>
  claimPromo: (slot: 'atrium' | 'escalator', storeId: string) => Promise<void>
  clearSyncError: () => void
}

const STORAGE_KEY = 'orbit-candidate-guest-v1'
const initialData: MallData = {
  coins: supabase ? 0 : 120, products: starterProducts.map((product) => ({ ...product, isDemo: true })), storefronts: {}, paymentRequests: [], referralCode: '', checkinStreak: 0, promoSlots: [],
  completedTaskIds: [], visitedStoreIds: [], foundCoinIds: [], claimedStoreIds: [], ownedStoreIds: [],
  ownedCosmeticIds: [], userId: null, character: null, username: 'Mehmon', syncMode: supabase ? 'connecting' : 'local', syncError: null,
}
const MallContext = createContext<MallContextValue | null>(null)

function loadData(): MallData {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (!saved) return initialData
    const data = JSON.parse(saved) as Partial<MallData>
    if (data.userId) return initialData
    if (supabase) return { ...initialData, character: characterByName(data.character)?.name ?? null, username: typeof data.username === 'string' ? data.username.slice(0, 32) : 'Mehmon' }
    return {
      ...initialData, ...data, character: characterByName(data.character)?.name ?? null,
      products: Array.isArray(data.products) ? data.products.map(item => ({ ...item, isDemo: true })) : initialData.products,
      coins: Number.isFinite(data.coins) ? Math.max(0, Number(data.coins)) : initialData.coins,
      syncMode: supabase ? 'connecting' : 'local', syncError: null,
    }
  } catch { return initialData }
}

function message(error: unknown) {
  return error instanceof Error ? error.message : 'So‘rov bajarilmadi. Birozdan keyin qayta urinib ko‘ring.'
}

export function MallProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<MallData>(loadData)
  const mounted = useRef(true)
  const revision = useRef(0)

  const sharedCatalog = async () => {
    if (!supabase) throw new Error('Baza sozlanmagan.')
    const [catalog, storefronts] = await Promise.all([
      supabase.from('products').select('id, store_id, title, price, currency, description, image_url, order_link, gallery_urls, discount_percent').order('created_at', { ascending: false }),
      supabase.from('stores').select('id, floor, name, category, owner_id, is_claimed, banner_color, description, social_link, contact_link, listing_status, listing_price, listing_currency'),
    ])
    if (catalog.error || storefronts.error) throw catalog.error || storefronts.error
    return { catalog, storefronts }
  }

  const loadPublicData = async () => {
    const request = ++revision.current
    const { catalog, storefronts } = await sharedCatalog()
    if (!mounted.current || request !== revision.current) return
    const products: Product[] = (catalog.data ?? []).map(row => ({ id: row.id, storeId: row.store_id, name: row.title, price: Number(row.price), currency: row.currency, description: row.description, imageUrl: row.image_url, orderUrl: row.order_link, galleryUrls: row.gallery_urls ?? [], discountPercent: row.discount_percent ?? 0, isDemo: false }))
    setData(old => ({ ...old, userId: null, ownedStoreIds: [], products,
      storefronts: Object.fromEntries((storefronts.data ?? []).map(row => [row.id, { name: row.name, category: row.category, ownerId: row.owner_id, bannerColor: row.banner_color, description: row.description, socialLink: row.social_link, contactLink: row.contact_link, listingStatus: row.listing_status, listingPrice: row.listing_price, listingCurrency: row.listing_currency }])),
      claimedStoreIds: (storefronts.data ?? []).filter(row => row.is_claimed).map(row => row.id), syncMode: 'local', syncError: null }))
  }

  const loadRemoteData = async (userId: string) => {
    if (!supabase) return
    const request = ++revision.current
    const [profile, remoteStores, remoteProducts, completions, visits, coins, paymentRequests, checkin, promos] = await Promise.all([
      supabase.from('profiles').select('id, username, telegram_id, coins, avatar_items, referral_code').eq('id', userId).single(),
      supabase.from('stores').select('id, floor, name, category, owner_id, is_claimed, banner_color, description, social_link, contact_link, listing_status, listing_price, listing_currency'),
      supabase.from('products').select('id, store_id, title, price, currency, description, image_url, order_link, gallery_urls, discount_percent').order('created_at', { ascending: false }),
      supabase.from('user_task_completions').select('task_id').eq('user_id', userId),
      supabase.from('user_store_visits').select('store_id').eq('user_id', userId),
      supabase.from('user_coin_collections').select('coin_key').eq('user_id', userId),
      supabase.from('payment_requests').select('id, target_id, status, amount, currency, created_at').eq('user_id', userId).order('created_at', { ascending: false }).limit(20),
      supabase.from('user_checkins').select('streak_day, checkin_day').eq('user_id', userId).order('checkin_day', { ascending: false }).limit(1).maybeSingle(),
      supabase.from('promo_slots').select('slot_key, store_id, ends_at').gt('ends_at', new Date().toISOString()),
    ])
    const error = profile.error || remoteStores.error || remoteProducts.error || completions.error || visits.error || coins.error || paymentRequests.error || checkin.error || promos.error
    if (error) throw error
    if (!mounted.current || request !== revision.current) return
    const sharedProducts: Product[] = (remoteProducts.data ?? []).map((row) => ({
      id: row.id, storeId: row.store_id, name: row.title, price: Number(row.price), currency: row.currency,
      description: row.description, imageUrl: row.image_url, orderUrl: row.order_link,
      galleryUrls: row.gallery_urls ?? [], discountPercent: row.discount_percent ?? 0, isDemo: false,
    }))
    const profileData = profile.data
    setData((old) => ({
      ...old,
      coins: profileData.coins,
      username: profileData.username || old.username,
      userId,
      products: sharedProducts,
      storefronts: Object.fromEntries((remoteStores.data ?? []).map((row) => [row.id, {
        name: row.name, category: row.category, ownerId: row.owner_id, bannerColor: row.banner_color, description: row.description, socialLink: row.social_link,
        contactLink: row.contact_link, listingStatus: row.listing_status, listingPrice: row.listing_price,
        listingCurrency: row.listing_currency,
      }])),
      paymentRequests: paymentRequests.data ?? [],
      referralCode: profileData.referral_code ?? '',
      checkinStreak: checkin.data?.streak_day ?? 0,
      promoSlots: promos.data ?? [],
      completedTaskIds: (completions.data ?? []).map((row) => row.task_id),
      visitedStoreIds: (visits.data ?? []).map((row) => row.store_id),
      foundCoinIds: (coins.data ?? []).map((row) => row.coin_key),
      claimedStoreIds: (remoteStores.data ?? []).filter((row) => row.is_claimed).map((row) => row.id),
      ownedStoreIds: (remoteStores.data ?? []).filter((row) => row.owner_id === userId).map((row) => row.id),
      ownedCosmeticIds: Array.isArray(profileData.avatar_items) ? profileData.avatar_items : [],
      syncMode: 'online', syncError: null,
    }))
  }

  useEffect(() => {
    mounted.current = true
    let cancelled = false
    async function connect() {
      if (!supabase) { setData((old) => ({ ...old, syncMode: 'local' })); return }
      try {
        const current = await supabase.auth.getSession()
        if (current.error) throw current.error
        let session = current.data.session
        if (!session) {
          await loadPublicData()
          return
        }
        if (cancelled) return
        setData(() => ({ ...initialData, coins: 0, userId: session.user.id, character: characterByName(session.user.user_metadata?.mall_character)?.name ?? null }))
        await loadRemoteData(session.user.id)
      } catch (error) {
        if (!cancelled) setData((old) => ({ ...old, syncMode: 'offline', syncError: `Supabase ulanmagan: ${message(error)}` }))
      }
    }
    void connect()
    return () => { cancelled = true; mounted.current = false; revision.current++ }
  }, [])

  useEffect(() => {
    if (!supabase) return
    let stopped = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const refresh = () => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        if (stopped || document.visibilityState === 'hidden') return
        void (data.userId ? loadRemoteData(data.userId) : loadPublicData()).catch(error => {
          if (!stopped) setData(old => ({ ...old, syncMode: 'offline', syncError: `Yangilash bajarilmadi: ${message(error)}` }))
        })
      }, 500)
    }
    const channel = supabase.channel(`catalog-${data.userId ?? 'visitor'}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'stores' }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, refresh).subscribe()
    const poll = setInterval(refresh, 60_000)
    window.addEventListener('online', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      stopped = true; clearTimeout(timer); clearInterval(poll)
      window.removeEventListener('online', refresh)
      document.removeEventListener('visibilitychange', refresh)
      void supabase?.removeChannel(channel)
    }
  }, [data.userId])

  useEffect(() => { if (!data.userId && data.syncMode === 'local') {
    // Public seller catalog and ownership always come from the server.
    const guest = supabase ? { character: data.character, username: data.username } : data
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(guest)) } catch { /* Browsing remains available when storage is full. */ }
  } }, [data])

  const blocked = () => {
    const error = commerceError(!!supabase, data.userId, data.syncMode)
    if (error) setData(old => ({ ...old, syncError: error }))
    return error
  }

  const value = useMemo<MallContextValue>(() => ({
    ...data,
    clearSyncError: () => setData((old) => ({ ...old, syncError: null })),
    visitStore: async (id) => {
      if (supabase && data.syncMode === 'online') {
        const { error } = await supabase.rpc('record_store_visit', { p_store_id: id })
        if (error) { setData((old) => ({ ...old, syncError: message(error) })); return }
        await loadRemoteData(data.userId!)
      } else setData((old) => old.visitedStoreIds.includes(id) ? old : { ...old, visitedStoreIds: [...old.visitedStoreIds, id] })
    },
    collectCoin: async (id) => {
      if (blocked()) return
      if (data.foundCoinIds.includes(id)) return
      if (supabase && data.syncMode === 'online') {
        const { error } = await supabase.rpc('claim_coin', { p_coin_key: id })
        if (error) { setData((old) => ({ ...old, syncError: message(error) })); return }
        await loadRemoteData(data.userId!)
      } else setData((old) => old.foundCoinIds.includes(id) ? old : { ...old, coins: old.coins + 10, foundCoinIds: [...old.foundCoinIds, id] })
    },
    completeTask: async (id) => {
      if (blocked()) return
      if (data.completedTaskIds.includes(id)) return
      if (id === 'telegram-channel' && supabase && data.syncMode === 'online') return
      if (supabase && data.syncMode === 'online') {
        const { error } = await supabase.rpc('claim_mall_task', { p_task_id: id })
        if (error) { setData((old) => ({ ...old, syncError: message(error) })); return }
        await loadRemoteData(data.userId!)
      } else setData((old) => {
        if (old.completedTaskIds.includes(id)) return old
        const task = tasks.find((item) => item.id === id)
        if (!task || (task.kind === 'stores' && old.visitedStoreIds.length < 2) || (task.kind === 'coin' && old.foundCoinIds.length < 1)) return old
        return { ...old, coins: old.coins + task.reward, completedTaskIds: [...old.completedTaskIds, id] }
      })
    },
    verifySubscription: async () => {
      if (!supabase || data.syncMode !== 'online') return { ok: false, message: 'Haqiqiy Telegram tekshiruvi uchun Supabase sozlamasi kerak.' }
      const initData = window.Telegram?.WebApp?.initData
      if (!initData) return { ok: false, message: 'Telegram Mini App ichidan oching; oddiy brauzerda Telegram sessiyasi tekshirilmaydi.' }
      const { data: sessionData, error } = await supabase.auth.getSession()
      if (error || !sessionData.session) return { ok: false, message: 'Profil sessiyasi topilmadi. Sahifani yangilang.' }
      try {
        const response = await fetch('/api/verify-sub', {
          method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${sessionData.session.access_token}` },
          body: JSON.stringify({ initData }),
        })
        const body = await response.json()
        if (!response.ok) return { ok: false, message: body.error || 'Obuna tekshiruvi bajarilmadi.' }
        await loadRemoteData(sessionData.session.user.id)
        return { ok: true, message: body.awardedCoins ? `Tasdiqlandi: +${body.awardedCoins} Coin` : 'Obuna avval tasdiqlangan edi.' }
      } catch (failure) { return { ok: false, message: message(failure) } }
    },
    claimStore: async (id) => {
      if (blocked()) return false
      if (data.claimedStoreIds.includes(id)) return false
      if (data.coins < 80) return false
      if (supabase && data.syncMode === 'online') {
        const { error } = await supabase.rpc('claim_store', { p_store_id: id })
        if (error) { setData((old) => ({ ...old, syncError: message(error) })); await loadRemoteData(data.userId!); return false }
        await loadRemoteData(data.userId!)
        return true
      }
      setData((old) => old.claimedStoreIds.includes(id) || old.coins < 80 ? old : { ...old, coins: old.coins - 80, claimedStoreIds: [...old.claimedStoreIds, id], ownedStoreIds: [...old.ownedStoreIds, id] })
      return true
    },
    buyCosmetic: async (id, cost) => {
      if (blocked()) return
      if (data.ownedCosmeticIds.includes(id) || data.coins < cost) return
      if (supabase && data.syncMode === 'online') {
        const { error } = await supabase.rpc('purchase_avatar_item', { p_item_id: id })
        if (error) { setData((old) => ({ ...old, syncError: message(error) })); return }
        await loadRemoteData(data.userId!)
      } else setData((old) => old.ownedCosmeticIds.includes(id) || old.coins < cost ? old : { ...old, coins: old.coins - cost, ownedCosmeticIds: [...old.ownedCosmeticIds, id] })
    },
    saveProduct: async (product) => {
      const unavailable = blocked()
      if (unavailable) throw new Error(unavailable)
      try { validateProduct(product) } catch (error) { setData(old => ({ ...old, syncError: message(error) })); throw error }
      if (!data.ownedStoreIds.includes(product.storeId)) {
        const error = new Error('Faqat do‘kon egasi mahsulot qo‘sha oladi.')
        setData(old => ({ ...old, syncError: error.message })); throw error
      }
      if (supabase && data.syncMode === 'online') {
        const { error } = await supabase.from('products').upsert({ id: product.id, store_id: product.storeId, title: product.name, price: product.price, currency: product.currency, description: product.description, image_url: product.imageUrl, order_link: product.orderUrl, gallery_urls: product.galleryUrls ?? [], discount_percent: product.discountPercent ?? 0 })
        if (error) { setData((old) => ({ ...old, syncError: message(error) })); throw error }
        await loadRemoteData(data.userId!)
      } else setData((old) => {
        const exists = old.products.some((item) => item.id === product.id)
        const clean = { ...product, isDemo: true }
        return { ...old, products: exists ? old.products.map((item) => item.id === product.id ? clean : item) : [...old.products, clean] }
      })
    },
    deleteProduct: async (id) => {
      if (blocked()) return
      const product = data.products.find(item => item.id === id)
      if (!product || !data.ownedStoreIds.includes(product.storeId)) {
        setData(old => ({ ...old, syncError: 'Faqat do‘kon egasi mahsulotni o‘chira oladi.' })); return
      }
      if (supabase && data.syncMode === 'online') {
        const { error } = await supabase.from('products').delete().eq('id', id)
        if (error) { setData((old) => ({ ...old, syncError: message(error) })); return }
        await loadRemoteData(data.userId!)
      } else setData((old) => ({ ...old, products: old.products.filter((item) => item.id !== id) }))
    },
    saveStorefront: async (id, storefront) => {
      const unavailable = blocked()
      if (unavailable) throw new Error(unavailable)
      if (!data.ownedStoreIds.includes(id)) throw new Error('Faqat do‘kon egasi vitrinani tahrirlay oladi.')
      if (supabase && data.syncMode === 'online') {
        const { error } = await supabase.from('stores').update({ banner_color: storefront.bannerColor, description: storefront.description, social_link: storefront.socialLink, contact_link: storefront.contactLink, listing_status: storefront.listingStatus, listing_price: storefront.listingPrice, listing_currency: storefront.listingCurrency }).eq('id', id)
        if (error) { setData((old) => ({ ...old, syncError: message(error) })); throw error }
        await loadRemoteData(data.userId!)
      } else setData((old) => ({ ...old, storefronts: { ...old.storefronts, [id]: storefront } }))
    },
    requestPayment: async (type, id, amount, currency, provider, contact) => {
      if (!supabase || data.syncMode !== 'online') throw new Error('Buyurtma so‘rovi uchun onlayn profil kerak.')
      const { error } = await supabase.rpc('create_payment_request', { p_purchase_type: type, p_target_id: id, p_amount: amount, p_currency: currency, p_provider: provider, p_contact: contact })
      if (error) { setData((old) => ({ ...old, syncError: message(error) })); throw error }
      await loadRemoteData(data.userId!)
    },
    claimDailyReward: async () => {
      if (!supabase || data.syncMode !== 'online') throw new Error('Kunlik bonus uchun onlayn profil kerak.')
      const { data: reward, error } = await supabase.rpc('claim_daily_reward')
      if (error) throw error
      await loadRemoteData(data.userId!)
      return Number(reward) || 0
    },
    trackEvent: async (storeId, event, productId) => {
      if (!supabase || data.syncMode !== 'online') return
      const { error } = await supabase.rpc('track_store_event', { p_store_id: storeId, p_event_type: event, p_product_id: productId ?? null })
      if (error) setData((old) => ({ ...old, syncError: message(error) }))
    },
    claimCheckin: async () => {
      if (!supabase || data.syncMode !== 'online') throw new Error('Kunlik kirish uchun onlayn profil kerak.')
      const { data: result, error } = await supabase.rpc('claim_daily_checkin')
      if (error) throw error
      const row = Array.isArray(result) ? result[0] : result
      await loadRemoteData(data.userId!)
      return { streak: Number(row?.streak_day ?? 1), reward: Number(row?.reward_coins ?? 0), already: Boolean(row?.already_claimed) }
    },
    applyReferral: async (code) => {
      if (!supabase || data.syncMode !== 'online') return 0
      const { data: reward, error } = await supabase.rpc('apply_referral', { p_code: code })
      if (error) throw error
      await loadRemoteData(data.userId!)
      return Number(reward) || 0
    },
    claimPromo: async (slot, storeId) => {
      if (!supabase || data.syncMode !== 'online') throw new Error('Reklama joyini band qilish uchun onlayn profil kerak.')
      const { error } = await supabase.rpc('claim_promo_slot', { p_slot_key: slot, p_store_id: storeId })
      if (error) throw error
      await loadRemoteData(data.userId!)
    },
    chooseCharacter: async (name) => {
      if (!characterByName(name)) throw new Error('Noma’lum avatar')
      if (supabase && data.userId) {
        const result = await supabase.auth.updateUser({ data: { mall_character: name } })
        if (result.error || result.data.user?.id !== data.userId) throw new Error('Avatar saqlanmadi')
      }
      setData(old => ({ ...old, character: name }))
    },
    setUsername: async (name) => {
      const username = name.trim().slice(0, 32)
      if (!username) return
      if (supabase && data.syncMode === 'online' && data.userId) {
        const { error } = await supabase.from('profiles').update({ username }).eq('id', data.userId)
        if (error) { setData((old) => ({ ...old, syncError: message(error) })); return }
      }
      setData((old) => ({ ...old, username }))
    },
  }), [data])

  return <MallContext.Provider value={value}>{children}</MallContext.Provider>
}

export function useMallStore() {
  const context = useContext(MallContext)
  if (!context) throw new Error('useMallStore must be used inside MallProvider')
  return context
}

export function useMallStores() { const mall=useMallStore(); return useMemo(()=>presentStores(stores,mall.storefronts,mall.products),[mall.storefronts,mall.products]) }
