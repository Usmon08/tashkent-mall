import { useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'

// Both the showroom and the viewer use the model attached to this product record.
export default function ProductModel({url,size=1.35,centered=true}:{url:string;size?:number;centered?:boolean}) {
  const {scene}=useGLTF(url)
  const asset=useMemo(()=>{
    const model=scene.clone(true)
    model.updateMatrixWorld(true)
    const box=new THREE.Box3().setFromObject(model), dimensions=box.getSize(new THREE.Vector3()), center=box.getCenter(new THREE.Vector3())
    if(box.isEmpty()||!Number.isFinite(dimensions.length()))throw new Error('Mahsulot modeli bo‘sh yoki yaroqsiz.')
    model.position.sub(new THREE.Vector3(center.x,centered?center.y:box.min.y,center.z))
    return {model,scale:size/Math.max(dimensions.x,dimensions.y,dimensions.z,.001)}
  },[scene,size,centered])
  return <group scale={asset.scale}><primitive object={asset.model} dispose={null}/></group>
}
