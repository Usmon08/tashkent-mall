import { useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import * as THREE from 'three'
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
  onTravel?: (floor:number|null)=>void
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
  const [transitFloor,setTransitFloor]=useState<number|null>(null)
  const settings = qualitySettings[props.quality]
  return <Canvas shadows={settings.shadows} dpr={settings.dpr} camera={{ position: [0, 4, 9], fov: 58 }} gl={{ antialias: settings.antialias, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1, powerPreference: props.quality === 'low' ? 'low-power' : 'default' }}>
    {props.quality !== 'low' && <Environment resolution={64} frames={1}>
      <Lightformer form="rect" intensity={2.5} color="#fff6e9" position={[0,10,0]} rotation={[Math.PI/2,0,0]} scale={[30,30,1]}/>
      <Lightformer form="rect" intensity={1.2} color="#dce9f5" position={[-12,5,0]} rotation={[0,Math.PI/2,0]} scale={[12,8,1]}/>
      <Lightformer form="rect" intensity={1} color="#f9d5a1" position={[12,4,4]} rotation={[0,-Math.PI/2,0]} scale={[12,7,1]}/>
    </Environment>}
    <Mall transitFloor={transitFloor} interior={interior} onProduct={props.onProduct} detailed={props.quality !== 'low'} floor={props.floor} selectedStore={props.selectedStore} onSelectStore={props.onSelectStore} collectedCoinIds={props.collectedCoinIds} onCollectCoin={props.onCollectCoin} storefronts={props.storefronts} products={props.products} promoSlots={props.promoSlots}/>
    <Avatar onTransit={target=>{setTransitFloor(target);props.onTravel?.(target)}} pitch={props.pitch} firstPerson={props.firstPerson} entry={props.entry} onInterior={setInterior} onFloor={props.onFloor} character={props.character} input={props.input} yaw={props.yaw} floor={props.floor} onNearStore={props.onNearStore} onPosition={props.onPosition}/>
    {props.players.map((player) => <RemoteAvatar key={player.userId} player={player} reaction={props.reactions.find((item) => item.userId === player.userId)}/>)}
  </Canvas>
}
