import type { Product } from './catalog'

function httpUrl(value: string | undefined) {
  try { const url=new URL(value ?? ''); return ['https:','http:'].includes(url.protocol)?url.href:null } catch { return null }
}
export function modelLink(product: Product) {
  return (product.galleryUrls ?? []).map(httpUrl).find((url):url is string=>!!url&&/\.glb(?:[?#]|$)/i.test(url))
}
export function productImages(product: Product) {
  return [...new Set([product.imageUrl,...(product.galleryUrls ?? [])].map(httpUrl).filter((url):url is string=>!!url&&!/\.glb(?:[?#]|$)/i.test(url)))]
}
export function orderLink(product: Product) { return product.isDemo?null:httpUrl(product.orderUrl) }
