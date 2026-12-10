import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { Product, starterProducts, tasks } from './catalog'

type MallData = {
  coins: number
  products: Product[]
  completedTaskIds: string[]
  visitedStoreIds: string[]
  foundCoinIds: string[]
  claimedStoreIds: string[]
  ownedCosmeticIds: string[]
}

type MallContextValue = MallData & {
  visitStore: (id: string) => void
  collectCoin: (id: string) => void
  completeTask: (id: string) => void
  claimStore: (id: string) => void
  buyCosmetic: (id: string, cost: number) => void
  saveProduct: (product: Product) => void
  deleteProduct: (id: string) => void
}

const STORAGE_KEY = 'orbit-mall-v2'
const initialData: MallData = { coins: 120, products: starterProducts, completedTaskIds: [], visitedStoreIds: [], foundCoinIds: [], claimedStoreIds: [], ownedCosmeticIds: [] }
const MallContext = createContext<MallContextValue | null>(null)

function loadData(): MallData {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (!saved) return initialData
    const data = JSON.parse(saved) as Partial<MallData>
    return {
      ...initialData,
      ...data,
      products: Array.isArray(data.products) ? data.products : starterProducts,
      coins: Number.isFinite(data.coins) ? Math.max(0, Number(data.coins)) : initialData.coins,
    }
  } catch { return initialData }
}

export function MallProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<MallData>(loadData)
  useEffect(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)) }, [data])

  const value = useMemo<MallContextValue>(() => ({
    ...data,
    visitStore: (id) => setData((old) => old.visitedStoreIds.includes(id) ? old : { ...old, visitedStoreIds: [...old.visitedStoreIds, id] }),
    collectCoin: (id) => setData((old) => old.foundCoinIds.includes(id) ? old : { ...old, coins: old.coins + 10, foundCoinIds: [...old.foundCoinIds, id] }),
    completeTask: (id) => setData((old) => {
      if (old.completedTaskIds.includes(id)) return old
      const task = tasks.find((item) => item.id === id)
      if (!task) return old
      if (task.kind === 'stores' && old.visitedStoreIds.length < 2) return old
      if (task.kind === 'coin' && old.foundCoinIds.length < 1) return old
      return { ...old, coins: old.coins + task.reward, completedTaskIds: [...old.completedTaskIds, id] }
    }),
    claimStore: (id) => setData((old) => old.claimedStoreIds.includes(id) || old.coins < 80 ? old : { ...old, coins: old.coins - 80, claimedStoreIds: [...old.claimedStoreIds, id] }),
    buyCosmetic: (id, cost) => setData((old) => old.ownedCosmeticIds.includes(id) || old.coins < cost ? old : { ...old, coins: old.coins - cost, ownedCosmeticIds: [...old.ownedCosmeticIds, id] }),
    saveProduct: (product) => setData((old) => {
      const exists = old.products.some((item) => item.id === product.id)
      return { ...old, products: exists ? old.products.map((item) => item.id === product.id ? product : item) : [...old.products, product] }
    }),
    deleteProduct: (id) => setData((old) => ({ ...old, products: old.products.filter((item) => item.id !== id) })),
  }), [data])

  return <MallContext.Provider value={value}>{children}</MallContext.Provider>
}

export function useMallStore() {
  const context = useContext(MallContext)
  if (!context) throw new Error('useMallStore must be used inside MallProvider')
  return context
}
