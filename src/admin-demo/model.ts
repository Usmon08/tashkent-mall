import { stores } from '../types'

export const roles = ['Super-Admin','Kontent-menejer','Moderator','Buxgalter','Yordam','Mehmon'] as const
export type Role = typeof roles[number]
export type Area = 'slots' | 'sellers' | 'catalog' | 'orders' | 'campaigns' | 'system'
const permissions: Record<Role, Area[]> = {
  'Super-Admin':['slots','sellers','catalog','orders','campaigns','system'],
  'Kontent-menejer':['catalog','campaigns'], Moderator:['sellers','catalog'],
  Buxgalter:['orders'], Yordam:[], Mehmon:[],
}
export const allowed = (role:Role, area:Area) => permissions[role].includes(area)
export function endDate(start:string, months:number) {
  const date=new Date(start+'T00:00:00Z')
  if(!Number.isFinite(date.getTime()) || !Number.isInteger(months) || months<1 || months>12) throw new Error('Muddat noto‘g‘ri')
  const day=date.getUTCDate()
  date.setUTCDate(1)
  date.setUTCMonth(date.getUTCMonth()+months)
  const last=new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,0)).getUTCDate()
  date.setUTCDate(Math.min(day,last))
  return date.toISOString().slice(0,10)
}
export function leaseWarning(end:string, today:string) {
  if(end<today) return 'Kechikkan'
  if(end===today) return 'Bugun tugaydi'
  return 'Amalda'
}
export type Slot = {
  id:string; name:string; floor:number; category:string; vip:boolean
  status:'bo‘sh'|'ijarada'|'sotilgan'|'muzlatilgan'; monthly:number
  end:string; hidden:boolean; owner:string; transfer:string; privilege:boolean
}
export type RecordItem = {id:string; label:string; status:string; detail:string; amount?:number}
export type Audit = {at:string; role:Role; area:Area; target:string; action:string; result:string}
export type State = {
  slots:Slot[]; sellers:RecordItem[]; catalog:RecordItem[]; orders:RecordItem[]
  campaigns:RecordItem[]; system:RecordItem[]; audit:Audit[]
}
export function initialState():State {
 return {
 slots:stores.map((s,i)=>({...s,vip:i%12<3,status:i%7===0?'ijarada':i%11===0?'sotilgan':'bo‘sh',monthly:(6-s.floor)*100000+(i%12<3?200000:0),end:i%7===0?'2026-12-11':'',hidden:false,owner:i%7===0||i%11===0?'DEMO sotuvchi '+(i+1):'',transfer:'',privilege:false})),
 sellers:Array.from({length:6},(_,i)=>({id:'seller-'+i,label:'DEMO sotuvchi '+(i+1),status:'ko‘rib chiqilmoqda',detail:'KYC: sintetik ariza '+(i+1)+' · hujjat yo‘q · komissiya 8% · reyting '+(4+i%2)+'.0'})),
 catalog:['Mahsulot','Media rasm','3D fayl','Kategoriya / atribut','Taqiqlangan tovar','Banner','Aksiya','Sharh'].map((name,i)=>({id:'content-'+i,label:'DEMO '+name,status:'kutilmoqda',detail:'Sintetik namuna · tekshiruv navbati'})),
 orders:['Savat A / NOVA','Savat A / MINT','Savat B / CASA','Nizo / NOVA','Refund so‘rovi','Payout so‘rovi'].map((name,i)=>({id:'order-'+i,label:'DEMO '+name,status:'kutilmoqda',detail:'Moliyaviy simulyatsiya · operatsiya bajarilmaydi',amount:(i+1)*100000})),
 campaigns:['Atrium reklama','Eskalator boost','ORBIT10 promo-kod','Qishki festival'].map((name,i)=>({id:'promo-'+i,label:'DEMO '+name,status:'to‘xtatilgan',detail:'Sintetik tashrif 120 · bosish 24 · sotuv 3 · davomiylik 4 daqiqa'})),
 system:[{id:'maintenance',label:'DEMO maintenance',status:'o‘chiq',detail:'Faqat ushbu panel holati'}],audit:[],
 }
}
export type Command = {role:Role;area:Area;id:string;action:string;at:string;patch?:Partial<Slot>;detail?:string}
export function execute(state:State,command:Command):State {
 const {role,area,id,action,at}=command
 const permitted=allowed(role,area)
 const audit:Audit={at,role,area,target:id,action,result:permitted?'DEMO bajarildi':'Ruxsat rad etildi'}
 if(!permitted) return {...state,audit:[audit,...state.audit]}
 if(area==='slots') return {...state,slots:state.slots.map(slot=>slot.id===id?{...slot,...command.patch}:slot),audit:[audit,...state.audit]}
 return {...state,[area]:state[area].map(item=>item.id===id?{...item,status:action,detail:command.detail??item.detail}:item),audit:[audit,...state.audit]}
}
