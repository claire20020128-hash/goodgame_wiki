import { NextResponse } from 'next/server'
import type { BatchGameInput } from '@/lib/supabase/types'
import { generateArticlesBatch, searchContentForKeywords } from '@/lib/services/article-generator'

export async function POST(request: Request) {
  try {
    const data = await request.json()
    const games: BatchGameInput[] = data.games || []

    if (!games || games.length === 0) {
      return NextResponse.json(
        { error: '没有提供游戏数据' },
        { status: 400 }
      )
    }

    // 为每个游戏生成文章
    const gamesWithArticles = await Promise.all(
      games.map(async (game) => {
        // 使用游戏输入中的关键词（来自批量创建表单）
        const keywords = game.keywords || []

        // 🆕 添加：搜索内容
        const extractedContentMap = await searchContentForKeywords(
          game.title,
          keywords
        )

        // 使用批量并发生成文章（使用搜索内容）
        const articles = await generateArticlesBatch(
          game,
          keywords,
          undefined,
          extractedContentMap  // 🆕 传入搜索内容
        )

        return {
          ...game,
          // 保留输入的关键词用于返回
          keywords: game.keywords || [],
          articles
        }
      })
    )

    return NextResponse.json({
      success: true,
      games: gamesWithArticles
    })
  } catch (error) {
    console.error('生成文章失败:', error)
    return NextResponse.json(
      { error: '生成文章失败' },
      { status: 500 }
    )
  }
}
