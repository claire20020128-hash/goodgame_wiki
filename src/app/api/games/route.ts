import { supabaseServer } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const { data, error } = await supabaseServer
      .from('games')
      .select('*')
      .order('title', { ascending: true })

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
      .from('games')
      .insert({
        slug: body.slug,
        title: body.title,
        description: body.description,
        image_url: body.image_url,
        website_url: body.website_url,
        discord_url: body.discord_url,
        category: body.category,
        rating: body.rating || 5,
        is_verified: body.is_verified || false,
        is_featured: body.is_featured || false,
        roblox_game_url: body.roblox_game_url,
        active_codes: body.active_codes || 0,
        tags: body.tags || [],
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
