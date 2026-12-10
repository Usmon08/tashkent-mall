import { useMemo } from 'react'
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


  // shoes and legs
  for (const x of [-0.11, 0.11]) {
    add(new THREE.BoxGeometry(0.2, 0.1, 0.32), shoe, x, 0.05, 0.03);
    add(new THREE.CylinderGeometry(0.075, 0.07, 0.8, 16), d.dress ? skin : bot, x, 0.5, 0);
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

  // arms, sleeves, hands
  const ax = d.dress ? 0.26 : 0.3;
  for (const x of [-ax, ax]) {
    add(new THREE.CylinderGeometry(0.06, 0.055, 0.55, 16), skin, x, 1.19, 0);
    add(new THREE.CylinderGeometry(0.072, 0.072, d.sleeve, 16), top, x, 1.47 - d.sleeve/2, 0);
    add(new THREE.SphereGeometry(0.07, 16, 12), skin, x, 0.88, 0);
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

export function CharacterModel({ name }: { name?: string | null }) {
  const model = useMemo(() => {
    const character = characterByName(name) ?? characters[0]
    let template = templates.get(character.name)
    if (!template) {
      template = build(character)
      templates.set(character.name, template)
    }
    return template.clone()
  }, [name])
  return <primitive object={model} dispose={null}/>
}
