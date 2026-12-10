export type Character = {
  name: string; g: string; age: number; role: string; tag: string; desc: string
  skin: number; hair: number; hairType: string; top: number; bottom: number; shoe: number
  dress: boolean; sleeve: number; earrings?: boolean; scarf?: number; hat?: number; beard?: number
}

export const characters: Character[] = [
  {name:'Malika',g:'Ayol',age:27,role:'Shifokor',tag:'#c2185b',desc:"Uzun qora soch, qizil-pushti uzun ko'ylak va sirg'a.",
   skin:0xf2c7a5,hair:0x1a1a1a,hairType:'long',top:0xc2185b,bottom:0xc2185b,shoe:0x333333,dress:true,sleeve:0.35,earrings:true},
  {name:'Dilnoza',g:'Ayol',age:23,role:'Dizayner',tag:'#2e7d9a',desc:"Jigarrang tugun (bun), krem bluza va ko'k ko'ylak.",
   skin:0xe8b48f,hair:0x6b3e1e,hairType:'bun',top:0xfff3e0,bottom:0x2e7d9a,shoe:0x8d6e63,dress:true,sleeve:0.3,earrings:true},
  {name:'Nigora',g:'Ayol',age:45,role:"O'qituvchi",tag:'#6d4c41',desc:"Kulrang soch, oltin rang ro'mol va jigarrang uzun ko'ylak.",
   skin:0xd9a077,hair:0x9e9e9e,hairType:'scarf',scarf:0xe0b040,top:0x6d4c41,bottom:0x6d4c41,shoe:0x3e2723,dress:true,sleeve:0.4,earrings:false},
  {name:'Shahnoza',g:'Ayol',age:31,role:'Muhandis',tag:'#37474f',desc:"Sariq bob soch, to'q kulrang bluza va shim.",
   skin:0xf5d0b0,hair:0xd4a017,hairType:'bob',top:0x37474f,bottom:0x263238,shoe:0x212121,dress:false,sleeve:0.25,earrings:true},
  {name:'Jamshid',g:'Erkak',age:34,role:'Muhandis',tag:'#1e88e5',desc:"Qisqa qora soch, ko'k ko'ylak va to'q kulrang shim.",
   skin:0xe0a878,hair:0x222222,hairType:'short',top:0x1e88e5,bottom:0x37474f,shoe:0x3e2723,dress:false,sleeve:0.5},
  {name:'Bekzod',g:'Erkak',age:25,role:'Sportchi',tag:'#e53935',desc:"Qisqa qora soch, qizil futbolka va qora shim.",
   skin:0xc68642,hair:0x111111,hairType:'short',top:0xe53935,bottom:0x212121,shoe:0xffffff,dress:false,sleeve:0.18},
  {name:'Otabek',g:'Erkak',age:52,role:'Usta (duradgor)',tag:'#8d6e63',desc:"Kulrang soch va soqol, qo'ng'ir ko'ylak va yashil doppa.",
   skin:0xb5835a,hair:0xbbbbbb,hairType:'short',beard:0xbbbbbb,hat:0x1b5e20,top:0x8d6e63,bottom:0x3e3e3e,shoe:0x3e2723,dress:false,sleeve:0.5},
  {name:'Sardor',g:'Erkak',age:29,role:'Dizayner',tag:'#212121',desc:"Jigarrang soch va soqol, qora ko'ylak va kulrang shim.",
   skin:0xf0c8a0,hair:0x4e342e,hairType:'short',beard:0x4e342e,top:0x212121,bottom:0x90a4ae,shoe:0x000000,dress:false,sleeve:0.5}
]

export function characterByName(name: unknown) {
  return characters.find(character => character.name === name)
}
