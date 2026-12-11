import { Suspense, useMemo } from 'react'
import { Canvas } from '@react-three/fiber'
import { Center, Html, OrbitControls, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { ErrorBoundary } from './ErrorBoundary'
import { ProductShape, modelLink } from './StoreProducts'
import type { Product } from './catalog'

function SellerModel({url}:{url:string}) {
  const {scene}=useGLTF(url)
  const {model,scale}=useMemo(()=>{
    const model=scene.clone(true)
    const size=new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3())
    return {model,scale:1.35/Math.max(size.x,size.y,size.z,.001)}
  },[scene])
  return <Center><primitive object={model} scale={scale} dispose={null}/></Center>
}
export default function ProductViewer({product,category}:{product:Product;category:string}) {
  const url=modelLink(product)
  return <div className="product-viewer">
    <Canvas frameloop="demand" dpr={[1,1.5]} camera={{position:[1.6,1.15,2],fov:42}} gl={{antialias:true}}>
      <hemisphereLight args={['#fff6e1','#77695a',2]}/><directionalLight position={[3,4,5]} intensity={2}/>
      <ErrorBoundary key={url} fallback={<><Center><ProductShape category={category}/></Center><Html center><span className="model-load-status">3D model ochilmadi</span></Html></>}>
        <Suspense fallback={<Html center>3D yuklanmoqda…</Html>}>
          {url?<SellerModel url={url}/>:<Center><group scale={2.2}><ProductShape category={category}/></group></Center>}
        </Suspense>
      </ErrorBoundary>
      <OrbitControls makeDefault target={[0,0,0]} enablePan={false} minDistance={1.2} maxDistance={5}/>
    </Canvas>
    <span>{url?'Sotuvchi taqdim etgan 3D model':'Namuna 3D shakl · mahsulot rasmini tekshiring'}</span>
  </div>
}
