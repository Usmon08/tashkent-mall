import { useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { Avatar, Mall, RemoteAvatar } from './Mall'
import type { StorefrontData } from './types'
import type { MallPlayer, MallReaction } from './useMallPresence'
import type { Product } from './catalog'

export type SceneQuality = 'low' | 'medium' | 'high'

const qualitySettings = {
  low: { dpr: 1, antialias: false, shadows: false },
  medium: { dpr: 1.25, antialias: true, shadows: false },
  high: { dpr: 1.75, antialias: true, shadows: true },
}

type Props = {
  onProduct:(product:Product)=>void
  entry:{id:string;exit:boolean;key:number}|null
  pitch:number
  firstPerson:boolean
  quality: SceneQuality
  character: string | null
  selectedStore: string | null
  onSelectStore: (id: string) => void
  collectedCoinIds: string[]
  onCollectCoin: (id: string) => void
  input: { x: number; y: number }
  yaw: number
  onFloor: (floor:number)=>void
  floor: number
  onNearStore: (id: string) => void
  onPosition: (x: number, z: number) => void
  players: MallPlayer[]
  storefronts: Record<string, StorefrontData>
  products: Product[]
  promoSlots: { slot_key: 'atrium' | 'escalator'; store_id: string | null }[]
  reactions: MallReaction[]
}

export default function MallCanvas(props: Props) {
  const [interior,setInterior]=useState<string|null>(null)
  const settings = qualitySettings[props.quality]
  return <Canvas shadows={settings.shadows} dpr={settings.dpr} camera={{ position: [0, 4, 9], fov: 64 }} gl={{ antialias: settings.antialias, powerPreference: props.quality === 'low' ? 'low-power' : 'default' }}>
    <Mall interior={interior} onProduct={props.onProduct} detailed={props.quality !== 'low'} floor={props.floor} selectedStore={props.selectedStore} onSelectStore={props.onSelectStore} collectedCoinIds={props.collectedCoinIds} onCollectCoin={props.onCollectCoin} storefronts={props.storefronts} products={props.products} promoSlots={props.promoSlots}/>
    <Avatar pitch={props.pitch} firstPerson={props.firstPerson} entry={props.entry} onInterior={setInterior} onFloor={props.onFloor} character={props.character} input={props.input} yaw={props.yaw} floor={props.floor} onNearStore={props.onNearStore} onPosition={props.onPosition}/>
    {props.players.map((player) => <RemoteAvatar key={player.userId} player={player} reaction={props.reactions.find((item) => item.userId === player.userId)}/>)}
  </Canvas>
}
