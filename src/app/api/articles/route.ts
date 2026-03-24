import { supabaseServer } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const gameId = searchParams.get('game_id')
    const contentType = searchParams.get('content_type')
    const limit = searchParams.get('limit')

    let query = supabaseServer
      .from('articles')
      .select('*, games(id, slug, title)')
      .order('created_at', { ascending: false })

    if (gameId) query = query.eq('game_id', gameId)
    if (contentType) query = query.eq('content_type', contentType)
    if (limit) query = query.limit(parseInt(limit))

    const { data, error } = await query

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json(data)
  } catch {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    )
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()

    const { data, error } = await supabaseServer
      .from('articles')
      .insert({
        game_id: body.game_id,
        slug: body.slug,
        title: body.title,
        description: body.description,
        content: body.content,
        category: body.category,
        content_type: body.content_type || 'article',
        priority: body.priority || 5,
        keywords: body.keywords || [],
      })
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json(data, { status: 201 })
  } catch {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    )
  }
}
