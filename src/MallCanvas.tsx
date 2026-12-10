import { Canvas } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { Avatar, Mall } from './Mall'

type Props = {
  selectedStore: string | null
  onSelectStore: (id: string) => void
  collectedCoinIds: string[]
  onCollectCoin: (id: string) => void
  input: { x: number; y: number }
  yaw: number
  floor: number
  onNearStore: (id: string) => void
}

export default function MallCanvas(props: Props) {
  return <Canvas shadows dpr={[1, 1.5]} camera={{ position: [0, 4, 9], fov: 56 }} gl={{ antialias: true, powerPreference: 'high-performance' }}>
    <Mall selectedStore={props.selectedStore} onSelectStore={props.onSelectStore} collectedCoinIds={props.collectedCoinIds} onCollectCoin={props.onCollectCoin}/>
    <Avatar input={props.input} yaw={props.yaw} floor={props.floor} onNearStore={props.onNearStore}/>
    <Html fullscreen><div className="scene-help">Drag to look around <span>•</span> WASD to walk</div></Html>
  </Canvas>
}
