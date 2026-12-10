import { useEffect, useMemo } from 'react'
import * as THREE from 'three'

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

export function GalleryFloor({ upper }: { upper: boolean }) {
  const stone = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 256
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#dacfc0'
    ctx.fillRect(0,0,256,256)
    let seed = 31
    const next = () => ((seed = seed * 16807 % 2147483647) / 2147483647)
    for (let i=0; i<5800; i++) {
      ctx.fillStyle = i % 2 ? '#82726221' : '#fff9eb5e'
      ctx.fillRect(next()*256,next()*256,next()*2+.4,1)
    }
    ctx.strokeStyle = '#ad9e8d'
    ctx.lineWidth = 1
    ctx.strokeRect(0,0,256,256)
    const map = new THREE.CanvasTexture(canvas)
    map.colorSpace = THREE.SRGBColorSpace
    map.wrapS = map.wrapT = THREE.RepeatWrapping
    return map
  }, [])
  useEffect(() => () => stone.dispose(), [stone])
  // A wide central bridge keeps the spawn, coins and promotion stand accessible.
  const spans = upper ? [[0,-16,48,16],[0,16,48,16],[-18,0,12,16],[18,0,12,16],[0,0,8,16]] : [[0,0,48,48]]
  return <>
    {spans.map(([x,z,w,d]) => <mesh key={x+','+z} position={[x,-.18,z]} receiveShadow>
      <boxGeometry args={[w,.36,d]}/><meshStandardMaterial color="#c0ae98" roughness={.46}/>
      <mesh rotation={[-Math.PI/2,0,0]} position={[0,.182,0]} scale={[w,d,1]}>
        <planeGeometry args={[1,1]} onUpdate={geometry => {
          const uv = geometry.attributes.uv
          uv.setXY(0,0,d/2); uv.setXY(1,w/2,d/2); uv.setXY(2,0,0); uv.setXY(3,w/2,0)
          uv.needsUpdate = true
        }}/>
        <meshStandardMaterial map={stone} roughness={.48}/>
      </mesh>
    </mesh>)}
    {upper && [-14,0,14].flatMap(x => [-15,15].map(z =>
      <mesh key={x+','+z} position={[x,-.366,z]} rotation={[Math.PI/2,0,0]}>
        <planeGeometry args={[8,.09]}/><meshBasicMaterial color="#fff3ca"/>
      </mesh>))}
    {upper && [-8,8].flatMap(x => [[x,-8,8,.07],[x,8,8,.07],[x-4,0,.07,16],[x+4,0,.07,16]].map(([cx,z,w,d]) =>
      <group key={cx+','+z} position={[cx,0,z]}>
        <mesh position={[0,.52,0]}><boxGeometry args={[w,1,d]}/><meshStandardMaterial color="#aec3bc" transparent opacity={.23} depthWrite={false}/></mesh>
        <mesh position={[0,1.04,0]}><boxGeometry args={[w,.07,d]}/><meshStandardMaterial color="#856c4b" metalness={.4}/></mesh>
      </group>))}
    {[-12,12].map(x => <group key={x} position={[x,0,-12]}>
      <mesh position={[0,.36,0]}><cylinderGeometry args={[.65,.52,.72,24]}/><meshStandardMaterial color="#b79d7e"/></mesh>
      <mesh position={[0,1.4,0]}><cylinderGeometry args={[.09,.12,1.65,10]}/><meshStandardMaterial color="#65513a"/></mesh>
      {[[0,2.45,0],[-.34,2.12,.12],[.38,2.22,-.16]].map(([a,b,c],i)=><mesh key={i} position={[a,b,c]} scale={[.78,.97,.75]}><icosahedronGeometry args={[.8,1]}/><meshStandardMaterial color={['#63774b','#435c39','#708351'][i]} roughness={1}/></mesh>)}
      <mesh position={[1.7,.46,.25]}><boxGeometry args={[1.9,.22,.76]}/><meshStandardMaterial color="#96714f"/></mesh>
      <mesh position={[1.7,.19,.25]}><boxGeometry args={[1.25,.38,.48]}/><meshStandardMaterial color="#514c44"/></mesh>
    </group>)}
  </>
}
