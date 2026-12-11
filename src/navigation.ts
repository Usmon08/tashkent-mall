import { stores, type Store } from './types'
import { escalator } from './escalators'

export function rotationFor(store: Store) {
  const [x,,z] = store.position
  return Math.abs(z)>Math.abs(x) ? (z>0 ? Math.PI : 0) : (x>0 ? -Math.PI/2 : Math.PI/2)
}

export function localPoint(store: Store, x: number, z: number) {
  const angle=rotationFor(store), dx=x-store.position[0], dz=z-store.position[2]
  return { x: Math.cos(angle)*dx-Math.sin(angle)*dz, z: Math.sin(angle)*dx+Math.cos(angle)*dz }
}

export const furniture = [
  { x:-2.65,z:-.4,w:.7,d:2.7,h:1.65 },
  { x:2.65,z:-.4,w:.7,d:2.7,h:1.65 },
  { x:0,z:-1.6,w:2.4,d:.6,h:1.1 },
]

export function canWalk(x: number,z: number,floor: number) {
  const radius=.27
  if(Math.abs(x)>23.4 || Math.abs(z)>23.4) return false
  for(const store of stores) {
    if(store.floor!==floor+1) continue
    const p=localPoint(store,x,z)
    if(Math.abs(p.x)>4.2 || Math.abs(p.z)>3) continue
    // Side and back walls, with two glass windows around the central entrance.
    if(Math.abs(p.x)>3.55 && Math.abs(p.z)<2.95) return false
    if(p.z < -2.18) return false
    if(p.z>2.25 && p.z<2.98 && Math.abs(p.x)>.77) return false
    // Solid display plinths sit behind the two glass panes; the doorway stays open.
    if ([-2.4,2.4].some(center => Math.hypot(p.x-center,p.z-2.02)<.9)) return false
    if(furniture.some(item=>Math.abs(p.x-item.x)<item.w/2+radius && Math.abs(p.z-item.z)<item.d/2+radius)) return false
    return true
  }
  if(floor>0 && Math.abs(z)<8.4 && Math.abs(x)>4.6 && Math.abs(x)<12.4) return false
  // The escalator shaft is an actual opening; only a boarded passenger crosses it.
  if(x>escalator.openingLeft-.27 && x<escalator.openingRight+.27 && z>escalator.slopeStart-.27 && z<escalator.openingEnd+.27) return false
  // Planters, benches, columns, promotion boards, lift and escalator handrails.
  for(const a of [-12,12]) {
    if(Math.hypot(x-a,z+12)<.95) return false
    if(Math.abs(x-a-1.7)<1.25 && Math.abs(z+11.75)<.7) return false
  }
  for(const a of [-22,-11,11,22]) for(const b of [-22,-11,11,22]) {
    if(Math.abs(a)===11 && Math.abs(b)===11) continue
    if(Math.abs(x-a)<.5 && Math.abs(z-b)<.5) return false
  }
  if(floor===0 && Math.abs(x)<2.2 && Math.abs(z+8)<.5) return false
  if(floor===1 && Math.abs(x-13)<2.2 && Math.abs(z-7)<.5) return false
  if(floor<4 && Math.abs(x+14)<1.6 && Math.abs(z+4)<1.6) return false
  // Keep both ramp lanes open and stop the player crossing their rails.
  for(const center of [-2,1]) for(const edge of [-1.05,1.05]) {
    if(Math.abs(x-center-edge)<.31 && z>4.8 && z<13.2 && floor<4) return false
  }
  return true
}

export function movePosition(x:number,z:number,dx:number,dz:number,floor:number) {
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.1))
  for(let step=0;step<steps;step++) {
    if(canWalk(x+dx/steps,z,floor)) x+=dx/steps
    if(canWalk(x,z+dz/steps,floor)) z+=dz/steps
  }
  return {x,z}
}

export function interiorStore(x:number,z:number,floor:number) {
  return stores.find(store=>{
    if(store.floor!==floor+1) return false
    const point=localPoint(store,x,z)
    return Math.abs(point.x)<3.55 && point.z>-2.2 && point.z<2.25
  }) ?? null
}

export function cameraClear(x:number,z:number,floor:number) {
  for(const store of stores) {
    if(store.floor!==floor+1) continue
    const p=localPoint(store,x,z)
    if(Math.abs(p.x)>4 || Math.abs(p.z)>2.9) continue
    if(Math.abs(p.x)>3.5 || p.z< -2.1) return false
    if(p.z>2.2 && Math.abs(p.x)>.75) return false
  }
  return true
}
