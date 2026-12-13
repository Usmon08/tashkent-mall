import { Suspense, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { Html, OrbitControls } from '@react-three/drei'
import { ErrorBoundary } from './ErrorBoundary'
import ProductModel from './ProductModel'
import { modelLink, productImages } from './productMedia'
import type { Product } from './catalog'

function PhotoPreview({product,modelFailed=false}:{product:Product;modelFailed?:boolean}) {
  const [failed,setFailed]=useState(false)
  const url=productImages(product)[0]
  return <figure className="product-photo-preview">
    {url&&!failed?<img src={url} alt={product.name} onError={()=>setFailed(true)}/>:<p role="status">{url?'Mahsulot rasmi ochilmadi.':'Sotuvchi mahsulot rasmini hali kiritmagan.'}</p>}
    <figcaption>{modelFailed?'3D model ochilmadi · mahsulotning asl rasmi':'Mahsulotning asl rasmi · hajmli 3D model hali kiritilmagan'}</figcaption>
  </figure>
}
export default function ProductViewer({product}:{product:Product;category?:string}) {
  const url=modelLink(product)
  return <div className="product-viewer" data-product-id={product.id} data-display-kind={url?'model':'photo'}>
    {url?<ErrorBoundary key={product.id+url} fallback={<PhotoPreview key={product.id} product={product} modelFailed/>}>
      <Canvas frameloop="demand" dpr={[1,1.5]} camera={{position:[1.6,1.15,2],fov:42}} gl={{antialias:true}}>
        <hemisphereLight args={['#fff6e1','#77695a',2]}/><directionalLight position={[3,4,5]} intensity={2}/>
        <Suspense fallback={<Html center>Mahsulot modeli yuklanmoqda…</Html>}><ProductModel url={url}/></Suspense>
        <OrbitControls makeDefault target={[0,0,0]} enablePan={false} minDistance={1.2} maxDistance={5}/>
      </Canvas><span>Sotuvchi shu mahsulotga biriktirgan 3D model</span>
    </ErrorBoundary>:<PhotoPreview key={product.id} product={product}/>}
  </div>
}
