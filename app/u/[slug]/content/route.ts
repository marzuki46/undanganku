import { NextResponse } from 'next/server'
import { createClient } from '../../../../lib/supabase'

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const supabase = createClient()
  const { data } = await supabase.from('invitations').select('public_url').eq('slug', slug).eq('is_active', true).maybeSingle()
  if (!data) return new NextResponse('Not found', { status: 404 })

  const fileResponse = await fetch(data.public_url, { cache: 'no-store' })
  if (!fileResponse.ok) return new NextResponse('Invitation file unavailable', { status: 502 })

  return new NextResponse(await fileResponse.arrayBuffer(), {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Security-Policy': 'sandbox allow-scripts allow-forms allow-modals allow-popups',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'public, max-age=60',
    },
  })
}
