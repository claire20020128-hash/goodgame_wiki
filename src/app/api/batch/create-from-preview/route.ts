import { NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase/server'
import type { BatchGameInput } from '@/lib/supabase/types'

/**
 * 从预览数据创建游戏和文章
 * 不重新生成文章，直接使用已生成的内容
 */
export async function POST(request: Request) {
  try {
    const data = await request.json()
    const games: BatchGameInput[] = data.games || []

    console.log('\n📦 ===== 从预览创建 =====')
    console.log('📥 接收到的数据:', JSON.stringify(data, null, 2))
    console.log('📊 游戏数量:', games.length)

    if (!games || games.length === 0) {
      console.log('❌ 错误: 没有提供游戏数据')
      return NextResponse.json(
        { error: '没有提供游戏数据' },
        { status: 400 }
      )
    }

    const createdGames = []

    for (const gameData of games) {
      console.log(`\n📦 处理游戏: ${gameData.title} (${gameData.slug})`)

      // 检查游戏是否已存在
      const { data: existingGame } = await supabaseServer
        .from('games')
        .select('*')
        .eq('slug', gameData.slug)
        .single()

      let game = existingGame

      // 如果游戏不存在，创建新游戏
      if (!existingGame) {
        console.log('🆕 创建新游戏...')
        const { data: newGame, error: gameError } = await supabaseServer
          .from('games')
          .insert({
            slug: gameData.slug,
            title: gameData.title,
            description: gameData.description,
            image_url: gameData.image_url,
            website_url: gameData.website_url,
            discord_url: gameData.discord_url,
            rating: gameData.rating,
            category: gameData.category,
          })
          .select('*')
          .single()

        if (gameError) {
          console.error('❌ 创建游戏失败:', gameError)
          throw gameError
        }

        game = newGame
        console.log(`✅ 游戏创建成功 (ID: ${game.id})`)
      } else {
        console.log(`ℹ️ 游戏已存在 (ID: ${game.id})`)
      }

      // 保存文章（使用预览时已生成的内容）
      const articles = gameData.articles || []
      console.log(`📝 准备保存 ${articles.length} 篇文章`)

      const createdArticles = []

      for (const articleData of articles) {
        console.log(`\n  📝 处理文章: ${articleData.slug}`)

        // 检查文章是否已存在
        const { data: existingArticle } = await supabaseServer
          .from('articles')
          .select('id')
          .eq('game_id', game.id)
          .eq('slug', articleData.slug)
          .single()

        if (existingArticle) {
          console.log(`  ⚠️ 文章已存在，跳过: ${articleData.slug}`)
          continue
        }

        // 保存文章到数据库
        const { data: article, error: articleError } = await supabaseServer
          .from('articles')
          .insert({
            game_id: game.id,
            slug: articleData.slug,
            title: articleData.title,
            description: articleData.description,
            content: articleData.content,
            category: articleData.category || 'guide',
            priority: articleData.priority || 5,
            keywords: articleData.keywords || []
          })
          .select('*')
          .single()

        if (articleError) {
          console.error(`  ❌ 保存文章失败:`, articleError)
          continue
        }

        console.log(`  ✅ 文章保存成功 (ID: ${article.id})`)
        console.log(`  📄 内容长度: ${articleData.content?.length || 0} 字符`)
        createdArticles.push(article)
      }

      createdGames.push({
        ...game,
        articles: createdArticles
      })

      console.log(`\n✅ 游戏处理完成: ${gameData.title}`)
      console.log(`   - 保存文章数: ${createdArticles.length}`)
    }

    console.log('\n🎉 ===== 创建完成 =====')
    console.log(`📊 总计处理游戏: ${createdGames.length}`)

    return NextResponse.json({
      success: true,
      games: createdGames
    })

  } catch (error) {
    console.error('\n❌ ===== 创建失败 =====')
    console.error('错误信息:', error)
    return NextResponse.json(
      { error: '创建失败: ' + (error as Error).message },
      { status: 500 }
    )
  }
}
