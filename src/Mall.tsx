import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import * as THREE from 'three'
import { floorHeight, stores } from './types'
import type { StorefrontData } from './types'
import type { MallPlayer } from './useMallPresence'

const FLOOR_SIZE = 48
const palette = ['#172439', '#1a2940', '#202943', '#1a2c41', '#172438']

function RepeatedColumns() {
  const mesh = useRef<THREE.InstancedMesh>(null!)
  const matrices = useMemo(() => {
    const items: THREE.Matrix4[] = []
    const dummy = new THREE.Object3D()
    for (let floor = 0; floor < 5; floor++) for (const x of [-22, -11, 11, 22]) for (const z of [-22, -11, 11, 22]) {
      if (Math.abs(x) === 11 && Math.abs(z) === 11) continue
      dummy.position.set(x, floor * floorHeight + floorHeight / 2, z); dummy.updateMatrix(); items.push(dummy.matrix.clone())
    }
    return items
  }, [])
  useLayoutEffect(() => { if (mesh.current) { matrices.forEach((m, i) => mesh.current.setMatrixAt(i, m)); mesh.current.instanceMatrix.needsUpdate = true } }, [matrices])
  return <instancedMesh ref={mesh} args={[undefined, undefined, matrices.length]} castShadow receiveShadow>
    <boxGeometry args={[0.42, floorHeight, 0.42]} /><meshStandardMaterial color="#65748a" metalness={0.65} roughness={0.3} />
  </instancedMesh>
}

function Storefront({ store, active, storefront, onSelect }: { store: typeof stores[number]; active: boolean; storefront?: StorefrontData; onSelect: () => void }) {
  const [x, , z] = store.position
  const horizontal = Math.abs(z) > Math.abs(x)
  const rotation = horizontal ? 0 : (x > 0 ? -Math.PI / 2 : Math.PI / 2)
  return <group position={[x, 0, z]} rotation={[0, rotation, 0]} onClick={(e) => { e.stopPropagation(); onSelect() }}>
    <mesh position={[0, 1.65, 0]} castShadow>
      <boxGeometry args={[7.2, 3.3, 5.3]} /><meshStandardMaterial color={active ? (storefront?.bannerColor ?? store.color) : '#26354a'} emissive={active ? (storefront?.bannerColor ?? store.color) : '#102038'} emissiveIntensity={active ? 0.32 : 0.12} roughness={0.45} />
    </mesh>
    <mesh position={[0, 1.35, 2.71]}><planeGeometry args={[5.8, 1.8]} /><meshStandardMaterial color={storefront?.bannerColor ?? store.color} emissive={storefront?.bannerColor ?? store.color} emissiveIntensity={0.45} /></mesh>
    <Text position={[0, 2.1, 2.76]} fontSize={0.65} color="#101725" anchorX="center" anchorY="middle" fontWeight="bold">{store.name}</Text>
    <Text position={[0, 0.28, 2.76]} fontSize={0.22} color="#dbe7f5" anchorX="center" anchorY="middle">{store.category}</Text>
  </group>
}

function Escalator({ position, reverse = false }: { position: [number, number, number]; reverse?: boolean }) {
  return <group position={position} rotation={[0, reverse ? Math.PI : 0, 0]}>
    <mesh position={[0, 1.2, 0]} rotation={[-0.22, 0, 0]}><boxGeometry args={[2.2, 0.18, 8]} /><meshStandardMaterial color="#92a6bb" metalness={0.8} roughness={0.25} /></mesh>
    <mesh position={[-1.05, 1.65, 0]} rotation={[-0.22, 0, 0]}><boxGeometry args={[0.08, 0.08, 8]} /><meshStandardMaterial color="#71e1d0" emissive="#31bba8" emissiveIntensity={0.7} /></mesh>
    <mesh position={[1.05, 1.65, 0]} rotation={[-0.22, 0, 0]}><boxGeometry args={[0.08, 0.08, 8]} /><meshStandardMaterial color="#71e1d0" emissive="#31bba8" emissiveIntensity={0.7} /></mesh>
  </group>
}

function CoinPickup({ id, collected, onCollect }: { id: string; collected: boolean; onCollect: (id: string) => void }) {
  const ref = useRef<THREE.Group>(null!)
  useFrame((state) => { if (ref.current) { ref.current.rotation.y = state.clock.elapsedTime * 1.4; ref.current.position.y = 1.25 + Math.sin(state.clock.elapsedTime * 2.2) * 0.13 } })
  if (collected) return null
  return <group ref={ref} position={[0, 1.25, 7]} onClick={(e) => { e.stopPropagation(); onCollect(id) }}>
    <mesh castShadow><cylinderGeometry args={[0.48, 0.48, 0.14, 24]} /><meshStandardMaterial color="#ffd76b" metalness={0.82} roughness={0.18} emissive="#b97914" emissiveIntensity={0.55} /></mesh>
    <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.58, 0.07, 8, 24]} /><meshStandardMaterial color="#fff0a4" metalness={0.8} emissive="#ffbb38" emissiveIntensity={0.5} /></mesh>
    <Text position={[0, 0, 0.12]} fontSize={0.35} color="#70440e" anchorX="center" anchorY="middle" fontWeight="bold">C</Text>
  </group>
}

export function Mall({ selectedStore, onSelectStore, collectedCoinIds, onCollectCoin, storefronts = {} }: { selectedStore: string | null; onSelectStore: (id: string) => void; collectedCoinIds: string[]; onCollectCoin: (id: string) => void; storefronts?: Record<string, StorefrontData> }) {
  const floors = useMemo(() => Array.from({ length: 5 }, (_, i) => i), [])
  return <>
    <color attach="background" args={['#0a1020']} /><fog attach="fog" args={['#0a1020', 58, 105]} />
    <ambientLight intensity={1.35} /><directionalLight position={[14, 32, 12]} intensity={2.2} castShadow shadow-mapSize={[1024, 1024]} />
    <pointLight position={[0, 12, 0]} intensity={70} distance={45} color="#7b9dff" />
    {floors.map((floor) => <group key={floor} position={[0, floor * floorHeight, 0]}>
      <mesh position={[0, -0.15, 0]} receiveShadow>
        <boxGeometry args={[FLOOR_SIZE, 0.3, FLOOR_SIZE]} /><meshStandardMaterial color={palette[floor]} roughness={0.78} />
      </mesh>
      {/* Central atrium opening framed by a slim glass balustrade. */}
      <mesh position={[0, 0.55, 0]}><boxGeometry args={[18.2, 0.12, 0.16]} /><meshStandardMaterial color="#71dcca" metalness={0.6} roughness={0.2} /></mesh>
      <mesh position={[0, 0.55, 0]}><boxGeometry args={[0.16, 0.12, 18.2]} /><meshStandardMaterial color="#71dcca" metalness={0.6} roughness={0.2} /></mesh>
      <Text position={[-20.5, 0.25, -20.5]} fontSize={0.9} color="#d9e6f4" anchorX="left" anchorY="middle">{`0${floor + 1} / QAVAT`}</Text>
      {stores.filter((store) => store.floor === floor + 1).map((store) => <Storefront key={store.id} store={store} storefront={storefronts[store.id]} active={selectedStore === store.id} onSelect={() => onSelectStore(store.id)} />)}
      {floor % 2 === 0 && <CoinPickup id={`hidden-coin-${floor + 1}`} collected={collectedCoinIds.includes(`hidden-coin-${floor + 1}`)} onCollect={onCollectCoin} />}
      {floor < 4 && <><Escalator position={[10, 0, 9]} /><Escalator position={[13, 0, 9]} reverse /><mesh position={[-16, 1.4, -7]}><boxGeometry args={[2.5, 2.8, 2.5]} /><meshStandardMaterial color="#7da1bb" metalness={0.75} roughness={0.2} transparent opacity={0.65} /></mesh></>}
    </group>)}
    <RepeatedColumns />
    <mesh position={[0, 12.5, 0]}><boxGeometry args={[FLOOR_SIZE, 0.2, FLOOR_SIZE]} /><meshStandardMaterial color="#24334a" side={THREE.DoubleSide} transparent opacity={0.18} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.35, 0]} receiveShadow><planeGeometry args={[200, 200]} /><meshStandardMaterial color="#0d1423" /></mesh>
  </>
}

export function Avatar({ input, yaw, floor, onNearStore, onPosition }: { input: { x: number; y: number }; yaw: number; floor: number; onNearStore: (id: string) => void; onPosition: (x: number, z: number) => void }) {
  const ref = useRef<THREE.Group>(null!)
  const lastNearStore = useRef<string | null>(null)
  useFrame((state, dt) => {
    const keys = (window as any).__mallKeys ?? {}
    const forward = input.y + (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0)
    const sideways = input.x + (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0)
    const dir = new THREE.Vector3(sideways, 0, -forward).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw)
    if (ref.current) {
      ref.current.position.x = THREE.MathUtils.clamp(ref.current.position.x + dir.x * dt * 8, -21, 21)
      ref.current.position.z = THREE.MathUtils.clamp(ref.current.position.z + dir.z * dt * 8, -21, 21)
      ref.current.position.y = floor * floorHeight
      onPosition(ref.current.position.x, ref.current.position.z)
      if (dir.lengthSq() > 0.01) ref.current.rotation.y = Math.atan2(dir.x, dir.z)
      const target = new THREE.Vector3(ref.current.position.x - Math.sin(yaw) * 7, floor * floorHeight + 4.2, ref.current.position.z + Math.cos(yaw) * 7)
      state.camera.position.lerp(target, 1 - Math.exp(-dt * 5))
      state.camera.lookAt(ref.current.position.x, floor * floorHeight + 1.5, ref.current.position.z)
      let nearest: string | null = null, nearestDistance = Infinity
      for (const store of stores) {
        if (store.floor !== floor + 1) continue
        const distance = Math.hypot(store.position[0] - ref.current.position.x, store.position[2] - ref.current.position.z)
        if (distance < nearestDistance) { nearest = store.id; nearestDistance = distance }
      }
      if (nearest && nearestDistance < 5.8) {
        if (lastNearStore.current !== nearest) { lastNearStore.current = nearest; onNearStore(nearest) }
      } else if (nearestDistance > 7) lastNearStore.current = null
    }
  })
  return <group ref={ref} position={[0, 0, 2]}>
    <mesh position={[0, 1.05, 0]} castShadow><capsuleGeometry args={[0.38, 0.95, 4, 8]} /><meshStandardMaterial color="#77e1ce" roughness={0.35} /></mesh>
    <mesh position={[0, 1.95, 0]} castShadow><sphereGeometry args={[0.32, 16, 16]} /><meshStandardMaterial color="#f4c7a3" roughness={0.5} /></mesh>
    <mesh position={[0, 2.06, -0.04]}><sphereGeometry args={[0.32, 16, 16, 0, Math.PI * 2, 0, 0.55]} /><meshStandardMaterial color="#26334a" /></mesh>
  </group>
}

export function RemoteAvatar({ player }: { player: MallPlayer }) {
  return <group position={[player.x, player.floor * floorHeight, player.z]}>
    <mesh position={[0, 1.05, 0]}><capsuleGeometry args={[0.38, 0.95, 4, 8]} /><meshStandardMaterial color="#a98cff" roughness={0.4} /></mesh>
    <mesh position={[0, 1.95, 0]}><sphereGeometry args={[0.32, 14, 14]} /><meshStandardMaterial color="#f1c6a6" roughness={0.5} /></mesh>
    <Text position={[0, 2.58, 0]} fontSize={0.28} color="#ffffff" anchorX="center" anchorY="middle" outlineWidth={0.035} outlineColor="#101725">{player.username.slice(0, 18)}</Text>
  </group>
}

