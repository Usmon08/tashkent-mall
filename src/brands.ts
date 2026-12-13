import type { Store, StorefrontData } from './types'
import type { Product } from './catalog'

export const brandNames = [
  'Samsung','Apple','Sony','LG','Xiaomi','HUAWEI','Lenovo','HP','Dell','ASUS','Acer','Microsoft',
  'Nike','adidas','PUMA','Reebok','New Balance','Under Armour','Converse','Vans','Levi’s','UNIQLO','ZARA','H&M',
  'Bosch','Siemens','Philips','Panasonic','Dyson','Tefal','De’Longhi','Miele','Haier','Beko','Whirlpool','Electrolux',
  'Gucci','Prada','Louis Vuitton','Dior','CHANEL','Hermès','Burberry','Coach','Michael Kors','Lacoste','MANGO','Massimo Dutti',
  'Logitech','JBL','Bose','Casio','Seiko','Tissot','Swatch','Ray-Ban','LEGO','Barbie','Disney','KitchenAid',
]
export const brandCategories = ['Texnika','Moda va sport','Uy texnikasi','Moda va aksessuar','Hayot tarzi']

// Existing seller identities and catalogues take precedence over sample branding.
export function presentStores(slots:Store[], storefronts:Record<string,StorefrontData>,products:Product[]):Store[] {
  return slots.map(slot=>{
    const front=storefronts[slot.id]
    if(front?.ownerId||products.some(p=>p.storeId===slot.id&&!p.isDemo&&!p.catalogSource)) {
      const legacy=['NOVA','MINT','FORM','CASA','PIXEL','MORO','ORO','FIELD','LUMA','SORA','ROOT','KINO']
      return {...slot,name:front?.name||legacy[(Number(slot.id.slice(6))-1)%12],category:front?.category||slot.category,brandId:undefined}
    }
    return slot
  })
}
