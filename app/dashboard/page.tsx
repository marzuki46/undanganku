'use client'

import { ChangeEvent, FormEvent, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '../../lib/supabase'

type Invitation = { id: string; slug: string; title: string | null; storage_path: string; public_url: string; created_at: string }

function makeSlug(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60)
}

async function getInvitationData(file: File) {
  const html = await file.text()
  const document = new DOMParser().parseFromString(html, 'text/html')
  const nameInput = document.querySelector<HTMLInputElement>('#namaMempelai, [name="namaMempelai"]')
  const urlInput = document.querySelector<HTMLInputElement>('#urlUndangan, [name="urlUndangan"]')
  const nameMatch = html.match(/(?:getElementById|querySelector)\(\s*['"](?:#)?namaMempelai['"]\s*\)\.value\s*=\s*(['"`])([\s\S]*?)\1/)
  const urlMatch = html.match(/(?:getElementById|querySelector)\(\s*['"](?:#)?urlUndangan['"]\s*\)\.value\s*=\s*(['"`])([\s\S]*?)\1/)
  const name = nameInput?.value?.trim() || nameMatch?.[2]?.trim() || file.name.replace(/\.html?$/i, '')
  const invitationUrl = urlInput?.value?.trim() || urlMatch?.[2]?.trim()

  let slug = ''
  if (invitationUrl) {
    try {
      const pathParts = new URL(invitationUrl).pathname.split('/').filter(Boolean)
      slug = pathParts.at(-1) || ''
    } catch {
      slug = invitationUrl.split('/').filter(Boolean).at(-1) || ''
    }
  }

  return { name, slug: makeSlug(slug || name) }
}

export default function DashboardPage() {
  const router = useRouter()
  const [userEmail, setUserEmail] = useState('')
  const [invitations, setInvitations] = useState<Invitation[]>([])
  const [slug, setSlug] = useState('')
  const [title, setTitle] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.replace('/login'); return }
      setUserEmail(user.email ?? '')
      const { data } = await supabase.from('invitations').select('id,slug,title,storage_path,public_url,created_at').order('created_at', { ascending: false })
      setInvitations(data ?? [])
    }
    void load()
  }, [router])

  async function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] ?? null
    setFile(selected)
    if (selected) {
      const { name, slug: invitationSlug } = await getInvitationData(selected)
      setSlug(invitationSlug)
      setTitle(`Undangan ${name}`)
    }
  }

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true); setError(''); setMessage('')
    if (!file || !file.name.toLowerCase().endsWith('.html')) { setError('Pilih file .html.'); setBusy(false); return }
    if (file.size > 5 * 1024 * 1024) { setError('Ukuran file maksimal 5 MB.'); setBusy(false); return }
    const cleanSlug = makeSlug(slug)
    if (!cleanSlug) { setError('Slug wajib diisi.'); setBusy(false); return }

    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.replace('/login'); return }

    const { data: existing } = await supabase
      .from('invitations')
      .select('id,storage_path')
      .eq('slug', cleanSlug)
      .eq('user_id', user.id)
      .maybeSingle()

    const isReplace = Boolean(existing)
    if (isReplace && !window.confirm('Undangan dengan URL ini sudah ada. Timpa file lama?')) {
      setBusy(false)
      return
    }

    const path = `${user.id}/${crypto.randomUUID()}.html`
    const { error: uploadError } = await supabase.storage.from('invitations').upload(path, file, { contentType: 'text/html', upsert: false })
    if (uploadError) { setError(uploadError.message); setBusy(false); return }
    const { data: publicData } = supabase.storage.from('invitations').getPublicUrl(path)
    const fields = { user_id: user.id, slug: cleanSlug, title: title || null, storage_path: path, public_url: publicData.publicUrl }

    if (isReplace) {
      const { data, error: updateError } = await supabase
        .from('invitations')
        .update(fields)
        .eq('id', existing!.id)
        .select('id,slug,title,storage_path,public_url,created_at')
        .single()
      if (updateError) {
        await supabase.storage.from('invitations').remove([path])
        setError(updateError.message)
        setBusy(false); return
      }
      if (existing!.storage_path && existing!.storage_path !== path) {
        await supabase.storage.from('invitations').remove([existing!.storage_path])
      }
      setInvitations((current) => [data, ...current.filter((item) => item.id !== data.id)])
      setSlug(''); setTitle(''); setFile(null)
      setMessage('Undangan ditimpa. URL siap dibagikan.')
      setBusy(false)
      const replacedInput = document.getElementById('html-file') as HTMLInputElement | null
      if (replacedInput) replacedInput.value = ''
      return
    }

    const { data, error: insertError } = await supabase.from('invitations').insert(fields).select('id,slug,title,storage_path,public_url,created_at').single()
    if (insertError) {
      await supabase.storage.from('invitations').remove([path])
      setError(insertError.code === '23505' ? 'Slug tersebut sudah digunakan.' : insertError.message)
      setBusy(false); return
    }
    setInvitations((current) => [data, ...current]); setSlug(''); setTitle(''); setFile(null); setMessage('Upload berhasil. URL siap dibagikan.'); setBusy(false)
    const input = document.getElementById('html-file') as HTMLInputElement | null
    if (input) input.value = ''
  }

  async function deleteItem(item: Invitation) {
    if (!window.confirm(`Hapus undangan "${item.title || item.slug}"? URL akan mati permanen.`)) return
    setBusy(true); setDeletingId(item.id); setError(''); setMessage('')
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.replace('/login'); return }

    await supabase.storage.from('invitations').remove([item.storage_path])
    const { error: deleteError } = await supabase.from('invitations').delete().eq('id', item.id)
    setDeletingId(null)
    if (deleteError) { setError(deleteError.message); setBusy(false); return }
    setInvitations((current) => current.filter((row) => row.id !== item.id))
    setMessage('Undangan dihapus. Anda bisa upload ulang.')
    setBusy(false)
  }

  async function logout() { await createClient().auth.signOut(); router.replace('/login') }

  return (
    <main className="shell">
      <header className="topbar"><div><p className="eyebrow">UNDANGAN ONLINE</p><h1>Dashboard</h1></div><div className="account">{userEmail}<button className="link-button" onClick={logout}>Keluar</button></div></header>
      <section className="grid">
        <form className="card" onSubmit={upload}>
          <h2>Upload undangan</h2><p className="muted">File HTML tunggal, maksimal 5 MB.</p>
          <label>File HTML<input id="html-file" type="file" accept=".html,text/html" required onChange={chooseFile} /></label>
          <label>URL otomatis<input required readOnly value={slug} placeholder="Nama mempelai dari HTML" /></label>
          <label>Judul otomatis<input readOnly value={title} placeholder="Undangan [nama mempelai]" /></label>
          {error && <p className="error">{error}</p>}{message && <p className="success">{message}</p>}
          <button className="button" disabled={busy}>{busy ? 'Memproses...' : 'Upload dan buat URL'}</button>
        </form>
        <section className="card"><h2>Undangan saya</h2><p className="muted">Bagikan URL di bawah kepada klien. Upload ulang URL sama akan menimpa file lama.</p>
          {invitations.length === 0 ? <p className="empty">Belum ada undangan.</p> : <div className="list">{invitations.map((item) => <article className="list-item" key={item.id}><div><strong>{item.title || item.slug}</strong><small>/u/{item.slug} · {new Date(item.created_at).toLocaleDateString('id-ID')}</small></div><div className="row-actions"><a href={`/u/${item.slug}`} target="_blank" rel="noreferrer">Buka URL</a><button className="danger-button" disabled={deletingId === item.id} onClick={() => deleteItem(item)}>{deletingId === item.id ? 'Menghapus...' : 'Hapus'}</button></div></article>)}</div>}
        </section>
      </section>
    </main>
  )
}
