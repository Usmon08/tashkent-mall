import { Suspense, useEffect, useMemo, useState } from 'react'
import * as THREE from 'three'
import { Html, Text } from '@react-three/drei'
import { ErrorBoundary } from './ErrorBoundary'
import ProductModel from './ProductModel'
import { modelLink, productImages } from './productMedia'
import type { Product } from './catalog'
export { modelLink, orderLink } from './productMedia'

export function ProductPhoto({url,label='Mahsulot rasmi',width=.64,height=.58}:{url?:string;label?:string;width?:number;height?:number}) {
  const [asset,setAsset]=useState<{url:string;texture:THREE.Texture;ratio:number}|null>(null)
  const [failed,setFailed]=useState<string|null>(null)
  useEffect(()=>{
    let disposed=false,loaded:THREE.Texture|undefined
    if(!url)return
    new THREE.TextureLoader().load(url,value=>{
      loaded=value;if(disposed){value.dispose();return}
      value.colorSpace=THREE.SRGBColorSpace
      const image=value.image as {width:number;height:number}
      setAsset({url,texture:value,ratio:image.width/Math.max(image.height,1)})
    },undefined,()=>{if(!disposed)setFailed(url)})
    return()=>{disposed=true;loaded?.dispose()}
  },[url])
  const current=asset?.url===url?asset:null
  const w=current?Math.min(width,height*current.ratio):width
  const h=current?Math.min(height,width/current.ratio):height
  return <group>
    <mesh position={[0,0,-.018]}><boxGeometry args={[width+.035,height+.035,.025]}/><meshStandardMaterial color="#eee8dd" roughness={.8}/></mesh>
    {current?<mesh><planeGeometry args={[w,h]}/><meshBasicMaterial map={current.texture} toneMapped={false} side={THREE.DoubleSide}/></mesh>:
      url&&failed===url?<Html transform distanceFactor={1} style={{pointerEvents:'none'}}><img src={url} alt={label} style={{width:width*400,height:height*400,objectFit:'contain',background:'#eee8dd',display:'block'}}/></Html>:
      <Text font="/fonts/cormorant-garamond-latin-500-normal.woff" position={[0,0,.002]} fontSize={.07} maxWidth={width*.9} color="#685e4f">{url?'Rasm yuklanmoqda…':'Rasm kiritilmagan'}</Text>}
  </group>
}

export function ProductPresentation({product,size=.6,loadModel=true}:{product:Product;size?:number;loadModel?:boolean}) {
  const model=loadModel?modelLink(product):undefined
  const photo=<group position={[0,size/2,0]}><ProductPhoto url={productImages(product)[0]} label={product.name} width={size} height={size}/></group>
  if(!model)return photo
  return <ErrorBoundary key={product.id+model} fallback={photo}><Suspense fallback={photo}><ProductModel url={model} size={size} centered={false}/></Suspense></ErrorBoundary>
}

export function ShelfProducts({products,onSelect}:{products:Product[];category?:string;onSelect:(product:Product)=>void}) {
  const visible=useMemo(()=>products.slice(0,9),[products])
  return <>{visible.map((product,index)=>{
    const side=index<3?-1:1,back=index>=6,z=(index%3-1)*.78-.4
    return <group key={product.id} position={back?[(index-7)*.72,1.14,-1.6]:[side*2.65,1.68,z]} rotation={[0,back?0:side<0?Math.PI/2:-Math.PI/2,0]}
      onClick={event=>{event.stopPropagation();onSelect(product)}}>
      <ProductPresentation product={product}/>
      <Text font="/fonts/cormorant-garamond-latin-500-normal.woff" position={[0,-.1,.035]} fontSize={.09} maxWidth={.69} color="#2c241c">{product.name}</Text>
      <Text font="/fonts/cormorant-garamond-latin-500-normal.woff" position={[0,-.2,.035]} fontSize={.06} maxWidth={.69} color="#6b5b45">{product.price.toLocaleString('uz-UZ')} {product.currency==='UZS'?'so‘m':'COIN'}</Text>
    </group>
  })}</>
}
