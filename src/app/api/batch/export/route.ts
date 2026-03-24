import { NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase/server'
import { extractArticleKeywords } from '@/lib/utils/keywords'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const gameSlug = searchParams.get('slug')
    const format = searchParams.get('format') || 'full' // 'keywords-only', 'keywords' or 'full'

    const supabase = supabaseServer

    if (gameSlug && gameSlug !== 'all') {
      // 导出单个游戏
      const { data: game, error: gameError } = await supabase
        .from('games')
        .select('*')
        .eq('slug', gameSlug)
        .single()

      if (gameError || !game) {
        return NextResponse.json(
          { error: '游戏不存在' },
          { status: 404 }
        )
      }

      const { data: articles } = await supabase
        .from('articles')
        .select('*')
        .eq('game_id', game.id)

      if (format === 'keywords-only') {
        // 返回纯关键词版本（最精简）
        return NextResponse.json({
          games: [{
            slug: game.slug,
            title: game.title,
            keywords: articles ? extractArticleKeywords(articles) : []
          }]
        })
      } else if (format === 'keywords') {
        // 返回关键词版本（包含游戏属性）
        // keywords字段存储文章关键词列表
        return NextResponse.json({
          games: [{
            slug: game.slug,
            title: game.title,
            description: game.description,
            image_url: game.image_url,
            website_url: game.website_url,
            discord_url: game.discord_url,
            rating: game.rating,
            category: game.category,
            keywords: articles ? extractArticleKeywords(articles) : []
          }]
        })
      } else {
        // 返回完整版本
        // keywords字段存储游戏标签
        return NextResponse.json({
          games: [{
            ...game,
            articles: articles || []
          }]
        })
      }
    } else {
      // 导出所有游戏
      const { data: games, error: gamesError } = await supabase
        .from('games')
        .select('*')
        .order('created_at', { ascending: false })

      if (gamesError || !games) {
        return NextResponse.json(
          { error: '获取游戏列表失败' },
          { status: 500 }
        )
      }

      const gamesWithArticles = await Promise.all(
        games.map(async (game) => {
          const { data: articles } = await supabase
            .from('articles')
            .select('*')
            .eq('game_id', game.id)

          if (format === 'keywords-only') {
            // 纯关键词版本：只包含 slug, title, keywords
            return {
              slug: game.slug,
              title: game.title,
              keywords: articles ? extractArticleKeywords(articles) : []
            }
          } else if (format === 'keywords') {
            // 关键词版本：keywords存储文章关键词
            return {
              slug: game.slug,
              title: game.title,
              description: game.description,
              image_url: game.image_url,
              website_url: game.website_url,
              discord_url: game.discord_url,
              rating: game.rating,
              category: game.category,
              keywords: articles ? extractArticleKeywords(articles) : []
            }
          } else {
            // 完整版本：keywords存储游戏标签
            return {
              ...game,
              articles: articles || []
            }
          }
        })
      )

      return NextResponse.json({ games: gamesWithArticles })
    }
  } catch (error) {
    console.error('导出失败:', error)
    return NextResponse.json(
      { error: '导出失败' },
      { status: 500 }
    )
  }
}
