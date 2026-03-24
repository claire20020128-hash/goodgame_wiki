import { NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase/server'
import type { Article } from '@/lib/supabase/types'

interface KeywordCheckRequest {
  gameSlug: string
  keyword: string
}

interface KeywordCheckResult {
  gameSlug: string
  keyword: string
  status: 'new' | 'exists' | 'game_not_found'
  existingArticle?: Article
}

export async function POST(request: Request) {
  try {
    const { keywords } = await request.json() as { keywords: KeywordCheckRequest[] }

    if (!keywords || !Array.isArray(keywords)) {
      return NextResponse.json(
        { error: '无效的请求数据' },
        { status: 400 }
      )
    }

    const results: KeywordCheckResult[] = []

    for (const item of keywords) {
      // 1. 查找游戏ID
      const { data: game, error: gameError } = await supabaseServer
        .from('games')
        .select('id')
        .eq('slug', item.gameSlug)
        .single()

      if (gameError || !game) {
        results.push({
          gameSlug: item.gameSlug,
          keyword: item.keyword,
          status: 'game_not_found'
        })
        continue
      }

      // 2. 检查是否已有该关键词的文章
      const { data: articles, error: articleError } = await supabaseServer
        .from('articles')
        .select('*')
        .eq('game_id', game.id)
        .contains('keywords', [item.keyword])
        .limit(1)

      if (articleError) {
        console.error('检查文章失败:', articleError)
        results.push({
          gameSlug: item.gameSlug,
          keyword: item.keyword,
          status: 'new'
        })
        continue
      }

      results.push({
        gameSlug: item.gameSlug,
        keyword: item.keyword,
        status: articles && articles.length > 0 ? 'exists' : 'new',
        existingArticle: articles && articles.length > 0 ? articles[0] : undefined
      })
    }

    return NextResponse.json({ results })
  } catch (error) {
    console.error('检查关键词失败:', error)
    return NextResponse.json(
      { error: '检查关键词失败' },
      { status: 500 }
    )
  }
}
