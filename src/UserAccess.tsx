import { useState } from 'react'
import { supabase } from './lib/supabase'

export default function UserAccess({ onClose }: { onClose: () => void }) {
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  return <div className="modal-backdrop"><section className="modal-card" role="dialog" aria-modal="true" aria-label="Foydalanuvchi kirishi">
    <button className="modal-close" aria-label="Yopish" onClick={onClose}>×</button>
    <h2>Email orqali kirish</h2>
    <form className="product-form" onSubmit={async event=>{
      event.preventDefault()
      if(!supabase || busy) return
      const fields=new FormData(event.currentTarget)
      setBusy(true)
      setError('')
      try {
        const result=await supabase.auth.signInWithPassword({email:String(fields.get('email')).trim(),password:String(fields.get('password'))})
        if(result.error) throw result.error
        onClose()
      } catch {
        setError('Kirish amalga oshmadi. Email, parol va internet aloqasini tekshiring.')
      } finally {setBusy(false)}
    }}>
      <label>Email<input name="email" type="email" autoComplete="username" required disabled={busy}/></label>
      <label>Parol<input name="password" type="password" autoComplete="current-password" required disabled={busy}/></label>
      {!supabase && <p role="status">Bu mahalliy relizda email kirishi sozlanmagan. Mehmon sifatida mallni sinashingiz mumkin.</p>}
      {error && <p role="alert">{error}</p>}
      <button className="primary-button" disabled={!supabase || busy}>{busy?'Kirilmoqda…':'Kirish'}</button>
    </form>
  </section></div>
}
