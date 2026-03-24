import { NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase/server'
import type { BatchImportData } from '@/lib/supabase/types'
import { filterExistingKeywords, extractArticleKeywords } from '@/lib/utils/keywords'

export async function POST(request: Request) {
  try {
    const data: BatchImportData = await request.json()
    const games = data.games || []

    if (!games || games.length === 0) {
      return NextResponse.json(
        { error: '没有提供游戏数据' },
        { status: 400 }
      )
    }

    const supabase = supabaseServer
    const updatedGames = []

    // 遍历每个游戏
    for (const gameData of games) {
      if (!gameData.slug) {
        continue
      }

      // 查找现有游戏
      const { data: existingGame, error: findError } = await supabase
        .from('games')
        .select('*')
        .eq('slug', gameData.slug)
        .single()

      if (findError || !existingGame) {
        console.log(`游戏 ${gameData.slug} 不存在，跳过`)
        continue
      }

      // 更新游戏信息
      const { data: updatedGame, error: updateError } = await supabase
        .from('games')
        .update({
          title: gameData.title || existingGame.title,
          description: gameData.description !== undefined ? gameData.description : existingGame.description,
          image_url: gameData.image_url !== undefined ? gameData.image_url : existingGame.image_url,
          website_url: gameData.website_url !== undefined ? gameData.website_url : existingGame.website_url,
          discord_url: gameData.discord_url !== undefined ? gameData.discord_url : existingGame.discord_url,
          rating: gameData.rating !== undefined ? gameData.rating : existingGame.rating,
          category: gameData.category !== undefined ? gameData.category : existingGame.category,
        })
        .eq('id', existingGame.id)
        .select()
        .single()

      if (updateError) {
        console.error('更新游戏失败:', updateError)
        continue
      }

      // 处理文章
      if (gameData.articles && gameData.articles.length > 0) {
        // 获取现有文章
        const { data: existingArticles } = await supabase
          .from('articles')
          .select('*')
          .eq('game_id', existingGame.id)

        const existingKeywords = existingArticles ? extractArticleKeywords(existingArticles) : []

        // 处理每篇文章
        for (const articleData of gameData.articles) {
          const articleKeyword = articleData.keywords?.[0]

          if (!articleKeyword) {
            continue
          }

          // 检查关键词是否已存在
          const existingArticle = existingArticles?.find(
            a => a.keywords[0]?.toLowerCase() === articleKeyword.toLowerCase()
          )

          if (existingArticle) {
            // 更新现有文章
            await supabase
              .from('articles')
              .update({
                title: articleData.title || existingArticle.title,
                description: articleData.description !== undefined ? articleData.description : existingArticle.description,
                content: articleData.content || existingArticle.content,
                category: articleData.category !== undefined ? articleData.category : existingArticle.category,
                priority: articleData.priority !== undefined ? articleData.priority : existingArticle.priority
              })
              .eq('id', existingArticle.id)
          } else {
            // 创建新文章
            await supabase
              .from('articles')
              .insert({
                game_id: existingGame.id,
                slug: articleData.slug,
                title: articleData.title,
                description: articleData.description || null,
                content: articleData.content,
                category: articleData.category || null,
                priority: articleData.priority || 0,
                keywords: articleData.keywords || []
              })
          }
        }
      }

      updatedGames.push(updatedGame)
    }

    return NextResponse.json({
      success: true,
      updated: updatedGames,
      count: updatedGames.length
    })
  } catch (error) {
    console.error('批量更新失败:', error)
    return NextResponse.json(
      { error: '批量更新失败' },
      { status: 500 }
    )
  }
}
