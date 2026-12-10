export type Store = { id: string; name: string; category: string; floor: number; position: [number, number, number]; color: string }

const brands = [
  ['NOVA', 'Moda', '#f3a96b'], ['MINT', 'Go‘zallik', '#79d5c2'], ['FORM', 'Sport', '#a89bff'],
  ['CASA', 'Uy uchun', '#f0d27a'], ['PIXEL', 'Texnika', '#70b9f5'], ['MORO', 'Kafe', '#f18491'],
  ['ORO', 'Aksessuar', '#e9a9d4'], ['FIELD', 'Outdoor', '#91c878'], ['LUMA', 'Kitoblar', '#f5a15e'],
  ['SORA', 'Bolalar', '#7dd4ea'], ['ROOT', 'Oziq-ovqat', '#a9d27a'], ['KINO', 'Ko‘ngilochar', '#c29df2'],
]

export const stores: Store[] = brands.map(([name, category, color], i) => {
  // Three storefronts on each of the four sides surrounding the central atrium.
  const side = Math.floor(i / 3), slot = i % 3
  const t = (slot - 1) * 8
  const positions: [number, number, number][] = [
    [t, 0, -19], [19, 0, t], [-t, 0, 19], [-19, 0, -t],
  ]
  return { id: `store-${i + 1}`, name, category, floor: 1, position: positions[side], color }
})

export const floorHeight = 5
