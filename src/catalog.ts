import { stores } from './types'

export type Product = {
  id: string
  storeId: string
  name: string
  description: string
  imageUrl: string
  price: number
  currency: 'UZS' | 'COIN'
  orderUrl: string
  galleryUrls?: string[]
  discountPercent?: number
  isDemo?: boolean
}

const samples: Record<string, [string, string, number, string][]> = {
  'store-1': [['Urban jacket', 'Yengil kundalik kurtka, yangi kolleksiya.', 649000, 'photo-1551028719-00167b16eac5'], ['Classic sneakers', 'Har kun uchun qulay va yengil krossovka.', 529000, 'photo-1542291026-7eec264c27ff']],
  'store-2': [['Glow serum', 'Namlagich va yorqinlik beruvchi yuz serumi.', 189000, 'photo-1608248543803-ba4f8c70ae0b'], ['Daily cream', 'Yumshoq teksturali kundalik krem.', 145000, 'photo-1608248543803-ba4f8c70ae0b']],
  'store-3': [['Flex mat', 'Mashg‘ulot uchun sirpanmaydigan mat.', 279000, 'photo-1518611012118-696072aa579a'], ['Active bottle', 'Issiq va sovuq ichimliklar uchun termos.', 95000, 'photo-1602143407151-7111542de6e8']],
  'store-4': [['Ceramic vase', 'Qo‘lda ishlangan minimalistik vaza.', 219000, 'photo-1578500494198-246f612d3b3d'], ['Soft throw', 'Uy uchun yumshoq va issiq pled.', 329000, 'photo-1600210492486-724fe5c67fb0']],
  'store-5': [['Wireless headphones', 'Aniq ovozli simsiz quloqchin.', 799000, 'photo-1505740420928-5e560c06d30e'], ['Smart watch', 'Kundalik faollikni kuzatuvchi aqlli soat.', 1099000, 'photo-1523275335684-37898b6baf30']],
  'store-6': [['House coffee', 'Yangi qovurilgan arabika donlari.', 89000, 'photo-1447933601403-0c6688de566e'], ['Matcha latte', 'Yumshoq matcha va sutli ichimlik.', 42000, 'photo-1515823064-d6e0c04616a7']],
  'store-7': [['Silver hoops', 'Yengil kumush rangli halqa sirg‘a.', 159000, 'photo-1535632066927-ab7c9ab60908'], ['Everyday bag', 'Kichik, qulay kundalik sumka.', 389000, 'photo-1548036328-c9fa89d128fa']],
  'store-8': [['Trail backpack', 'Shahar va sayohat uchun 20L ryukzak.', 459000, 'photo-1553062407-98eeb64c6a62'], ['Travel bottle', 'Mustahkam qayta ishlatiladigan idish.', 79000, 'photo-1602143407151-7111542de6e8']],
  'store-9': [['Design journal', 'Nuqtali sahifali kundalik daftar.', 69000, 'photo-1544947950-fa07a98d237f'], ['Reading lamp', 'Iliq nurli ixcham stol chirog‘i.', 249000, 'photo-1507473885765-e6ed057f782c']],
  'store-10': [['Building blocks', 'Ijodiy o‘yinlar uchun rangli konstruktor.', 199000, 'photo-1596461404969-9ae70f2830c1'], ['Plush friend', 'Yumshoq va yoqimli o‘yinchoq.', 119000, 'photo-1559454403-b8fb88521f11']],
  'store-11': [['Fruit box', 'Mavsumiy mevalar to‘plami.', 149000, 'photo-1610832958506-aa56368176cf'], ['Honey jar', 'Tabiiy tog‘ asali, 500 g.', 98000, 'photo-1587049352846-4a222e784d38']],
  'store-12': [['Cinema pass', 'Bir kishilik kino seansi uchun vaucher.', 65000, 'photo-1489599849927-2ee91cede3ba'], ['Arcade credits', 'O‘yin zonasida foydalanish uchun 50 kredit.', 50000, 'photo-1511512578047-dfb367046420']],
}

export const starterProducts: Product[] = stores.flatMap((store) => (samples[store.id] ?? []).map(([name, description, price, photo], index) => ({
  id: `${store.id}-product-${index + 1}`,
  storeId: store.id,
  name,
  description,
  imageUrl: `https://images.unsplash.com/${photo}?auto=format&fit=crop&w=800&q=80`,
  price,
  currency: 'UZS' as const,
  orderUrl: '',
})))

export const tasks = [
  { id: 'telegram-channel', title: 'Hamkor kanalga obuna bo‘ling', description: 'Telegram kanalga obuna bo‘lib, a’zolikni tekshirtiring.', reward: 30, kind: 'demo' },
  { id: 'visit-two-stores', title: 'Ikki do‘konga kiring', description: 'Mall ichida istalgan ikkita do‘konni ochib ko‘ring.', reward: 20, kind: 'stores' },
  { id: 'find-hidden-coin', title: 'Yashirin Coinni toping', description: 'Atriumdagi oltin Coin belgisini bosing.', reward: 15, kind: 'coin' },
] as const

export const cosmetics = [
  { id: 'vip-aura', name: 'VIP aura', description: 'Avatar atrofidagi turkuaz yorqin halqa.', cost: 50, mark: '✦' },
  { id: 'gold-badge', name: 'Gold nishon', description: 'Profilingiz uchun oltin VIP nishon.', cost: 35, mark: '★' },
  { id: 'neon-visor', name: 'Neon visor', description: 'Avatar uchun futuristik ko‘zoynak.', cost: 70, mark: '◈' },
] as const

