import { brandNames, brandCategories } from './brands'

export type Store = { id: string; brandId?: string; name: string; category: string; floor: number; position: [number, number, number]; color: string }
export type StorefrontData = {
  name?: string
  category?: string
  ownerId: string | null
  bannerColor: string
  description: string
  socialLink: string
  contactLink: string
  listingStatus: 'sale' | 'rent' | 'unlisted'
  listingPrice: number | null
  listingCurrency: 'UZS' | 'COIN'
}


export const stores: Store[] = Array.from({ length: 60 }, (_, i) => {
  const name=brandNames[i], category=brandCategories[Math.floor(i/12)], color=['#234e82','#a8815a','#818a7b','#b39668','#536f7a'][Math.floor(i/12)]
  // Twelve storefronts per floor, repeating the four-sided atrium layout.
  const floor = Math.floor(i / 12) + 1
  const localIndex = i % 12
  const side = Math.floor(localIndex / 3), slot = localIndex % 3
  const t = (slot - 1) * 8
  const positions: [number, number, number][] = [
    [t, 0, -19], [19, 0, t], [-t, 0, 19], [-19, 0, -t],
  ]
  return { id: `store-${i + 1}`, brandId: i===0?'samsung':`brand-${i+1}`, name, category, floor, position: positions[side], color }
})

export const floorHeight = 5

