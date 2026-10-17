import { notFound } from 'next/navigation'
import { createClient } from '../../../lib/supabase'

export default async function PublicInvitation({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const supabase = createClient()
  const { data } = await supabase.from('invitations').select('public_url,title').eq('slug', slug).eq('is_active', true).maybeSingle()
  if (!data) notFound()
  return <main className="invitation-frame"><iframe title={data.title || 'Undangan'} src={`/u/${encodeURIComponent(slug)}/content`} sandbox="allow-scripts allow-forms allow-modals allow-popups" /></main>
}
