import { useEffect, useSyncExternalStore } from 'react'
import type { Product } from './catalog'
type Snapshot={region:string;fetchedAt:string;sourceUrl:string;categories:{path:string;families:number;total:number}[];products:Product[]}
type State={snapshot:Snapshot|null;loading:boolean;error:string}
let state:State={snapshot:null,loading:false,error:''}
const listeners=new Set<()=>void>()
const emit=(next:State)=>{state=next;listeners.forEach(fn=>fn())}
const subscribe=(fn:()=>void)=>{listeners.add(fn);return()=>{listeners.delete(fn)}}
async function load() {
  if(state.loading||state.snapshot)return
  emit({...state,loading:true,error:''})
  try {
    const response=await fetch('/catalog/samsung-uz.json')
    if(!response.ok)throw new Error('Katalog ochilmadi')
    const snapshot:Snapshot=await response.json()
    if(snapshot.region!=='uz_uz'||!Array.isArray(snapshot.products)||!snapshot.products.length)throw new Error('Katalog formati noto‘g‘ri')
    emit({snapshot,loading:false,error:''})
  }catch {emit({snapshot:null,loading:false,error:'Katalog yuklanmadi. Qayta urinib ko‘ring yoki Samsung saytini oching.'})}
}
export function useSamsungCatalog(enabled=false) {
  const current=useSyncExternalStore(subscribe,()=>state)
  useEffect(()=>{if(enabled)void load()},[enabled])
  return {...current,retry:()=>void load()}
}
