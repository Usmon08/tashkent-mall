import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import * as THREE from 'three'
import { floorHeight, stores } from './types'
import type { StorefrontData } from './types'
import type { MallPlayer, MallReaction } from './useMallPresence'
import type { Product } from './catalog'

import { GalleryFloor, useWindowDisplay } from './Gallery'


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

function ProductPoster({ product, color }: { product: Product; color: string }) {
  const [texture, setTexture] = useState<THREE.Texture | null>(null)
  useEffect(() => {
    if (!product.imageUrl) return
    const loader = new THREE.TextureLoader(); loader.crossOrigin = 'anonymous'
    loader.load(product.imageUrl, (loaded) => { loaded.colorSpace = THREE.SRGBColorSpace; setTexture(loaded) }, undefined, () => undefined)
    return () => { texture?.dispose() }
  }, [product.imageUrl])
  return <group position={[-2.2, 1.25, 2.81]}>
    <mesh><planeGeometry args={[1.25, 1.45]}/><meshBasicMaterial map={texture ?? undefined} color={texture ? '#ffffff' : color} /></mesh>
    {product.discountPercent ? <><mesh position={[0.4, 0.53, 0.015]}><planeGeometry args={[0.62, 0.25]}/><meshBasicMaterial color="#d5405a"/></mesh><Text font="/fonts/cormorant-garamond-latin-500-normal.woff" position={[0.4,0.52,0.03]} fontSize={0.14} color="#fff" anchorX="center" anchorY="middle">-{product.discountPercent}%</Text></> : null}
    <mesh position={[0, -0.88, 0.01]}><planeGeometry args={[1.7, 0.3]}/><meshBasicMaterial color="#111a28"/></mesh>
    <Text font="/fonts/cormorant-garamond-latin-500-normal.woff" position={[0,-0.88,0.03]} fontSize={0.13} maxWidth={1.6} color="#fff" anchorX="center" anchorY="middle">{product.name.slice(0,22)}</Text>
  </group>
}

function Storefront({ store, active, storefront, product, onSelect }: { store: typeof stores[number]; active: boolean; storefront?: StorefrontData; product?: Product; onSelect: () => void }) {
  const [x, , z] = store.position
  const horizontal = Math.abs(z) > Math.abs(x)
  const display = useWindowDisplay(store.category, storefront?.bannerColor ?? store.color)
  const rotation = horizontal ? (z > 0 ? Math.PI : 0) : (x > 0 ? -Math.PI / 2 : Math.PI / 2)
  return <group position={[x, 0, z]} rotation={[0, rotation, 0]} onClick={(e) => { e.stopPropagation(); onSelect() }}>
    <mesh position={[0, 1.98, 0]} castShadow>
      <boxGeometry args={[7.8, 3.96, 5.3]}/><meshStandardMaterial color="#614e40" roughness={.76}/>
    </mesh>
    <mesh position={[0,1.46,2.67]}><planeGeometry args={[7.42,2.8]}/><meshBasicMaterial map={display}/></mesh>
    {[-3.72,-1.15,1.15,3.72].map(x=><mesh key={x} position={[x,1.45,2.7]}><boxGeometry args={[.075,2.84,.12]}/><meshStandardMaterial color="#4e483e" metalness={.46}/></mesh>)}
    <mesh position={[0,3.45,2.69]}><boxGeometry args={[7.78,1.02,.27]}/><meshStandardMaterial color={active ? '#65513e' : '#342f2b'} /></mesh>
    <mesh position={[0,2.94,2.85]}><planeGeometry args={[7.66,.045]}/><meshBasicMaterial color={storefront?.bannerColor ?? store.color}/></mesh>
    <Text font="/fonts/cormorant-garamond-latin-500-normal.woff" position={[0,3.45,2.84]} fontSize={.48} letterSpacing={.18} color="#fff1d6" anchorX="center" anchorY="middle">{store.name}</Text>
    {product && <ProductPoster product={product} color={store.color}/>}
  </group>
}

function PromoStand({ store, slot }: { store?: typeof stores[number]; slot: 'atrium' | 'escalator' }) {
  const position: [number, number, number] = slot === 'atrium' ? [0, 0, -8] : [13, 5, 7]
  return <group position={position}>
    <mesh position={[0, 1.55, 0]} castShadow><boxGeometry args={[3.8, 2.2, 0.16]}/><meshStandardMaterial color="#152238" metalness={0.65} roughness={0.3}/></mesh>
    <mesh position={[0, 1.55, 0.1]}><planeGeometry args={[3.55, 1.95]}/><meshBasicMaterial color={store?.color ?? '#142941'}/></mesh>
    <Text font="/fonts/cormorant-garamond-latin-500-normal.woff" position={[0, 2.08, 0.13]} fontSize={0.28} maxWidth={3.2} color="#f4d37c" anchorX="center" anchorY="middle">{store ? 'HAFTANING TOP DO‘KONI' : 'ORBIT MALL • REKLAMA'}</Text>
    <Text font="/fonts/cormorant-garamond-latin-500-normal.woff" position={[0, 1.54, 0.13]} fontSize={0.48} maxWidth={3.2} color="#ffffff" anchorX="center" anchorY="middle" fontWeight="bold">{store?.name ?? 'JOYINGIZNI BAND QILING'}</Text>
    <Text font="/fonts/cormorant-garamond-latin-500-normal.woff" position={[0, 1.02, 0.13]} fontSize={0.2} maxWidth={3.2} color="#b8c7d8" anchorX="center" anchorY="middle">{store?.category ?? 'Haftalik reklama joyi'}</Text>
    <mesh position={[0, 0.55, 0]}><boxGeometry args={[0.16, 1.1, 0.25]}/><meshStandardMaterial color="#91a7bc" metalness={0.75}/></mesh>
    <mesh position={[0, 0.08, 0]}><boxGeometry args={[1.8, 0.12, 0.8]}/><meshStandardMaterial color="#687c91" metalness={0.75}/></mesh>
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
    <Text font="/fonts/cormorant-garamond-latin-500-normal.woff" position={[0, 0, 0.12]} fontSize={0.35} color="#70440e" anchorX="center" anchorY="middle" fontWeight="bold">C</Text>
  </group>
}

export function Mall({ floor: currentFloor, selectedStore, onSelectStore, collectedCoinIds, onCollectCoin, storefronts = {}, products = [], promoSlots = [] }: { floor: number; selectedStore: string | null; onSelectStore: (id: string) => void; collectedCoinIds: string[]; onCollectCoin: (id: string) => void; storefronts?: Record<string, StorefrontData>; products?: Product[]; promoSlots?: {slot_key: 'atrium'|'escalator'; store_id: string|null}[] }) {
  const floors = useMemo(() => Array.from({ length: 5 }, (_, i) => i), [])
  return <>
    <color attach="background" args={['#eadfcf']} /><fog attach="fog" args={['#e7dccd', 38, 89]} />
    <hemisphereLight args={['#fff4dd','#a68d77',1.75]}/><directionalLight position={[-16,32,14]} intensity={2.3} color="#fff1da"/>
    {floors.filter(floor => Math.abs(floor-currentFloor)<=1).map((floor) => <group key={floor} position={[0, floor * floorHeight, 0]}>
      <GalleryFloor upper={floor>0}/>
      <Text font="/fonts/cormorant-garamond-latin-500-normal.woff" position={[-20.5, 0.25, -20.5]} fontSize={0.9} color="#d9e6f4" anchorX="left" anchorY="middle">{`0${floor + 1} / QAVAT`}</Text>
      {stores.filter((store) => store.floor === floor + 1).map((store) => <Storefront key={store.id} store={store} storefront={storefronts[store.id]} product={products.find((item) => item.storeId === store.id && !item.isDemo)} active={selectedStore === store.id} onSelect={() => onSelectStore(store.id)} />)}
      {floor % 2 === 0 && <CoinPickup id={`hidden-coin-${floor + 1}`} collected={collectedCoinIds.includes(`hidden-coin-${floor + 1}`)} onCollect={onCollectCoin} />}
      {floor < 4 && <><Escalator position={[10, 0, 9]} /><Escalator position={[13, 0, 9]} reverse /><mesh position={[-16, 1.4, -7]}><boxGeometry args={[2.5, 2.8, 2.5]} /><meshStandardMaterial color="#7da1bb" metalness={0.75} roughness={0.2} transparent opacity={0.65} /></mesh></>}
    </group>)}
    {(['atrium','escalator'] as const).map((slot) => { const placement=promoSlots.find((item)=>item.slot_key===slot); const store=stores.find((item)=>item.id===placement?.store_id); return <PromoStand key={slot} store={store} slot={slot}/> })}
    <RepeatedColumns />
    {Array.from({length:13},(_,i)=><mesh key={i} position={[(i-6)*4,25,0]}><boxGeometry args={[.18,.32,48]}/><meshStandardMaterial color="#ac9b86"/></mesh>)}
    <mesh position={[0,25.2,0]}><boxGeometry args={[48,.08,48]}/><meshBasicMaterial color="#faf2de"/></mesh>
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
      const position = ref.current.position
      const walkable = (x: number, z: number) => floor === 0 || Math.abs(z) >= 8.4 || Math.abs(x) <= 3.6 || Math.abs(x) >= 12.4
      if (!walkable(position.x, position.z)) position.z = position.z < 0 ? -8.5 : 8.5
      const nextX = THREE.MathUtils.clamp(position.x + dir.x * dt * 8, -15.8, 15.8)
      const nextZ = THREE.MathUtils.clamp(position.z + dir.z * dt * 8, -15.8, 15.8)
      if (walkable(nextX, position.z)) position.x = nextX
      if (walkable(position.x, nextZ)) position.z = nextZ
      ref.current.position.y = floor * floorHeight
      onPosition(ref.current.position.x, ref.current.position.z)
      if (dir.lengthSq() > 0.01) ref.current.rotation.y = Math.atan2(dir.x, dir.z)
      const target = new THREE.Vector3(ref.current.position.x - Math.sin(yaw) * 7, floor * floorHeight + 2.8, ref.current.position.z + Math.cos(yaw) * 7)
      state.camera.position.lerp(target, 1 - Math.exp(-dt * 5))
      state.camera.lookAt(ref.current.position.x, floor * floorHeight + 1.68, ref.current.position.z)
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
    {[-.15,.15].map(x => <group key={x} position={[x,0,0]}>
      <mesh position={[0,.46,0]}><capsuleGeometry args={[.12,.55,4,10]}/><meshStandardMaterial color="#424944"/></mesh>
      <mesh position={[0,.1,.05]} scale={[1,.58,1.65]}><sphereGeometry args={[.15,12,10]}/><meshStandardMaterial color="#ddc7a5"/></mesh>
    </group>)}
    <mesh position={[0,1.15,0]} scale={[1.18,1,.72]}><capsuleGeometry args={[.28,.36,6,16]}/><meshStandardMaterial color="#927356" roughness={.94}/></mesh>
    {[-1,1].map(side=><group key={side} position={[side*.32,1.16,0]} rotation={[0,0,side*.12]}>
      <mesh><capsuleGeometry args={[.095,.31,4,10]}/><meshStandardMaterial color="#927356"/></mesh>
      <mesh position={[0,-.28,.01]}><sphereGeometry args={[.087,12,10]}/><meshStandardMaterial color="#bf9375"/></mesh>
    </group>)}
    <mesh position={[0,1.72,0]} scale={[.88,1.13,.93]}><sphereGeometry args={[.225,20,16]}/><meshStandardMaterial color="#cc9e80"/></mesh>
    <mesh position={[0,1.76,-.025]} scale={[.92,1.02,1]}><sphereGeometry args={[.23,20,14,0,Math.PI*2,0,1.65]}/><meshStandardMaterial color="#46362d"/></mesh>
  </group>
}

export function RemoteAvatar({ player, reaction }: { player: MallPlayer; reaction?: MallReaction }) {
  const ref=useRef<THREE.Group>(null!)
  useFrame((_,dt)=>{ if(ref.current) { const target=new THREE.Vector3(player.x,player.floor*floorHeight,player.z); ref.current.position.lerp(target,1-Math.exp(-dt*10)) } })
  return <group ref={ref} position={[player.x, player.floor * floorHeight, player.z]}>
    <mesh position={[0, 1.05, 0]}><capsuleGeometry args={[0.38, 0.95, 4, 8]} /><meshStandardMaterial color="#a98cff" roughness={0.4} /></mesh>
    <mesh position={[0, 1.95, 0]}><sphereGeometry args={[0.32, 14, 14]} /><meshStandardMaterial color="#f1c6a6" roughness={0.5} /></mesh>
    <Text font="/fonts/cormorant-garamond-latin-500-normal.woff" position={[0, 2.58, 0]} fontSize={0.28} color="#ffffff" anchorX="center" anchorY="middle" outlineWidth={0.035} outlineColor="#101725">{player.username.slice(0, 18)}</Text>
    {(player.isVip || player.isOwner) && <Text font="/fonts/cormorant-garamond-latin-500-normal.woff" position={[0,2.92,0]} fontSize={0.17} color={player.isOwner?'#f1ca69':'#7de4d1'} anchorX="center" anchorY="middle">{player.isOwner?'STORE OWNER':'VIP'}</Text>}
    {reaction && <Text font="/fonts/cormorant-garamond-latin-500-normal.woff" position={[0,3.65,0]} fontSize={0.62} color="#fff" anchorX="center" anchorY="middle">{reaction.emoji}</Text>}
  </group>
}
