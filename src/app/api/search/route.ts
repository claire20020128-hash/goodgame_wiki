import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

import { searchAll } from '@/lib/data/search'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const query = searchParams.get('q') || ''

  if (!query.trim()) {
    return NextResponse.json({ games: [], articles: [] })
  }

  const results = await searchAll(query)
  return NextResponse.json(results)
}
