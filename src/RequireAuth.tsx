import { useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'
import UserAccess from './UserAccess'

export default function RequireAuth({children}:{children:(id:string)=>ReactNode}) {
  const [account,setAccount]=useState<{id:string;email:string}|null>(null)
  const [ready,setReady]=useState(!supabase)
  const [error,setError]=useState('')
  const [attempt,setAttempt]=useState(0)
  const [leaving,setLeaving]=useState(false)
  useEffect(()=>{
    const client=supabase
    if(!client)return
    let disposed=false,revision=0,received=false
    let validated:{token:string;id:string}|null=null
    const timers=new Set<ReturnType<typeof setTimeout>>()
    const accept=(session:Session|null)=>{
      const version=++revision
      // SIGNED_IN can repeat on tab focus. Keep an already verified identical session mounted.
      if(session&&!session.user.is_anonymous&&validated?.token===session.access_token&&validated.id===session.user.id)return
      validated=null
      setAccount(null)
      if(!session||session.user.is_anonymous){setReady(true);return}
      setReady(false)
      // Auth callbacks must remain synchronous: verify after the SDK releases its lock.
      const timer=setTimeout(()=>{
        timers.delete(timer)
        void client.auth.getUser(session.access_token).then(({data,error:failure})=>{
          if(disposed||version!==revision)return
          if(failure||!data.user||data.user.is_anonymous||data.user.id!==session.user.id){
            setError('Sessiyani tasdiqlab bo‘lmadi. Hisobingizga qayta kiring yoki qayta tekshiring.')
          }else{
            validated={token:session.access_token,id:data.user.id}
            setAccount({id:data.user.id,email:data.user.email||'Foydalanuvchi'})
            setError('')
          }
          setReady(true)
        }).catch(()=>{
          if(disposed||version!==revision)return
          setError('Internet aloqasini tekshiring. Sessiya tasdiqlanmaguncha mall ochilmaydi.')
          setReady(true)
        })
      },0)
      timers.add(timer)
    }
    const {data}=client.auth.onAuthStateChange((_event,session)=>{
      if(disposed)return
      received=true
      accept(session)
    })
    void client.auth.getSession().then(result=>{
      if(disposed)return
      const url=new URL(location.href),hash=new URLSearchParams(url.hash.slice(1))
      if(result.error||url.searchParams.has('error')||hash.has('error'))setError('Akkauntni tasdiqlash yakunlanmadi. Qayta kiring.')
      if(!received)accept(result.data.session)
      for(const key of ['code','error','error_code','error_description'])url.searchParams.delete(key)
      if(hash.has('error')||hash.has('access_token'))url.hash=''
      history.replaceState(history.state,'',url.pathname+url.search+url.hash)
    }).catch(()=>{
      if(disposed)return
      setError('Sessiya tekshirilmadi. Internet aloqasini tekshirib qayta urining.')
      setReady(true)
    })
    return()=>{disposed=true;revision++;timers.forEach(clearTimeout);data.subscription.unsubscribe()}
  },[attempt])

  if(!ready)return <main className="auth-required" role="status"><b>ORBIT</b><p>Sessiya tekshirilmoqda…</p></main>
  if(!account)return <main className="auth-required">
    <div className="auth-required-brand"><b>ORBIT</b><span>VIRTUAL MALL</span></div>
    <UserAccess required onClose={()=>{}}/>
    {error&&<div className="auth-required-error" role="alert">{error}<button className="soft-button" onClick={()=>{setError('');setReady(false);setAttempt(n=>n+1)}}>Sessiyani qayta tekshirish</button></div>}
  </main>
  return <>
    <div className="user-session-actions"><span>{account.email}</span><button disabled={leaving} onClick={async()=>{
      if(!supabase||leaving)return
      setLeaving(true)
      setError('')
      try {
        const result=await supabase.auth.signOut({scope:'local'})
        if(result.error)throw result.error
        setAccount(null)
      }catch{setError('Chiqish amalga oshmadi. Qayta urining.')}
      finally{setLeaving(false)}
    }}>{leaving?'Chiqilmoqda…':'Chiqish'}</button>{error&&<span role="alert">{error}</span>}</div>
    {children(account.id)}
  </>
}
