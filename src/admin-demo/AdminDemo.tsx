import { useReducer, useState } from 'react'
import { allowed, endDate, execute, initialState, leaseWarning, roles, type Area, type Role, type Slot } from './model'
import './style.css'

const sections:Record<Area,string>={slots:'Do‘konlar',sellers:'Sotuvchilar / KYC',catalog:'Katalog moderatsiyasi',orders:'Buyurtma va hisob',campaigns:'Analitika / reklama',system:'Tizim'}
export default function AdminDemo() {
 const [state,dispatch]=useReducer(execute,undefined,initialState)
 const [role,setRole]=useState<Role>('Super-Admin')
 const [area,setArea]=useState<Area>('slots')
 const [slotId,setSlotId]=useState('store-1')
 const [floor,setFloor]=useState('all')
 const [status,setStatus]=useState<Slot['status']>('ijarada')
 const [months,setMonths]=useState(1)
 const [start,setStart]=useState('2026-12-11')
 const [target,setTarget]=useState('')
 const [confirmed,setConfirmed]=useState(false)
 const [note,setNote]=useState('')
 const slot=state.slots.find(item=>item.id===slotId)!
 const send=(id:string,action:string,patch?:Partial<Slot>,detail?:string)=>dispatch({role,area,id,action,patch,detail,at:new Date().toISOString()})
 const permitted=allowed(role,area)
 const today='2026-12-11'
 return <main className="mebella-demo">
 <header><div><b>Mebella</b><span>DEMO · Sintetik ma’lumot · Faqat localhost</span></div><a href="/">Mallga qaytish</a></header>
 <div className="demo-toolbar"><label>Sinov roli<select value={role} onChange={e=>setRole(e.target.value as Role)}>{roles.map(r=><option key={r}>{r}</option>)}</select></label><p>Hisob sanasi 11.12.2026 · Rol tanlovi faqat simulyatsiya. Haqiqiy integratsiyalar hali ulanmagan.</p></div>
 <nav aria-label="Demo bo‘limlar">{(Object.keys(sections) as Area[]).map(key=><button key={key} aria-current={area===key?'page':undefined} onClick={()=>setArea(key)}>{sections[key]}</button>)}</nav>
 <h1>{sections[area]}</h1>
 {!permitted && <p role="status">Bu rol uchun tahrirlash ruxsati yo‘q.</p>}
 {area==='slots'?<>
 <label>Qavat<select value={floor} onChange={e=>setFloor(e.target.value)}><option value="all">Barcha 60 slot</option>{[1,2,3,4,5].map(n=><option key={n}>{n}</option>)}</select></label>
 <div className="demo-slots">{state.slots.filter(s=>floor==='all'||s.floor===Number(floor)).map(s=><button key={s.id} aria-pressed={slotId===s.id} onClick={()=>{setSlotId(s.id);setConfirmed(false);setTarget('')}}><b>{s.name} · {s.id}</b><span>{s.floor}-qavat · {s.vip?'VIP':'Standart'} · {s.status}</span><small>{s.monthly.toLocaleString()} so‘m / oy</small>{s.end&&<small>{leaseWarning(s.end,today)} · {s.end}</small>}</button>)}</div>
 <section><h2>{slot.name} · {slot.id}</h2><p>Egasi {slot.owner||'—'} · Vitrina {slot.hidden?'yopiq':'ochiq'} · Imtiyoz {slot.privilege?'yoqilgan':'o‘chiq'}</p>
 <p>Oylik {slot.monthly.toLocaleString()} so‘m · Yillik {(slot.monthly*12).toLocaleString()} so‘m · Hisob {(slot.monthly*months).toLocaleString()} so‘m</p>
 <form onSubmit={e=>{e.preventDefault();try{send(slot.id,'Ijara/status', {status,end:status==='ijarada'?endDate(start,months):'',owner:status==='bo‘sh'?'':slot.owner||'DEMO yangi sotuvchi'});setNote('DEMO holati saqlandi')}catch{setNote('Sanani tekshiring')}}}>
 <label>Status<select value={status} onChange={e=>setStatus(e.target.value as Slot['status'])}>{['bo‘sh','ijarada','sotilgan','muzlatilgan'].map(s=><option key={s}>{s}</option>)}</select></label>
 <label>Boshlanish<input required type="date" value={start} onChange={e=>setStart(e.target.value)}/></label>
 <label>Muddat<select value={months} onChange={e=>setMonths(Number(e.target.value))}><option value="1">1 oy</option><option value="12">12 oy</option></select></label>
 <button disabled={!permitted}>Saqlash</button></form>
 <form onSubmit={e=>{e.preventDefault();const fields=new FormData(e.currentTarget);send(slot.id,'Zona va tarif',{monthly:Number(fields.get('monthly')),vip:fields.get('vip')==='on'})}}>
 <label>Oylik tarif<input key={slot.id+'-price'} name="monthly" type="number" min="1" max="1000000000" required defaultValue={slot.monthly}/></label>
 <label><input key={slot.id+'-vip'} type="checkbox" name="vip" defaultChecked={slot.vip}/> VIP zona</label>
 <button disabled={!permitted}>Tarifni saqlash</button></form>
 <button disabled={!permitted} onClick={()=>send(slot.id,'Vitrina ko‘rinishi',{hidden:!slot.hidden})}>Vitrinani {slot.hidden?'ochish':'yopish'}</button>
 <button disabled={!permitted} onClick={()=>send(slot.id,'Mulk imtiyozi',{privilege:!slot.privilege})}>Imtiyozni almashtirish</button>
 <form onSubmit={e=>{e.preventDefault();if(confirmed&&target.trim()){send(slot.id,'Transfer tasdiqlandi',{owner:target.trim(),transfer:target.trim()});setConfirmed(false);setTarget('')}}}>
 <label>Yangi demo egasi<input required value={target} onChange={e=>setTarget(e.target.value)} maxLength={50}/></label>
 <label><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> Transferni tasdiqlayman</label>
 <button disabled={!permitted||!confirmed||!target.trim()}>Transfer</button></form><p role="status">{note}</p>
 </section></>:<>
 <div className="demo-records">{state[area].map(item=><section key={item.id}><h2>{item.label}</h2><p>{item.detail}</p><b>{item.status}</b>{item.amount&&<p>{item.amount.toLocaleString()} so‘m · DEMO</p>}
 <div>{(area==='sellers'?['KYC tasdiqlandi','KYC rad etildi','Bloklangan']:area==='catalog'?['Tasdiqlangan','Yashirilgan','Rad etilgan']:area==='orders'?['Ko‘rib chiqildi','Tasdiqlangan DEMO','Rad etilgan']:area==='campaigns'?['Faol DEMO','To‘xtatilgan']:['yoqilgan','o‘chiq']).map(action=><button key={action} disabled={!permitted} onClick={()=>send(item.id,action)}>{action}</button>)}</div>
 {area==='sellers'&&<form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);send(item.id,'Komissiya yangilandi',undefined,'DEMO komissiya '+f.get('rate')+'% · KYC sintetik · reyting 4.0')}}><label>Komissiya %<input name="rate" type="number" min="0" max="100" step=".1" required defaultValue="8"/></label><button disabled={!permitted}>Komissiyani saqlash</button></form>}
 </section>)}</div>
 {area==='system'&&<p>Supabase, to‘lov, KYC, payout va refund integratsiyalari hali ulanmagan. API kalitlari mavjud emas.</p>}
 </>}
 <section><h2>DEMO audit</h2><p>Amallar faqat sahifa xotirasida saqlanadi. Yangilashda sintetik holat tiklanadi.</p><button onClick={()=>dispatch({role,area,id:'permission-probe',action:'Ruxsat sinovi',at:new Date().toISOString()})}>Ruxsatni sinash</button>
 <ol className="demo-audit">{state.audit.map((item,index)=><li key={index}><time>{item.at}</time> · Mebella / {item.role} · {item.target} · {item.action} · <b>{item.result}</b></li>)}</ol></section>
 </main>
}
