import React,{useState} from 'react'
import {createRoot} from 'react-dom/client'
import {Canvas} from '@react-three/fiber'
import ProductViewer from '../../src/ProductViewer'
import {ShelfProducts} from '../../src/StoreProducts'
import type {Product} from '../../src/catalog'
import '../../src/styles.css'
const base={storeId:'store-1',description:'Synthetic fixture',price:100,currency:'UZS' as const,orderUrl:'',isDemo:true}
const products:Product[]=[
 {...base,id:'bag',name:'Bag fixture',imageUrl:'https://assets.orbit.test/bag.svg'},
 {...base,id:'shoe',name:'Shoe fixture',imageUrl:'https://assets.orbit.test/shoe.svg'},
 {...base,id:'model',name:'Model fixture',imageUrl:'https://assets.orbit.test/bag.svg',galleryUrls:['https://assets.orbit.test/bag.glb']},
 {...base,id:'broken',name:'Broken model fixture',imageUrl:'https://assets.orbit.test/bag.svg',galleryUrls:['https://assets.orbit.test/broken.glb']},
 {...base,id:'empty',name:'No photo fixture',imageUrl:''},
 {...base,id:'nocors',name:'No CORS fixture',imageUrl:'https://assets.orbit.test/nocors.svg'},
]
function Fixture(){const [product,setProduct]=useState(products[0]);return <main><nav>{products.map(p=><button key={p.id} onClick={()=>setProduct(p)}>{p.id}</button>)}</nav><ProductViewer key={product.id} product={product}/><div id="shelf" style={{height:220}}><Canvas frameloop="demand" camera={{position:[1.5,.8,2],fov:45}}><ambientLight intensity={2}/><group position={[2.65,-1.68,0]}><ShelfProducts products={[product]} onSelect={()=>{}}/></group></Canvas></div></main>}
createRoot(document.getElementById('root')!).render(<Fixture/>);
