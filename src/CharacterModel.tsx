import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { MutableRefObject } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { characterByName, characters, type Character } from './characters'

// The eight templates share geometry and materials across local and remote players.
const templates = new Map<string, THREE.Group>()
function build(d: Character) {
  const g = new THREE.Group();
  const std = (c: number, side?: THREE.Side) => new THREE.MeshStandardMaterial({color:c, roughness:0.82, metalness:0, side: side ?? THREE.FrontSide});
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
    const thigh=add(new THREE.CapsuleGeometry(.071,.25,5,12),d.dress?skin:bot,0,-.2,0)
    hip.add(thigh)
    const knee=new THREE.Group()
    knee.name=side<0?'leftKnee':'rightKnee'
    knee.position.y=-.4
    hip.add(knee)
    const kneecap=add(new THREE.SphereGeometry(.065,12,10),d.dress?skin:bot,0,0,0)
    knee.add(kneecap)
    const shin=add(new THREE.CapsuleGeometry(.058,.28,5,12),d.dress?skin:bot,0,-.2,0)
    knee.add(shin)
    const foot=add(new RoundedBoxGeometry(.155,.095,.28,2,.028),shoe,0,-.445,.045)
    knee.add(foot)
    const sole=add(new RoundedBoxGeometry(.16,.022,.285,2,.009),std(0xc7c0b5),0,-.488,.045)
    knee.add(sole)
  }

  // hips or dress
  if (d.dress) {
    add(new THREE.CylinderGeometry(0.17, 0.3, 0.57, 28), std(d.bottom, THREE.DoubleSide), 0, 0.98, 0).scale.z=.8;
  } else {
    add(new RoundedBoxGeometry(.35,.25,.24,3,.07), bot, 0, 1.035, 0);
    add(new RoundedBoxGeometry(.36,.035,.25,2,.012),std(0x493c30),0,1.14,0);
  }

  // torso, neck, head
  const torso = new THREE.LatheGeometry([[.13,0],[.165,.03],[.17,.19],[d.dress ? .18 : .215,.37],[.19,.44],[.095,.5]].map(([x,y])=>new THREE.Vector2(x,y)),24)
  add(torso,top,0,1.14,0).scale.z=.66;
  add(new THREE.CylinderGeometry(0.05, 0.055, 0.1, 16), skin, 0, 1.66, 0);
  add(new THREE.SphereGeometry(.132,24,20),skin,0,1.79,0).scale.set(.88,1.14,.86);

  // face
  for(const side of [-1,1]) {
    add(new THREE.SphereGeometry(.023,12,10),skin,side*.114,1.785,0).scale.set(.85,1.5,.7);
    add(new THREE.SphereGeometry(.013,12,10),std(0xede5da),side*.043,1.815,.103).scale.set(1.5,.65,.7);
    add(new THREE.SphereGeometry(.007,10,8),dark,side*.043,1.814,.113);
    add(new RoundedBoxGeometry(.038,.006,.008,1,.002),hair,side*.043,1.839,.104).rotation.z=-side*.08;
    add(new RoundedBoxGeometry(.065,.08,.012,2,.006),top,side*.045,1.615,.068).rotation.z=side*.4;
  }
  add(new THREE.SphereGeometry(.018,12,10),skin,0,1.782,.119).scale.set(.78,1.45,1);
  add(new THREE.SphereGeometry(.023,12,8),std(new THREE.Color(d.skin).multiplyScalar(.65).getHex()),0,1.745,.106).scale.set(1.15,.16,.2);
  for(let i=0;i<4;i++) add(new THREE.SphereGeometry(.007,8,6),std(0xd9d1c4),0,1.51-i*.075,.137);

  for(const side of [-1,1]) {
    const shoulder=new THREE.Group()
    shoulder.name=side<0?'leftShoulder':'rightShoulder'
    shoulder.position.set(side*(d.dress ? .205 : .245),1.55,0)
    shoulder.rotation.z=side*.055
    g.add(shoulder)
    const upper=add(new THREE.CapsuleGeometry(.061,.19,5,12),top,0,-.145,0)
    shoulder.add(upper)
    const elbow=new THREE.Group()
    elbow.position.y=-.3
    elbow.rotation.x=-.12
    shoulder.add(elbow)
    const joint=add(new THREE.SphereGeometry(.052,12,10),d.sleeve>.35?top:skin,0,0,0)
    elbow.add(joint)
    const lower=add(new THREE.CapsuleGeometry(.047,.17,5,12),d.sleeve>.35?top:skin,0,-.125,0)
    elbow.add(lower)
    const hand=add(new THREE.SphereGeometry(.05,12,10),skin,0,-.285,.006)
    hand.scale.set(.86,1.28,.62)
    elbow.add(hand)
    const thumb=add(new THREE.SphereGeometry(.02,10,8),skin,-side*.033,-.27,.025)
    thumb.scale.y=1.5; elbow.add(thumb)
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
      add(new THREE.SphereGeometry(.15,20,16),hair,0,1.63,-.08).scale.set(.88,1.65,.45);
      break;
    case 'bob':
      cap(hair);
      add(new THREE.SphereGeometry(.15,20,16),hair,0,1.745,-.07).scale.set(.9,1,.5);
      break;
    case 'scarf': {
      const sc = std(d.scarf ?? d.hair);
      cap(sc);
      add(new THREE.SphereGeometry(.16,20,16),sc,0,1.64,-.07).scale.set(.9,1.5,.5);
      break;
    }
  }

  if (d.beard) add(new THREE.SphereGeometry(.09,20,12),std(d.beard),0,1.705,.055).scale.set(1,.6,.7);
  if (d.hat) {
    add(new THREE.CylinderGeometry(0.13, 0.14, 0.05, 24), std(d.hat), 0, 1.95, 0);
    add(new THREE.CylinderGeometry(0.137, 0.137, 0.015, 24), std(0xffffff), 0, 1.93, 0);
  }
  if (d.earrings) {
    const gold = std(0xffd54f);
    add(new THREE.SphereGeometry(0.016, 10, 8), gold, -0.13, 1.74, 0);
    add(new THREE.SphereGeometry(0.016, 10, 8), gold, 0.13, 1.74, 0);
  }

  const canvas=document.createElement('canvas');canvas.width=canvas.height=64
  const ctx=canvas.getContext('2d')!,gradient=ctx.createRadialGradient(32,32,3,32,32,31)
  gradient.addColorStop(0,'rgba(0,0,0,.28)');gradient.addColorStop(.45,'rgba(0,0,0,.13)');gradient.addColorStop(1,'rgba(0,0,0,0)')
  ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64)
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(.75,.65),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(canvas),transparent:true,depthWrite:false,toneMapped:false}))
  shadow.position.y=.028;shadow.rotation.x=-Math.PI/2;g.add(shadow)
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
    const stride=Math.sin(phase)*.34*blend.current
    joints.leftHip.rotation.x=stride
    joints.rightHip.rotation.x=-stride
    joints.leftKnee.rotation.x=Math.max(0,-Math.sin(phase))*.48*blend.current
    joints.rightKnee.rotation.x=Math.max(0,Math.sin(phase))*.48*blend.current
    joints.leftShoulder.rotation.x=-stride*.65
    joints.rightShoulder.rotation.x=stride*.65
    model.rotation.z=Math.sin(phase)*.012*blend.current
    model.position.y=(1-Math.cos(phase*2))*.009*blend.current
  })
  return <primitive object={model} dispose={null}/>
}
