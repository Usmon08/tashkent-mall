import { ShelfProducts } from './StoreProducts'
import { demoAssortment } from './catalog'
import { canWalk, cameraClear, furniture, interiorStore, localPoint, movePosition, rotationFor } from './navigation'
import { CharacterModel } from './CharacterModel'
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

function Storefront({ store, active, storefront, product, displayProducts, onProduct, onSelect }: { store: typeof stores[number]; active: boolean; storefront?: StorefrontData; product?: Product; displayProducts:Product[]; onProduct:(product:Product)=>void; onSelect: () => void }) {
  const [x, , z] = store.position
  const horizontal = Math.abs(z) > Math.abs(x)
  const display = useWindowDisplay(store.category, storefront?.bannerColor ?? store.color)
  const rotation = horizontal ? (z > 0 ? Math.PI : 0) : (x > 0 ? -Math.PI / 2 : Math.PI / 2)
  return <group position={[x, 0, z]} rotation={[0, rotation, 0]} onClick={(e) => { e.stopPropagation(); onSelect() }}>
    {[-1,1].map(side=><mesh key={side} position={[side*3.8,1.98,0]}><boxGeometry args={[.2,3.96,5.3]}/><meshStandardMaterial color="#614e40"/></mesh>)}
    <mesh position={[0,1.98,-2.55]}><boxGeometry args={[7.8,3.96,.2]}/><meshStandardMaterial color="#ddd0bb"/></mesh>
    <mesh position={[0,3.98,0]}><boxGeometry args={[7.8,.12,5.3]}/><meshStandardMaterial color="#e8ddcc"/></mesh>
    {[-1,1].map(side=><mesh key={side} position={[side*2.4,1.4,2.65]}><planeGeometry args={[2.6,2.8]}/><meshBasicMaterial map={display} side={THREE.DoubleSide}/></mesh>)}
    {[-3.72,-1.08,1.08,3.72].map(x=><mesh key={x} position={[x,1.45,2.7]}><boxGeometry args={[.075,2.84,.12]}/><meshStandardMaterial color="#4e483e"/></mesh>)}
    {furniture.map((item,index)=><group key={index} position={[item.x,0,item.z]}>
      <mesh position={[0,item.h/2,0]}><boxGeometry args={[item.w,item.h,item.d]}/><meshStandardMaterial color="#987759"/></mesh>
      {[.35,.85,1.3].filter(y=>y<item.h).map(y=><mesh key={y} position={[0,y,0]}><boxGeometry args={[item.w+.04,.07,item.d+.04]}/><meshStandardMaterial color="#d9bd91"/></mesh>)}

    </group>)}
    <Text font="/fonts/cormorant-garamond-latin-500-normal.woff" position={[0,2.35,-2.4]} fontSize={.35} color="#51422e">{store.name}</Text>
    <mesh position={[0,3.45,2.69]}><boxGeometry args={[7.78,1.02,.27]}/><meshStandardMaterial color={active ? '#65513e' : '#342f2b'} /></mesh>
    <mesh position={[0,2.94,2.85]}><planeGeometry args={[7.66,.045]}/><meshBasicMaterial color={storefront?.bannerColor ?? store.color}/></mesh>
    <Text font="/fonts/cormorant-garamond-latin-500-normal.woff" position={[0,3.45,2.84]} fontSize={.48} letterSpacing={.18} color="#fff1d6" anchorX="center" anchorY="middle">{store.name}</Text>
    <ShelfProducts products={displayProducts} category={store.category} onSelect={onProduct}/>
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

function Escalator({ position }: { position: [number, number, number]; reverse?: boolean }) {
  return <group position={position} rotation={[0, 0, 0]}>
    <mesh position={[0, 2.5, 0]} rotation={[-Math.atan(5/8), 0, 0]}><boxGeometry args={[2.2, 0.18, Math.hypot(5,8)]} /><meshStandardMaterial color="#92a6bb" metalness={0.8} roughness={0.25} /></mesh>
    <mesh position={[-1.05, 3.1, 0]} rotation={[-Math.atan(5/8), 0, 0]}><boxGeometry args={[0.08, 0.08, Math.hypot(5,8)]} /><meshStandardMaterial color="#71e1d0" emissive="#31bba8" emissiveIntensity={0.7} /></mesh>
    <mesh position={[1.05, 3.1, 0]} rotation={[-Math.atan(5/8), 0, 0]}><boxGeometry args={[0.08, 0.08, Math.hypot(5,8)]} /><meshStandardMaterial color="#71e1d0" emissive="#31bba8" emissiveIntensity={0.7} /></mesh>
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

export function Mall({ interior, onProduct, detailed, floor: currentFloor, selectedStore, onSelectStore, collectedCoinIds, onCollectCoin, storefronts = {}, products = [], promoSlots = [] }: { interior:string|null; onProduct:(product:Product)=>void; detailed: boolean; floor: number; selectedStore: string | null; onSelectStore: (id: string) => void; collectedCoinIds: string[]; onCollectCoin: (id: string) => void; storefronts?: Record<string, StorefrontData>; products?: Product[]; promoSlots?: {slot_key: 'atrium'|'escalator'; store_id: string|null}[] }) {
  const floors = useMemo(() => Array.from({ length: 5 }, (_, i) => i), [])
  return <>
    <color attach="background" args={['#eadfcf']} /><fog attach="fog" args={['#e7dccd', 38, 89]} />
    <hemisphereLight args={['#fff4dd','#a68d77',1.75]}/><directionalLight position={[-16,32,14]} intensity={2.3} color="#fff1da"/>
    {floors.filter(floor => Math.abs(floor-currentFloor) <= (detailed ? 1 : 0)).map((floor) => <group key={floor} position={[0, floor * floorHeight, 0]}>
      <GalleryFloor upper={floor>0}/>
      <Text font="/fonts/cormorant-garamond-latin-500-normal.woff" position={[-20.5, 0.25, -20.5]} fontSize={0.9} color="#d9e6f4" anchorX="left" anchorY="middle">{`0${floor + 1} / QAVAT`}</Text>
      {stores.filter((store) => store.floor === floor + 1).map((store) => <Storefront key={store.id} store={store} storefront={storefronts[store.id]} product={detailed ? products.find((item) => item.storeId === store.id && !item.isDemo) : undefined} displayProducts={interior===store.id ? (products.some(p=>p.storeId===store.id&&!p.isDemo)?products.filter(p=>p.storeId===store.id&&!p.isDemo):storefronts[store.id]?.ownerId?[]:demoAssortment(store.id)) : []} onProduct={onProduct} active={selectedStore === store.id} onSelect={() => onSelectStore(store.id)} />)}
      {floor % 2 === 0 && <CoinPickup id={`hidden-coin-${floor + 1}`} collected={collectedCoinIds.includes(`hidden-coin-${floor + 1}`)} onCollect={onCollectCoin} />}
      {floor < 4 && <><Escalator position={[-2, 0, 9]} /><Escalator position={[1, 0, 9]} reverse /><mesh position={[-14, 1.4, -4]}><boxGeometry args={[2.5, 2.8, 2.5]} /><meshStandardMaterial color="#7da1bb" metalness={0.75} roughness={0.2} transparent opacity={0.65} /></mesh></>}
    </group>)}
    {(['atrium','escalator'] as const).map((slot) => { const placement=promoSlots.find((item)=>item.slot_key===slot); const store=stores.find((item)=>item.id===placement?.store_id); return <PromoStand key={slot} store={store} slot={slot}/> })}
    {!detailed && currentFloor>0 && <group position={[0,(currentFloor-1)*floorHeight,0]}><Escalator position={[-2,0,9]}/><Escalator position={[1,0,9]}/></group>}
    <RepeatedColumns />
    {Array.from({length:13},(_,i)=><mesh key={i} position={[(i-6)*4,25,0]}><boxGeometry args={[.18,.32,48]}/><meshStandardMaterial color="#ac9b86"/></mesh>)}
    <mesh position={[0,25.2,0]}><boxGeometry args={[48,.08,48]}/><meshBasicMaterial color="#faf2de"/></mesh>
  </>
}

export function Avatar({ character, input, yaw, pitch, firstPerson, entry, floor, onFloor, onInterior, onNearStore, onPosition }: { pitch:number;firstPerson:boolean;entry:{id:string;exit:boolean;key:number}|null;onInterior:(id:string|null)=>void; onFloor: (floor:number)=>void; character: string | null; input: { x: number; y: number }; yaw: number; floor: number; onNearStore: (id: string) => void; onPosition: (x: number, z: number) => void }) {
  const ref = useRef<THREE.Group>(null!)
  const walkModel=useRef<THREE.Group>(null!)
  const motion=useRef({speed:0,distance:0})
  const lastInterior=useRef<string|null>(null)
  const boomLength=useRef(4.8)
  const cameraTarget=useMemo(()=>new THREE.Vector3(),[])
  const lookTarget=useMemo(()=>new THREE.Vector3(),[])
  const direction=useMemo(()=>new THREE.Vector3(),[])
  useEffect(()=>{
    if(!entry||!ref.current) return
    const store=stores.find(item=>item.id===entry.id)
    if(!store) return
    const angle=rotationFor(store), z=entry.exit?3.6:1.1
    ref.current.position.set(store.position[0]+Math.sin(angle)*z,(store.floor-1)*floorHeight,store.position[2]+Math.cos(angle)*z)
    velocity.current.set(0,0,0)
    transfer.current=null
  },[entry])

  const transfer=useRef<{from:number;to:number;progress:number;x:number;start:number;end:number}|null>(null)
  const cooldown=useRef(0)
  const velocity=useRef(new THREE.Vector3())
  const lastNearStore = useRef<string | null>(null)
  useEffect(() => {
    if(ref.current && !canWalk(ref.current.position.x,ref.current.position.z,floor)) ref.current.position.set(0,floor*floorHeight,2)
  },[floor])
  useFrame((state, dt) => {
    const keys = (window as any).__mallKeys ?? {}
    const forward = input.y + (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0)
    const sideways = input.x + (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0)
    const length=Math.hypot(sideways,forward)
    const dir=direction.set(sideways,0,-forward).multiplyScalar(length>1?1/length:1)
    const dx=dir.x,dz=dir.z
    dir.set(dx*Math.cos(yaw)+dz*Math.sin(yaw),0,-dx*Math.sin(yaw)+dz*Math.cos(yaw))
    if (ref.current) {
      const position = ref.current.position
      const previousX=position.x, previousZ=position.z
      dt=Math.min(dt,.05)
      const desired=dir.multiplyScalar(2.8)
      velocity.current.lerp(desired,1-Math.exp(-dt*14))
      if(transfer.current) {
        const ride=transfer.current
        ride.progress=Math.min(1,ride.progress+dt/2.8)
        position.set(ride.x,(ride.from+(ride.to-ride.from)*ride.progress)*floorHeight,THREE.MathUtils.lerp(ride.start,ride.end,ride.progress))
        if(ride.progress===1) { onFloor(ride.to); transfer.current=null; cooldown.current=2 }
      } else {
        cooldown.current=Math.max(0,cooldown.current-dt)
        const next=movePosition(position.x,position.z,velocity.current.x*dt,velocity.current.z*dt,floor)
        position.set(next.x,floor*floorHeight,next.z)
        if(cooldown.current===0) {
          if(floor<4 && Math.abs(position.x+2)<.65 && Math.abs(position.z-4.7)<.7)
            transfer.current={from:floor,to:floor+1,progress:0,x:-2,start:5,end:13.7}
          if(floor>0 && Math.abs(position.x-1)<.65 && Math.abs(position.z-13.7)<.7)
            transfer.current={from:floor,to:floor-1,progress:0,x:1,start:13,end:4.3}
        }
      }
      const distance=Math.hypot(position.x-previousX,position.z-previousZ)
      motion.current.speed=transfer.current?0:distance/Math.max(dt,.001)
      motion.current.distance+=transfer.current?0:distance
      if(walkModel.current) walkModel.current.visible=!firstPerson
      onPosition(ref.current.position.x, ref.current.position.z)
      if (motion.current.speed > .05) ref.current.rotation.y += Math.atan2(Math.sin(Math.atan2(velocity.current.x,velocity.current.z)-ref.current.rotation.y),Math.cos(Math.atan2(velocity.current.x,velocity.current.z)-ref.current.rotation.y))*(1-Math.exp(-dt*12))
      const inside=interiorStore(position.x,position.z,floor)
      if(lastInterior.current!== (inside?.id??null)) {
        lastInterior.current=inside?.id??null
        onInterior(lastInterior.current)
      }
      const preferred=inside?3.8:5.2
      let clearance=preferred
      for(let distance=.25;distance<=preferred;distance+=.12) {
        if(!cameraClear(position.x+Math.sin(yaw)*distance,position.z+Math.cos(yaw)*distance,floor)) {
          clearance=Math.max(.25,distance-.24)
          break
        }
      }
      boomLength.current=clearance<boomLength.current?clearance:THREE.MathUtils.damp(boomLength.current,clearance,4,dt)
      if(walkModel.current) walkModel.current.visible=!(firstPerson || boomLength.current<.65)
      const eye=position.y+1.7
      if(firstPerson || boomLength.current<.65) {
        cameraTarget.set(position.x,eye,position.z)
        lookTarget.set(position.x-Math.sin(yaw)*4,eye+pitch*3,position.z-Math.cos(yaw)*4)
      } else {
        cameraTarget.set(position.x+Math.sin(yaw)*boomLength.current,eye+.65-pitch,position.z+Math.cos(yaw)*boomLength.current)
        lookTarget.set(position.x,eye-.5+pitch*.5,position.z)
      }
      // Resolve wall avoidance immediately. Smooth outward movement avoids zoom jumps.
      if(clearance<preferred || firstPerson) state.camera.position.copy(cameraTarget)
      else state.camera.position.lerp(cameraTarget,1-Math.exp(-dt*12))
      state.camera.lookAt(lookTarget)
      let nearest: string | null = null, nearestDistance = Infinity
      for (const store of stores) {
        if (store.floor !== floor + 1) continue
        const point=localPoint(store,position.x,position.z)
        const distance = Math.hypot(store.position[0] - ref.current.position.x, store.position[2] - ref.current.position.z)
        if (Math.abs(point.x)<3.4 && point.z<2.2 && distance < nearestDistance) { nearest = store.id; nearestDistance = distance }
      }
      if (nearest && nearestDistance < 3.3) {
        if (lastNearStore.current !== nearest) { lastNearStore.current = nearest; onNearStore(nearest) }
      } else if (nearestDistance > 7) lastNearStore.current = null
    }
  })
  return <group ref={ref} position={[0, 0, 2]}>
    <group ref={walkModel}><CharacterModel name={character} motion={motion}/></group>
  </group>
}

export function RemoteAvatar({ player, reaction }: { player: MallPlayer; reaction?: MallReaction }) {
  const ref=useRef<THREE.Group>(null!)
  const motion=useRef({speed:0,distance:0})
  const target=useMemo(()=>new THREE.Vector3(),[])
  useFrame((_,dt)=>{
    if(!ref.current) return
    const position=ref.current.position
    const previousX=position.x,previousZ=position.z
    target.set(player.x,player.floor*floorHeight,player.z)
    position.lerp(target,1-Math.exp(-Math.min(dt,.05)*10))
    const dx=position.x-previousX,dz=position.z-previousZ
    const distance=Math.hypot(dx,dz)
    motion.current.speed=Math.min(2.8,distance/Math.max(dt,.001))
    motion.current.distance+=distance
    if(distance>.002) {
      const angle=Math.atan2(dx,dz)-ref.current.rotation.y
      ref.current.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-dt*12))
    }
  })
  return <group ref={ref} position={[player.x, player.floor * floorHeight, player.z]}>
    <CharacterModel name={player.character} motion={motion}/>
    <Text font="/fonts/cormorant-garamond-latin-500-normal.woff" position={[0, 2.58, 0]} fontSize={0.28} color="#ffffff" anchorX="center" anchorY="middle" outlineWidth={0.035} outlineColor="#101725">{player.username.slice(0, 18)}</Text>
    {(player.isVip || player.isOwner) && <Text font="/fonts/cormorant-garamond-latin-500-normal.woff" position={[0,2.92,0]} fontSize={0.17} color={player.isOwner?'#f1ca69':'#7de4d1'} anchorX="center" anchorY="middle">{player.isOwner?'STORE OWNER':'VIP'}</Text>}
    {reaction && <Text font="/fonts/cormorant-garamond-latin-500-normal.woff" position={[0,3.65,0]} fontSize={0.62} color="#fff" anchorX="center" anchorY="middle">{reaction.emoji}</Text>}
  </group>
}
