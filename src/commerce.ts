import type { Product } from './catalog'

export function commerceError(configured: boolean, userId: string | null, mode: string) {
  if (!configured) return null // Isolated local demonstration.
  if (!userId) return 'Haqiqiy savdo va Coin amallari uchun avval hisobingizga kiring.'
  if (mode !== 'online') return 'Server bilan aloqa yo‘q. Amal saqlanmadi. Ulanish tiklangach qayta urining.'
  return null
}

export function validateProduct(product: Product) {
  if (!product.name.trim() || product.name.length > 160) throw new Error('Mahsulot nomi 1–160 belgi bo‘lsin.')
  if (!Number.isFinite(product.price) || product.price < 0 || product.price > 9_999_999_999) throw new Error('Mahsulot narxini to‘g‘ri kiriting.')
  if (!['UZS', 'COIN'].includes(product.currency)) throw new Error('Noma’lum valyuta.')
  if (product.description.length > 5000) throw new Error('Tavsif 5000 belgidan oshmasin.')
  for (const value of [product.imageUrl, product.orderUrl, ...(product.galleryUrls ?? [])]) {
    if (!value) continue
    let url: URL
    try { url = new URL(value) } catch { throw new Error('Rasm, model va buyurtma manzillarini to‘liq URL sifatida kiriting.') }
    if (!['https:', 'http:'].includes(url.protocol)) throw new Error('Faqat HTTP yoki HTTPS havolalariga ruxsat beriladi.')
  }
}
