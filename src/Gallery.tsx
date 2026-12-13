import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { escalator } from './escalators'

let woodGrain: THREE.CanvasTexture | undefined
export function useWoodGrain() {
  return useMemo(()=>{
    if(woodGrain) return woodGrain
    const canvas=document.createElement('canvas');canvas.width=canvas.height=256
    const ctx=canvas.getContext('2d')!
    ctx.fillStyle='#b9a083';ctx.fillRect(0,0,256,256)
    for(let plank=0;plank<4;plank++) {
      ctx.fillStyle=['#bca387','#b39a7e','#bfa78c','#b79c7d'][plank];ctx.fillRect(plank*64,0,64,256)
      for(let line=0;line<30;line++) {
        ctx.beginPath()
        for(let y=0;y<=256;y+=8){const x=plank*64+line*2+Math.sin(y*.045+line)*.9;if(y===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)}
        ctx.strokeStyle=line%3?'#745c3b19':'#f4e4ca33';ctx.lineWidth=.65;ctx.stroke()
      }
      ctx.fillStyle='#7b674e66';ctx.fillRect(plank*64,0,.8,256);ctx.fillRect(plank*64,(plank%2)*128,64,.8)
    }
    woodGrain=new THREE.CanvasTexture(canvas);woodGrain.colorSpace=THREE.SRGBColorSpace
    woodGrain.wrapS=woodGrain.wrapT=THREE.RepeatWrapping;woodGrain.repeat.set(2,2)
    return woodGrain
  },[])
}

// Paint the display locally so storefronts also work on slow connections.
export function useWindowDisplay(category: string, accent: string) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 768
    canvas.height = 256
    const ctx = canvas.getContext('2d')!
    const light = ctx.createLinearGradient(0, 0, 0, 256)
    light.addColorStop(0, '#564337')
    light.addColorStop(.33, '#ece1cc')
    light.addColorStop(1, '#a18a73')
    ctx.fillStyle = light
    ctx.fillRect(0, 0, 768, 256)
    for (let i = 0; i < 42; i++) {
      ctx.fillStyle = 'rgba(85,57,35,.14)'
      ctx.fillRect(i * 19, 0, 2, 256)
    }
    for (let bay = 0; bay < 3; bay++) {
      const x = bay * 256
      const glow = ctx.createRadialGradient(x + 128, 34, 1, x + 128, 34, 138)
      glow.addColorStop(0, '#fff1cdbb')
      glow.addColorStop(1, '#fff1cd00')
      ctx.fillStyle = glow
      ctx.fillRect(x, 0, 256, 256)
      ctx.fillStyle = '#fff5dc'
      ctx.fillRect(x + 38, 12, 180, 4)
      for (let row = 0; row < 2; row++) {
        const shelf = 123 + row * 86
        for (let i = 0; i < 6; i++) {
          const left = x + 26 + i * 34
          const height = 28 + (i * 7 + bay * 11 + row * 13) % 26
          ctx.fillStyle = [accent, '#443d36', '#e9d9b9', '#937356'][(i + row + bay) % 4]
          if (['Moda','Sport','Outdoor','Bolalar'].includes(category)) {
            ctx.beginPath()
            for (const [dx,dy] of [[5,5],[10,0],[17,0],[27,8],[22,16],[19,12],[20,height],[4,height],[6,12],[1,16],[-3,9]]) ctx.lineTo(left+dx,shelf-height+dy)
            ctx.closePath()
            ctx.fill()
          } else {
            ctx.fillRect(left, shelf-height, category === 'Kitoblar' ? 11 : 22, height)
            ctx.fillStyle = '#f6ecd6'
            ctx.fillRect(left+3,shelf-height+7,8,3)
          }
        }
        ctx.fillStyle='#615044'
        ctx.fillRect(x+16,shelf,224,5)
        ctx.fillStyle='#ffe3a7'
        ctx.fillRect(x+16,shelf+5,224,2)
      }
    }
    const map = new THREE.CanvasTexture(canvas)
    map.colorSpace = THREE.SRGBColorSpace
    return map
  }, [category, accent])
  useEffect(() => () => texture.dispose(), [texture])
  return texture
}

function Foliage() {
  const mesh=useRef<THREE.InstancedMesh>(null!)
  useLayoutEffect(()=>{
    const dummy=new THREE.Object3D()
    for(let i=0;i<36;i++) {
      const angle=i*2.39996,radius=.25+(i%5)*.12
      dummy.position.set(Math.cos(angle)*radius,2.15+Math.sin(i*1.7)*.43,Math.sin(angle)*radius)
      dummy.rotation.set(Math.sin(i)*.5,angle,Math.cos(i)*.4)
      dummy.scale.set(.55,.15,.95);dummy.updateMatrix()
      mesh.current.setMatrixAt(i,dummy.matrix)
      mesh.current.setColorAt(i,new THREE.Color(['#556847','#71805a','#87936c','#3e5637'][i%4]))
    }
    mesh.current.instanceMatrix.needsUpdate=true
    if(mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate=true
  },[])
  return <instancedMesh ref={mesh} args={[undefined,undefined,36]}><sphereGeometry args={[.58,10,7]}/><meshStandardMaterial roughness={.93}/></instancedMesh>
}

export function GalleryFloor({ upper }: { upper: boolean }) {
  const stone = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 256
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#ded9ce'
    ctx.fillRect(0,0,256,256)
    let seed = 31
    const next = () => ((seed = seed * 16807 % 2147483647) / 2147483647)
    for (let i=0; i<2200; i++) {
      ctx.fillStyle = i % 2 ? '#7c766813' : '#ffffff34'
      ctx.fillRect(next()*256,next()*256,next()*2+.4,.6)
    }
    for(let vein=0;vein<8;vein++) {
      ctx.beginPath(); const start=next()*320-40
      for(let y=-10;y<270;y+=4) {
        const x=start+Math.sin(y*.024+vein)*14+y*.24
        if(y===-10) ctx.moveTo(x,y); else ctx.lineTo(x,y)
      }
      ctx.strokeStyle=vein%2?'#a9a18d35':'#f7f2e64a'; ctx.lineWidth=vein%3===0?1.3:.5;ctx.stroke()
    }
    ctx.strokeStyle = '#b3ad9f'
    ctx.lineWidth = .6
    ctx.strokeRect(0,0,256,256)
    const map = new THREE.CanvasTexture(canvas)
    map.colorSpace = THREE.SRGBColorSpace
    map.wrapS = map.wrapT = THREE.RepeatWrapping
    return map
  }, [])
  useEffect(() => () => stone.dispose(), [stone])
  // A wide central bridge keeps the spawn, coins and promotion stand accessible.
  const left=escalator.openingLeft,right=escalator.openingRight,end=escalator.openingEnd
  const spans = upper ? [
    [0,-16,48,16], [0,(24+end)/2,48,24-end],
    [(-24+left)/2,(8+end)/2,24+left,end-8],[(24+right)/2,(8+end)/2,24-right,end-8],
    [-18,0,12,16],[18,0,12,16],[0,-1.5,10,13],
    [(-5+left)/2,6.5,left+5,3],[(5+right)/2,6.5,5-right,3],
  ] : [[0,0,48,48]]
  return <>
    {upper && [left,right].map(x=><group key={'shaft-'+x} position={[x,0,(5+end)/2]}>
      <mesh position={[0,.5,0]}><boxGeometry args={[.05,1,end-5]}/><meshPhysicalMaterial color="#d1e5e2" transparent opacity={.22} roughness={.08} depthWrite={false}/></mesh>
      <mesh position={[0,1.04,0]}><boxGeometry args={[.075,.065,end-5]}/><meshStandardMaterial color="#a99b80" metalness={.8} roughness={.25}/></mesh>
    </group>)}
    {spans.map(([x,z,w,d]) => <mesh key={x+','+z} position={[x,-.18,z]} receiveShadow>
      <boxGeometry args={[w,.36,d]}/><meshStandardMaterial color="#c0ae98" roughness={.46}/>
      <mesh rotation={[-Math.PI/2,0,0]} position={[0,.182,0]} scale={[w,d,1]}>
        <planeGeometry args={[1,1]} onUpdate={geometry => {
          const uv = geometry.attributes.uv
          uv.setXY(0,0,d/2); uv.setXY(1,w/2,d/2); uv.setXY(2,0,0); uv.setXY(3,w/2,0)
          uv.needsUpdate = true
        }}/>
        <meshStandardMaterial map={stone} bumpMap={stone} bumpScale={.006} roughness={.28} metalness={.08} envMapIntensity={.6}/>
      </mesh>
    </mesh>)}
    {upper && [-14,0,14].flatMap(x => [-15,15].map(z =>
      <mesh key={x+','+z} position={[x,-.366,z]} rotation={[Math.PI/2,0,0]}>
        <planeGeometry args={[8,.09]}/><meshBasicMaterial color="#fff3ca"/>
      </mesh>))}
    {upper && [-8.5,8.5].flatMap(x => [[x,-8,7,.07],[x,8,7,.07],[x-3.5,0,.07,16],[x+3.5,0,.07,16]].map(([cx,z,w,d]) =>
      <group key={cx+','+z} position={[cx,0,z]}>
        <mesh position={[0,.52,0]}><boxGeometry args={[w,1,d]}/><meshPhysicalMaterial color="#d1e5e2" transparent opacity={.2} roughness={.06} metalness={.12} envMapIntensity={1.2} depthWrite={false}/></mesh>
        <mesh position={[0,1.04,0]}><boxGeometry args={[w,.055,d]}/><meshStandardMaterial color="#a99b80" metalness={.85} roughness={.23}/></mesh>
        <mesh position={[0,.08,0]}><boxGeometry args={[w,.055,d]}/><meshStandardMaterial color="#9b998e" metalness={.7} roughness={.3}/></mesh>
      </group>))}
    {[-12,12].map(x => <group key={x} position={[x,0,-12]}>
      <mesh position={[0,.36,0]}><cylinderGeometry args={[.65,.52,.72,24]}/><meshStandardMaterial color="#b79d7e"/></mesh>
      <mesh position={[0,1.4,0]}><cylinderGeometry args={[.09,.12,1.65,10]}/><meshStandardMaterial color="#65513a"/></mesh>
      <Foliage/>
      <mesh position={[1.7,.46,.25]}><boxGeometry args={[1.9,.22,.76]}/><meshStandardMaterial color="#96714f"/></mesh>
      <mesh position={[1.7,.19,.25]}><boxGeometry args={[1.25,.38,.48]}/><meshStandardMaterial color="#514c44"/></mesh>
    </group>)}
  </>
}
