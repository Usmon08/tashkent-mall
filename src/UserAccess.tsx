import { useState } from 'react'
import { supabase, authRedirectUrl, googleAuthAvailable } from './lib/supabase'

type Mode = 'login' | 'register'
export default function UserAccess({ onClose, required=false }: { onClose: () => void; required?:boolean }) {
  const [mode,setMode]=useState<Mode>('login')
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [message,setMessage]=useState('')
  const [email,setEmail]=useState('')
  const changeMode=(next:Mode)=>{
    setMode(next)
    setError('')
    setMessage('')
  }
  const google=async()=>{
    if(!supabase || busy) return
    setBusy(true)
    setError('')
    try {
      if(!await googleAuthAvailable()) throw new Error('Google orqali kirish hali sozlanmagan. Email orqali kirishingiz mumkin.')
      const result=await supabase.auth.signInWithOAuth({
        provider:'google',
        options:{redirectTo:authRedirectUrl(),skipBrowserRedirect:true,queryParams:{prompt:'select_account'}},
      })
      if(result.error || !result.data.url) throw new Error('Google orqali kirish boshlanmadi. Qayta urining.')
      location.assign(result.data.url)
    } catch(failure) {
      setError(failure instanceof Error ? failure.message : 'Google bilan ulanish amalga oshmadi.')
    } finally {setBusy(false)}
  }
  return <div className="modal-backdrop"><section className="modal-card auth-card" role="dialog" aria-modal="true" aria-label="Foydalanuvchi kirishi">
    {!required&&<button className="modal-close" aria-label="Yopish" onClick={onClose} disabled={busy}>×</button>}
    <h2>{mode==='login'?'Mallga kirish':'Ro‘yxatdan o‘tish'}</h2>
    {required&&<p className="auth-required-note">Mallga kirish uchun hisobingizga kiring yoki ro‘yxatdan o‘ting.</p>}
    <div className="auth-tabs" role="tablist" aria-label="Kirish usuli">
      <button type="button" role="tab" aria-selected={mode==='register'} disabled={busy} onClick={()=>changeMode('register')}>Ro‘yxatdan o‘tish</button>
      <button type="button" role="tab" aria-selected={mode==='login'} disabled={busy} onClick={()=>changeMode('login')}>Kirish</button>
    </div>
    <button type="button" className="google-signin" disabled={!supabase || busy} onClick={()=>void google()}>Google orqali ro‘yxatdan o‘tish</button>
    <p className="auth-required-note">Google hisobingiz bilan avval kirgan bo‘lsangiz, shu tugma orqali yana kirasiz.</p>
    <div className="auth-divider">yoki email bilan</div>
    <form key={mode} className="product-form" onSubmit={async event=>{
      event.preventDefault()
      if(!supabase || busy) return
      const form=event.currentTarget
      const fields=new FormData(form)
      const password=String(fields.get('password'))
      setError('')
      setMessage('')
      if(mode==='register' && password!==String(fields.get('confirm'))) {
        setError('Parollar bir xil bo‘lishi kerak.')
        return
      }
      setBusy(true)
      try {
        if(mode==='register') {
          const result=await supabase.auth.signUp({
            email:email.trim(),password,
            options:{emailRedirectTo:authRedirectUrl(),data:{display_name:String(fields.get('name')).trim().slice(0,32)}},
          })
          if(result.error) throw result.error
          form.reset()
          if(result.data.session) onClose()
          else setMessage('Emailingizni tekshiring. Tasdiqlash xati kelgan bo‘lsa, undagi havola orqali davom eting.')
        } else {
          const result=await supabase.auth.signInWithPassword({email:email.trim(),password})
          if(result.error) throw result.error
          form.reset()
          onClose()
        }
      } catch(failure) {
        const code=(failure as {code?:string})?.code
        setError(code==='over_email_send_rate_limit'||code==='over_request_rate_limit'
          ? 'Juda ko‘p urinish. Birozdan keyin qayta urining.'
          : mode==='register'?'Ro‘yxatdan o‘tish amalga oshmadi. Email, parol va ulanishni tekshiring.'
          :'Kirish amalga oshmadi. Email, parol va internet aloqasini tekshiring.')
      } finally {setBusy(false)}
    }}>
      {mode==='register'&&<label>Ismingiz<input name="name" autoComplete="name" minLength={2} maxLength={32} required disabled={busy}/></label>}
      <label>Email<input name="email" type="email" autoComplete="username" value={email} onChange={event=>setEmail(event.target.value)} required disabled={busy}/></label>
      <label>Parol<input name="password" type="password" autoComplete={mode==='register'?'new-password':'current-password'} minLength={mode==='register'?8:undefined} required disabled={busy}/></label>
      {mode==='register'&&<><small>Kamida 8 ta belgidan iborat parol tanlang.</small><label>Parolni takrorlang<input name="confirm" type="password" autoComplete="new-password" minLength={8} required disabled={busy}/></label></>}
      {!supabase&&<p role="status">Kirish xizmati bu muhitda sozlanmagan. Administrator sozlamalarni tekshirishi kerak.</p>}
      {error&&<p role="alert">{error}</p>}
      {message&&<p role="status">{message}</p>}
      <button className="primary-button" disabled={!supabase||busy}>{busy?'Kutilmoqda…':mode==='register'?'Ro‘yxatdan o‘tish':'Kirish'}</button>
    </form>
  </section></div>
}
