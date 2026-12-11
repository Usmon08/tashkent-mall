import { useEffect, useMemo, useState } from 'react'
import * as THREE from 'three'
import { Text } from '@react-three/drei'
import type { Product } from './catalog'

export function modelLink(product:Product) {
  return (product.galleryUrls ?? []).find(url=>/^https?:\/\//i.test(url) && /\.glb(?:[?#]|$)/i.test(url))
}
export function orderLink(product:Product) {
  if(product.isDemo) return null
  try {
    const url=new URL(product.orderUrl)
    return ['https:','http:'].includes(url.protocol) ? url.href : null
  } catch { return null }
}
export function ProductShape({ category, index=0 }: {category:string;index?:number}) {
  const color=['#a86c45','#3b6964','#d1b08a','#514b62'][index%4]
  const material=<meshStandardMaterial color={color} roughness={.55}/>
  if(['Moda','Sport','Outdoor','Bolalar'].includes(category)) return <group>
    <mesh position={[0,.26,0]}><boxGeometry args={[.32,.43,.12]}/>{material}</mesh>
    {[-1,1].map(side=><mesh key={side} position={[side*.23,.39,0]} rotation={[0,0,side*.55]}><boxGeometry args={[.19,.19,.12]}/>{material}</mesh>)}
    <mesh position={[0,.49,0]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[.05,.018,8,16]}/><meshStandardMaterial color="#e3cc9e"/></mesh>
  </group>
  if(category==='Texnika') return <group>
    <mesh position={[0,.23,0]}><boxGeometry args={[.5,.33,.055]}/><meshStandardMaterial color="#2b3035" metalness={.4} roughness={.25}/></mesh>
    <mesh position={[0,.23,.032]}><planeGeometry args={[.44,.27]}/><meshStandardMaterial color="#79acb7" emissive="#385e6b" emissiveIntensity={.25}/></mesh>
    <mesh position={[0,.045,0]}><boxGeometry args={[.06,.09,.06]}/>{material}</mesh>
    <mesh><boxGeometry args={[.26,.025,.16]}/>{material}</mesh>
  </group>
  if(category==='Kitoblar') return <group position={[0,.23,0]} rotation={[0,-.2,0]}>
    <mesh><boxGeometry args={[.32,.46,.09]}/>{material}</mesh>
    <mesh position={[.01,0,.051]}><planeGeometry args={[.25,.39]}/><meshStandardMaterial color="#e9dbbd"/></mesh>
  </group>
  if(category==='Aksessuar') return <group>
    <mesh position={[0,.2,0]}><boxGeometry args={[.38,.32,.18]}/>{material}</mesh>
    <mesh position={[0,.4,0]}><torusGeometry args={[.115,.018,8,20,Math.PI]}/><meshStandardMaterial color="#b99b59" metalness={.65}/></mesh>
  </group>
  if(['Kafe','Oziq-ovqat'].includes(category)) return <group>
    <mesh position={[0,.15,0]}><cylinderGeometry args={[.16,.12,.3,20]}/>{material}</mesh>
    <mesh position={[0,.31,0]} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[.14,20]}/><meshStandardMaterial color="#4a3023"/></mesh>
  </group>
  return <group>
    <mesh position={[0,.18,0]}><cylinderGeometry args={[.12,.16,.36,20]}/>{material}</mesh>
    <mesh position={[0,.39,0]}><cylinderGeometry args={[.09,.09,.06,16]}/><meshStandardMaterial color="#c5a96f" metalness={.5}/></mesh>
  </group>
}

export function ProductPhoto({url}:{url:string}) {
  const [texture,setTexture]=useState<THREE.Texture|null>(null)
  useEffect(()=>{
    let disposed=false
    let loaded:THREE.Texture|undefined
    setTexture(null)
    if(!url) return
    new THREE.TextureLoader().load(url,value=>{
      loaded=value
      if(disposed){value.dispose();return}
      value.colorSpace=THREE.SRGBColorSpace
      setTexture(value)
    },undefined,()=>undefined)
    return ()=>{disposed=true;loaded?.dispose()}
  },[url])
  return <mesh position={[0,.66,-.13]}><planeGeometry args={[.5,.4]}/><meshBasicMaterial color={texture?'#fff':'#d9c6a8'} map={texture??undefined} side={THREE.DoubleSide}/></mesh>
}

export function ShelfProducts({products,category,onSelect}:{products:Product[];category:string;onSelect:(product:Product)=>void}) {
  const visible=useMemo(()=>products.slice(0,9),[products])
  return <>{visible.map((product,index)=>{
    const side=index<3?-1:1
    const back=index>=6
    const z=(index%3-1)*.78-.4
    return <group key={product.id} position={back?[(index-7)*.72,1.14,-1.6]:[side*2.65,1.68,z]} rotation={[0,back?0:side<0?Math.PI/2:-Math.PI/2,0]}
      onClick={event=>{event.stopPropagation();onSelect(product)}}>
      <ProductShape category={category} index={index}/>
      <ProductPhoto url={product.imageUrl}/>
      <Text font="/fonts/cormorant-garamond-latin-500-normal.woff" position={[0,-.1,.13]} fontSize={.1} maxWidth={.7} color="#2c241c">{product.name}</Text>
    </group>
  })}</>
}
