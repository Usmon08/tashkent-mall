import { Canvas } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { Avatar, Mall, RemoteAvatar } from './Mall'
import type { StorefrontData } from './types'
import type { MallPlayer } from './useMallPresence'

type Props = {
  selectedStore: string | null
  onSelectStore: (id: string) => void
  collectedCoinIds: string[]
  onCollectCoin: (id: string) => void
  input: { x: number; y: number }
  yaw: number
  floor: number
  onNearStore: (id: string) => void
  onPosition: (x: number, z: number) => void
  players: MallPlayer[]
  storefronts: Record<string, StorefrontData>
}

export default function MallCanvas(props: Props) {
  return <Canvas shadows dpr={[1, 1.5]} camera={{ position: [0, 4, 9], fov: 56 }} gl={{ antialias: true, powerPreference: 'high-performance' }}>
    <Mall selectedStore={props.selectedStore} onSelectStore={props.onSelectStore} collectedCoinIds={props.collectedCoinIds} onCollectCoin={props.onCollectCoin} storefronts={props.storefronts}/>
    <Avatar input={props.input} yaw={props.yaw} floor={props.floor} onNearStore={props.onNearStore} onPosition={props.onPosition}/>
    {props.players.map((player) => <RemoteAvatar key={player.userId} player={player}/>)}
    <Html fullscreen><div className="scene-help">Drag to look around <span>•</span> WASD to walk</div></Html>
  </Canvas>
}

