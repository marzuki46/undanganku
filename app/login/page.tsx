'use client'

import { FormEvent, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '../../lib/supabase'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    const { error: signInError } = await createClient().auth.signInWithPassword({ email, password })
    if (signInError) {
      setError('Email atau password salah.')
      setBusy(false)
      return
    }
    router.replace('/dashboard')
    router.refresh()
  }

  return (
    <main className="center-page">
      <form className="card auth-card" onSubmit={submit}>
        <p className="eyebrow">UNDANGAN ONLINE</p>
        <h1>Masuk ke dashboard</h1>
        <p className="muted">Kelola file undangan dan URL klien Anda.</p>
        <label>Email<input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
        <label>Password<input type="password" required minLength={6} value={password} onChange={(event) => setPassword(event.target.value)} /></label>
        {error && <p className="error">{error}</p>}
        <button className="button" disabled={busy}>{busy ? 'Memeriksa...' : 'Masuk'}</button>
      </form>
    </main>
  )
}
