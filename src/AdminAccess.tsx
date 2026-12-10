import { useEffect, useState } from 'react'
import { createClient } from '@supabase/supabase-js'
import { SuperAdmin } from './Billing'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY
const client = url && key ? createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'orbit-admin' },
}) : null

export default function AdminAccess({ onClose }: { onClose: () => void }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [authorized, setAuthorized] = useState(false)
  useEffect(() => () => { void client?.auth.signOut({ scope: 'local' }) }, [])
  if (authorized && client) return <SuperAdmin client={client} onClose={onClose}/>
  return <div className="modal-backdrop"><section className="modal-card" role="dialog" aria-label="Super-Admin kirishi">
    <button className="modal-close" aria-label="Yopish" onClick={onClose}>×</button>
    <h2>Super-Admin</h2>
    <form className="product-form" onSubmit={async event => {
      event.preventDefault()
      if (!client || busy) return
      const fields = new FormData(event.currentTarget)
      setBusy(true)
      setError('')
      try {
        const { data, error: loginError } = await client.auth.signInWithPassword({
          email: String(fields.get('email')), password: String(fields.get('password')),
        })
        if (loginError) throw new Error('Email yoki parolni tekshiring.')
        if (data.user?.is_anonymous !== false || data.user.app_metadata.mall_admin !== true) {
          throw new Error('Bu akkauntga Super-Admin huquqi berilmagan.')
        }
        const access = await client.rpc('is_mall_admin')
        if (access.error || access.data !== true) throw new Error('Admin bazasi yoki ruxsati hali sozlanmagan.')
        setAuthorized(true)
      } catch (failure) {
        await client.auth.signOut({ scope: 'local' })
        setError(failure instanceof Error ? failure.message : 'Kirish amalga oshmadi.')
      } finally { setBusy(false) }
    }}>
      <label>Email<input name="email" type="email" autoComplete="username" required/></label>
      <label>Parol<input name="password" type="password" autoComplete="current-password" required/></label>
      <button className="primary-button" disabled={busy || !client}>{busy ? 'Tekshirilmoqda…' : 'Kirish'}</button>
      {(error || !client) && <p role="alert">{error || 'Supabase ulanishi sozlanmagan.'}</p>}
    </form>
  </section></div>
}
