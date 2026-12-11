import { ProductShape, ShelfProducts } from './StoreProducts'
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
import { escalator, slopeLength, boardEscalator, advanceEscalator, type EscalatorRide } from './escalators'

import { GalleryFloor, useWoodGrain } from './Gallery'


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
    <boxGeometry args={[0.42, floorHeight, 0.42]} /><meshStandardMaterial color="#b4aa97" metalness={0.65} roughness={0.25} />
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

function WindowMerchandise({ category, color }: { category: string; color: string }) {
  const fashion = ['Moda','Sport','Outdoor','Bolalar'].includes(category)
  return <group>
    <mesh position={[0,.15,0]}><cylinderGeometry args={[.59,.61,.3,24]}/><meshStandardMaterial color="#e3dbcb" roughness={.35}/></mesh>
    {fashion ? <group position={[0,.3,0]}>
      <mesh position={[0,1.1,0]} scale={[1,1,.65]}><capsuleGeometry args={[.19,.3,5,16]}/><meshStandardMaterial color={color} roughness={.95}/></mesh>
      <mesh position={[0,1.65,0]} scale={[.85,1.12,.9]}><sphereGeometry args={[.13,16,12]}/><meshStandardMaterial color="#e2dacb" roughness={.75}/></mesh>
      {[-1,1].map(side=><group key={side}>
        <mesh position={[side*.105,.46,0]}><capsuleGeometry args={[.073,.72,4,10]}/><meshStandardMaterial color="#423d36" roughness={.9}/></mesh>
        <mesh position={[side*.24,1.05,0]} rotation={[0,0,side*.08]}><capsuleGeometry args={[.055,.43,4,10]}/><meshStandardMaterial color={color} roughness={.9}/></mesh>
      </group>)}
    </group> : <group position={[0,.8,0]} scale={2.3}><ProductShape category={category}/></group>}
  </group>
}

function Storefront({ store, active, visualDetail, storefront, product, displayProducts, onProduct, onSelect }: { store: typeof stores[number]; active: boolean; visualDetail: boolean; storefront?: StorefrontData; product?: Product; displayProducts:Product[]; onProduct:(product:Product)=>void; onSelect: () => void }) {
  const [x, , z] = store.position
  const horizontal = Math.abs(z) > Math.abs(x)
  const wood = useWoodGrain()
  const rotation = horizontal ? (z > 0 ? Math.PI : 0) : (x > 0 ? -Math.PI / 2 : Math.PI / 2)
  return <group position={[x, 0, z]} rotation={[0, rotation, 0]} onClick={(e) => { e.stopPropagation(); onSelect() }}>
    {[-1,1].map(side=><mesh key={side} position={[side*3.8,1.98,0]}><boxGeometry args={[.2,3.96,5.3]}/><meshStandardMaterial color="#614e40"/></mesh>)}
    <mesh position={[0,1.98,-2.55]}><boxGeometry args={[7.8,3.96,.2]}/><meshStandardMaterial color="#ddd0bb"/></mesh>
    <mesh position={[0,3.98,0]}><boxGeometry args={[7.8,.12,5.3]}/><meshStandardMaterial color="#e8ddcc"/></mesh>
    <mesh position={[0,.015,0]} receiveShadow><boxGeometry args={[7.4,.025,5.1]}/><meshStandardMaterial map={wood} bumpMap={wood} bumpScale={.008} roughness={.42}/></mesh>
    {[-1,1].map(side=><group key={side}>
      {visualDetail && <group position={[side*2.4,0,2.02]}><WindowMerchandise category={store.category} color={['Moda','Go‘zallik','Uy uchun'].includes(store.category)?'#a58f79':store.color}/></group>}
      <mesh position={[side*2.4,1.4,2.68]}><planeGeometry args={[2.6,2.8]}/><meshPhysicalMaterial color="#d8e6e3" transparent opacity={.16} roughness={.035} metalness={.1} envMapIntensity={1.3} side={THREE.DoubleSide} depthWrite={false}/></mesh>
      <mesh position={[side*2.4,2.83,2.05]}><boxGeometry args={[2.4,.035,.22]}/><meshStandardMaterial color="#fff0cf" emissive="#ffd399" emissiveIntensity={1.2} toneMapped={false}/></mesh>
    </group>)}
    {[-3.72,-1.08,1.08,3.72].map(x=><mesh key={x} position={[x,1.45,2.7]}><boxGeometry args={[.075,2.84,.12]}/><meshStandardMaterial color="#4e483e"/></mesh>)}
    {furniture.map((item,index)=><group key={index} position={[item.x,0,item.z]}>
      <mesh position={[0,item.h/2,0]}><boxGeometry args={[item.w,item.h,item.d]}/><meshStandardMaterial color="#745c45" roughness={.7}/></mesh>
      {[.35,.85,1.3].filter(y=>y<item.h).map(y=><group key={y}>
        <mesh position={[0,y,0]}><boxGeometry args={[item.w+.04,.045,item.d+.04]}/><meshStandardMaterial color="#c3ad89" roughness={.32} metalness={.35}/></mesh>
        <mesh position={[0,y-.035,item.d/2+.023]}><boxGeometry args={[item.w,.012,.012]}/><meshBasicMaterial color="#ffe5bb" toneMapped={false}/></mesh>
      </group>)}

    </group>)}
    <Text font="/fonts/cormorant-garamond-latin-500-normal.woff" position={[0,2.35,-2.4]} fontSize={.35} color="#51422e">{store.name}</Text>
    <mesh position={[0,3.45,2.69]}><boxGeometry args={[7.78,1.02,.27]}/><meshStandardMaterial color={active ? '#65513e' : '#342f2b'} /></mesh>
    <mesh position={[0,2.94,2.85]}><planeGeometry args={[7.66,.045]}/><meshBasicMaterial color={storefront?.bannerColor ?? store.color}/></mesh>
    <Text font="/fonts/cormorant-garamond-latin-500-normal.woff" position={[0,3.45,2.84]} fontSize={.48} letterSpacing={.18} color="#fff1d6" anchorX="center" anchorY="middle">{store.name}</Text>
    <mesh position={[0,3.89,2.86]}><boxGeometry args={[7.5,.025,.035]}/><meshStandardMaterial color="#b5a17e" metalness={.8} roughness={.23}/></mesh>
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

function Escalator({ position, reverse = false }: { position: [number, number, number]; reverse?: boolean }) {
  const steps=useRef<THREE.InstancedMesh>(null!)
  const dummy=useMemo(()=>new THREE.Object3D(),[])
  useFrame(state=>{
    if(!steps.current) return
    const offset=state.clock.elapsedTime*escalator.beltSpeed/slopeLength*(reverse?-1:1)
    for(let i=0;i<26;i++) {
      const t=((i/26+offset)%1+1)%1
      dummy.position.set(0,t*5-.015,(t-.5)*8);dummy.updateMatrix()
      steps.current.setMatrixAt(i,dummy.matrix)
    }
    steps.current.instanceMatrix.needsUpdate=true
  })
  return <group position={position} rotation={[0, 0, 0]}>
    {[{z:4.45,y:0},{z:13.55,y:floorHeight}].map(deck=><group key={deck.z} position={[0,deck.y,deck.z-9]}>
      <mesh position={[0,-.005,0]} receiveShadow><boxGeometry args={[2.2,.08,1.1]}/><meshStandardMaterial color="#9b9f9b" metalness={.8} roughness={.45}/></mesh>
      <mesh rotation={[-Math.PI/2,0,reverse ? Math.PI/2 : -Math.PI/2]} position={[0,.041,reverse ? -.2 : .2]}><circleGeometry args={[.2,3]}/><meshBasicMaterial color={reverse?'#bd7149':'#417964'} side={THREE.DoubleSide}/></mesh>
      <mesh position={[0,.044,reverse ? -.08 : .08]}><boxGeometry args={[.055,.014,.27]}/><meshBasicMaterial color={reverse?'#bd7149':'#417964'}/></mesh>
    </group>)}
    <mesh position={[0, 2.38, 0]} rotation={[-Math.atan(5/8), 0, 0]}><boxGeometry args={[2.2, 0.18, Math.hypot(5,8)]} /><meshStandardMaterial color="#747a79" metalness={0.85} roughness={0.3} /></mesh>
    <instancedMesh ref={steps} args={[undefined,undefined,26]} frustumCulled={false} receiveShadow><boxGeometry args={[1.86,.11,.33]}/><meshStandardMaterial color="#8b9393" metalness={.85} roughness={.34}/></instancedMesh>
    {[-1.05,1.05].map(side=><group key={side}>
      <mesh position={[side,3,0]} rotation={[-Math.atan(5/8),0,0]}><boxGeometry args={[.045,.75,Math.hypot(5,8)]}/><meshPhysicalMaterial color="#cee0df" transparent opacity={.25} roughness={.08} metalness={.1} depthWrite={false}/></mesh>
      <mesh position={[side,3.4,0]} rotation={[-Math.atan(5/8),0,0]}><boxGeometry args={[.12,.085,Math.hypot(5,8)]}/><meshStandardMaterial color="#292d2b" roughness={.7}/></mesh>
    </group>)}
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

export function Mall({ interior, onProduct, detailed, floor: currentFloor, transitFloor = null, selectedStore, onSelectStore, collectedCoinIds, onCollectCoin, storefronts = {}, products = [], promoSlots = [] }: { interior:string|null; transitFloor?:number|null; onProduct:(product:Product)=>void; detailed: boolean; floor: number; selectedStore: string | null; onSelectStore: (id: string) => void; collectedCoinIds: string[]; onCollectCoin: (id: string) => void; storefronts?: Record<string, StorefrontData>; products?: Product[]; promoSlots?: {slot_key: 'atrium'|'escalator'; store_id: string|null}[] }) {
  const floors = useMemo(() => Array.from({ length: 5 }, (_, i) => i), [])
  return <>
    <color attach="background" args={['#e8e1d6']} /><fog attach="fog" args={['#e8e1d6', 42, 105]} />
    <hemisphereLight args={['#edf2fa','#9c866f',.9]}/><directionalLight castShadow position={[-16,32,14]} intensity={2.2} color="#fff0db" shadow-mapSize={[1024,1024]} shadow-camera-left={-26} shadow-camera-right={26} shadow-camera-top={26} shadow-camera-bottom={-26} shadow-camera-far={85} shadow-normalBias={.035}/>
    {floors.filter(floor => Math.abs(floor-currentFloor) <= (detailed ? 1 : 0) || floor===transitFloor).map((floor) => <group key={floor} position={[0, floor * floorHeight, 0]}>
      <GalleryFloor upper={floor>0}/>
      <Text font="/fonts/cormorant-garamond-latin-500-normal.woff" position={[-20.5, 2.6, -21.5]} fontSize={0.4} color="#544b3c" anchorX="left" anchorY="middle">{`ORBIT  /  LEVEL 0${floor + 1}`}</Text>
      {stores.filter((store) => store.floor === floor + 1).map((store) => <Storefront key={store.id} visualDetail={floor === currentFloor} store={store} storefront={storefronts[store.id]} product={detailed ? products.find((item) => item.storeId === store.id && !item.isDemo) : undefined} displayProducts={interior===store.id ? (products.some(p=>p.storeId===store.id&&!p.isDemo)?products.filter(p=>p.storeId===store.id&&!p.isDemo):storefronts[store.id]?.ownerId?[]:demoAssortment(store.id)) : []} onProduct={onProduct} active={selectedStore === store.id} onSelect={() => onSelectStore(store.id)} />)}
      {floor % 2 === 0 && <CoinPickup id={`hidden-coin-${floor + 1}`} collected={collectedCoinIds.includes(`hidden-coin-${floor + 1}`)} onCollect={onCollectCoin} />}
      {floor < 4 && <><Escalator position={[-2, 0, 9]} /><Escalator position={[1, 0, 9]} reverse /><mesh position={[-14, 1.4, -4]}><boxGeometry args={[2.5, 2.8, 2.5]} /><meshStandardMaterial color="#7da1bb" metalness={0.75} roughness={0.2} transparent opacity={0.65} /></mesh></>}
    </group>)}
    {(['atrium','escalator'] as const).map((slot) => { const placement=promoSlots.find((item)=>item.slot_key===slot); const store=stores.find((item)=>item.id===placement?.store_id); return <PromoStand key={slot} store={store} slot={slot}/> })}
    {!detailed && currentFloor>0 && transitFloor!==currentFloor-1 && <group position={[0,(currentFloor-1)*floorHeight,0]}><Escalator position={[-2,0,9]}/><Escalator position={[1,0,9]} reverse/></group>}
    <RepeatedColumns />
    {Array.from({length:9},(_,i)=><mesh key={'cross-'+i} position={[0,24.9,(i-4)*6]}><boxGeometry args={[48,.18,.08]}/><meshStandardMaterial color="#d3ccbe" roughness={.3} metalness={.5}/></mesh>)}
    {Array.from({length:13},(_,i)=><mesh key={i} position={[(i-6)*4,25,0]}><boxGeometry args={[.18,.32,48]}/><meshStandardMaterial color="#ac9b86"/></mesh>)}
    <mesh position={[0,25.2,0]}><boxGeometry args={[48,.08,48]}/><meshBasicMaterial color="#faf2de"/></mesh>
  </>
}

export function Avatar({ character, input, yaw, pitch, firstPerson, entry, floor, onFloor, onTransit, onInterior, onNearStore, onPosition }: { pitch:number;firstPerson:boolean;entry:{id:string;exit:boolean;key:number}|null;onTransit?:(floor:number|null)=>void;onInterior:(id:string|null)=>void; onFloor: (floor:number)=>void; character: string | null; input: { x: number; y: number }; yaw: number; floor: number; onNearStore: (id: string) => void; onPosition: (x: number, z: number) => void }) {
  const ref = useRef<THREE.Group>(null!)
  const walkModel=useRef<THREE.Group>(null!)
  const motion=useRef({speed:0,distance:0})
  const lastInterior=useRef<string|null>(null)
  const boomLength=useRef(4.8)
  const cameraTarget=useMemo(()=>new THREE.Vector3(),[])
  const lookTarget=useMemo(()=>new THREE.Vector3(),[])
  const direction=useMemo(()=>new THREE.Vector3(),[])
  const arrivedFloor=useRef<number|null>(null)
  useEffect(()=>{
    if(!entry||!ref.current) return
    const store=stores.find(item=>item.id===entry.id)
    if(!store) return
    const angle=rotationFor(store), z=entry.exit?3.6:1.1
    ref.current.position.set(store.position[0]+Math.sin(angle)*z,(store.floor-1)*floorHeight,store.position[2]+Math.cos(angle)*z)
    velocity.current.set(0,0,0)
    transfer.current=null
    arrivedFloor.current=null
    onTransit?.(null)
  },[entry])

  const transfer=useRef<EscalatorRide|null>(null)
  const velocity=useRef(new THREE.Vector3())
  const lastNearStore = useRef<string | null>(null)
  useEffect(() => {
    if(arrivedFloor.current===floor) arrivedFloor.current=null
    if(ref.current && !transfer.current && !canWalk(ref.current.position.x,ref.current.position.z,floor)) ref.current.position.set(0,floor*floorHeight,2)
  },[floor])
  useFrame((state, dt) => {
    const walkingFloor=arrivedFloor.current??floor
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
      const beltDt=Math.min(dt,.1)
      dt=Math.min(dt,.05)
      const intentX=dir.x,intentZ=dir.z
      const desired=dir.multiplyScalar(2.8)
      velocity.current.lerp(desired,1-Math.exp(-dt*14))
      let riding=!!transfer.current,walkingOnBelt=0
      if(!transfer.current) {
        const ride=boardEscalator(position.x,position.z,walkingFloor,intentZ)
        if(ride) { transfer.current=ride; riding=true; velocity.current.set(0,0,0); onTransit?.(ride.targetFloor) }
      }
      if(transfer.current) {
        const result=advanceEscalator(transfer.current,beltDt,intentX,intentZ)
        transfer.current=result.ride
        position.set(result.x,result.y,result.z)
        walkingOnBelt=result.walking
        const angle=result.ride.direction===1?0:Math.PI
        ref.current.rotation.y+=Math.atan2(Math.sin(angle-ref.current.rotation.y),Math.cos(angle-ref.current.rotation.y))*(1-Math.exp(-dt*7))
        if(result.done) {
          arrivedFloor.current=result.ride.targetFloor; onFloor(result.ride.targetFloor); transfer.current=null; velocity.current.set(0,0,0); onTransit?.(null)
        }
      } else {
        const next=movePosition(position.x,position.z,velocity.current.x*dt,velocity.current.z*dt,walkingFloor)
        position.set(next.x,walkingFloor*floorHeight,next.z)
      }
      const distance=Math.hypot(position.x-previousX,position.z-previousZ)
      motion.current.speed=riding?walkingOnBelt:distance/Math.max(dt,.001)
      motion.current.distance+=riding?walkingOnBelt*beltDt:distance
      if(walkModel.current) walkModel.current.visible=!firstPerson
      onPosition(ref.current.position.x, ref.current.position.z)
      if (!riding && motion.current.speed > .05) ref.current.rotation.y += Math.atan2(Math.sin(Math.atan2(velocity.current.x,velocity.current.z)-ref.current.rotation.y),Math.cos(Math.atan2(velocity.current.x,velocity.current.z)-ref.current.rotation.y))*(1-Math.exp(-dt*12))
      const inside=interiorStore(position.x,position.z,walkingFloor)
      if(lastInterior.current!== (inside?.id??null)) {
        lastInterior.current=inside?.id??null
        onInterior(lastInterior.current)
      }
      const preferred=riding?2.4:inside?3.8:5.2
      let clearance=preferred
      for(let distance=.25;distance<=preferred;distance+=.12) {
        if(!cameraClear(position.x+Math.sin(yaw)*distance,position.z+Math.cos(yaw)*distance,walkingFloor)) {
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
        cameraTarget.set(position.x+Math.sin(yaw)*boomLength.current,eye+(riding?.9:.65)-(riding?pitch*.3:pitch),position.z+Math.cos(yaw)*boomLength.current)
        lookTarget.set(position.x,eye-.5+pitch*.5,position.z)
      }
      // Resolve wall avoidance immediately. Smooth outward movement avoids zoom jumps.
      if(clearance<preferred || firstPerson || riding) state.camera.position.copy(cameraTarget)
      else state.camera.position.lerp(cameraTarget,1-Math.exp(-dt*12))
      state.camera.lookAt(lookTarget)
      let nearest: string | null = null, nearestDistance = Infinity
      for (const store of stores) {
        if (store.floor !== walkingFloor + 1) continue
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

