import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { MutableRefObject } from 'react'
import * as THREE from 'three'
import { characterByName, characters, type Character } from './characters'

// The eight templates share geometry and materials across local and remote players.
const templates = new Map<string, THREE.Group>()
function build(d: Character) {
  const g = new THREE.Group();
  const std = (c: number, side?: THREE.Side) => new THREE.MeshStandardMaterial({color:c, roughness:0.65, metalness:0.05, side: side || THREE.FrontSide});
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    g.add(m);
    return m;
  };

  const skin = std(d.skin), hair = std(d.hair), top = std(d.top), bot = std(d.bottom);
  const shoe = std(d.shoe), dark = std(0x1b1b1b);


  // Hip and knee pivots keep each foot attached to its leg.
  for (const side of [-1,1]) {
    const hip = new THREE.Group()
    hip.name = side < 0 ? 'leftHip' : 'rightHip'
    hip.position.set(side*.11,.94,0)
    g.add(hip)
    const thigh=add(new THREE.CylinderGeometry(.075,.07,.4,12),d.dress?skin:bot,0,-.2,0)
    hip.add(thigh)
    const knee=new THREE.Group()
    knee.name=side<0?'leftKnee':'rightKnee'
    knee.position.y=-.4
    hip.add(knee)
    const shin=add(new THREE.CylinderGeometry(.07,.065,.4,12),d.dress?skin:bot,0,-.2,0)
    knee.add(shin)
    const foot=add(new THREE.BoxGeometry(.18,.1,.3),shoe,0,-.45,.055)
    knee.add(foot)
  }

  // hips or dress
  if (d.dress) {
    add(new THREE.CylinderGeometry(0.2, 0.4, 0.6, 32, 1, true), std(d.bottom, THREE.DoubleSide), 0, 0.92, 0);
  } else {
    add(new THREE.BoxGeometry(0.42, 0.3, 0.25), bot, 0, 1.0, 0);
  }

  // torso, neck, head
  add(new THREE.BoxGeometry(d.dress ? 0.34 : 0.46, 0.5, 0.25), top, 0, 1.38, 0);
  add(new THREE.CylinderGeometry(0.05, 0.055, 0.1, 16), skin, 0, 1.66, 0);
  add(new THREE.SphereGeometry(0.13, 32, 24), skin, 0, 1.78, 0);

  // face
  add(new THREE.SphereGeometry(0.017, 8, 8), dark, -0.05, 1.8, 0.115);
  add(new THREE.SphereGeometry(0.017, 8, 8), dark, 0.05, 1.8, 0.115);
  add(new THREE.BoxGeometry(0.06, 0.012, 0.01), dark, 0, 1.745, 0.125);

  for(const side of [-1,1]) {
    const shoulder=new THREE.Group()
    shoulder.name=side<0?'leftShoulder':'rightShoulder'
    shoulder.position.set(side*(d.dress ? .25 : .29),1.57,0)
    g.add(shoulder)
    const upper=add(new THREE.CylinderGeometry(.065,.06,.3,12),top,0,-.15,0)
    shoulder.add(upper)
    const elbow=new THREE.Group()
    elbow.position.y=-.3
    elbow.rotation.x=-.12
    shoulder.add(elbow)
    const lower=add(new THREE.CylinderGeometry(.055,.045,.26,12),d.sleeve>.35?top:skin,0,-.13,0)
    elbow.add(lower)
    const hand=add(new THREE.SphereGeometry(.055,12,10),skin,0,-.28,0)
    elbow.add(hand)
  }

  // hair
  const cap = (mat: THREE.Material) => add(new THREE.SphereGeometry(0.146, 32, 24, 0, Math.PI*2, 0, 1.15), mat, 0, 1.79, 0);
  switch (d.hairType) {
    case 'short':
      cap(hair);
      break;
    case 'bun':
      cap(hair);
      add(new THREE.SphereGeometry(0.07, 16, 12), hair, 0, 1.95, -0.03);
      break;
    case 'long':
      cap(hair);
      add(new THREE.CylinderGeometry(0.15, 0.13, 0.62, 24), hair, 0, 1.5, -0.07);
      break;
    case 'bob':
      cap(hair);
      add(new THREE.CylinderGeometry(0.15, 0.14, 0.26, 24), hair, 0, 1.7, -0.05);
      break;
    case 'scarf': {
      const sc = std(d.scarf ?? d.hair);
      cap(sc);
      add(new THREE.CylinderGeometry(0.155, 0.15, 0.42, 24), sc, 0, 1.56, -0.04);
      break;
    }
  }

  if (d.beard) add(new THREE.BoxGeometry(0.17, 0.08, 0.07), std(d.beard), 0, 1.69, 0.09);
  if (d.hat) {
    add(new THREE.CylinderGeometry(0.13, 0.14, 0.05, 24), std(d.hat), 0, 1.95, 0);
    add(new THREE.CylinderGeometry(0.137, 0.137, 0.015, 24), std(0xffffff), 0, 1.93, 0);
  }
  if (d.earrings) {
    const gold = std(0xffd54f);
    add(new THREE.SphereGeometry(0.016, 10, 8), gold, -0.13, 1.74, 0);
    add(new THREE.SphereGeometry(0.016, 10, 8), gold, 0.13, 1.74, 0);
  }

  return g
}

export type WalkMotion = { speed:number; distance:number }
export function CharacterModel({ name, motion }: { name?: string | null; motion?: MutableRefObject<WalkMotion> }) {
  const model = useMemo(() => {
    const character = characterByName(name) ?? characters[0]
    let template = templates.get(character.name)
    if (!template) {
      template = build(character)
      templates.set(character.name, template)
    }
    return template.clone()
  }, [name])
  const joints=useMemo(()=>({
    leftHip:model.getObjectByName('leftHip')!,rightHip:model.getObjectByName('rightHip')!,
    leftKnee:model.getObjectByName('leftKnee')!,rightKnee:model.getObjectByName('rightKnee')!,
    leftShoulder:model.getObjectByName('leftShoulder')!,rightShoulder:model.getObjectByName('rightShoulder')!,
  }),[model])
  const blend=useRef(0)
  useFrame((_,dt)=>{
    const speed=motion?.current.speed ?? 0
    blend.current=THREE.MathUtils.damp(blend.current,Math.min(1,speed/2.7),12,dt)
    const phase=(motion?.current.distance ?? 0)*Math.PI*2/1.5
    const stride=Math.sin(phase)*.38*blend.current
    joints.leftHip.rotation.x=stride
    joints.rightHip.rotation.x=-stride
    joints.leftKnee.rotation.x=Math.max(0,-Math.sin(phase))*.48*blend.current
    joints.rightKnee.rotation.x=Math.max(0,Math.sin(phase))*.48*blend.current
    joints.leftShoulder.rotation.x=-stride*.65
    joints.rightShoulder.rotation.x=stride*.65
    model.position.y=Math.sin(phase*2)*.014*blend.current
  })
  return <primitive object={model} dispose={null}/>
}
