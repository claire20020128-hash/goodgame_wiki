import { NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase/server'
import type { BatchGameInput, Game, ExtractedContent } from '@/lib/supabase/types'
import { generateArticlesBatch, searchContentForKeywords } from '@/lib/services/article-generator'

export async function POST(request: Request) {
  try {
    const data = await request.json()
    const games: BatchGameInput[] = data.games || []

    console.log('\n🚀 ===== 批量创建API调用 =====')
    console.log('📥 接收到的数据:', JSON.stringify(data, null, 2))
    console.log('📊 游戏数量:', games.length)

    if (!games || games.length === 0) {
      console.log('❌ 错误: 没有提供游戏数据')
      return NextResponse.json(
        { error: '没有提供游戏数据' },
        { status: 400 }
      )
    }

    const supabase = supabaseServer
    const createdGames = []

    console.log('\n开始处理游戏...\n')

    // 遍历每个游戏
    for (const gameData of games) {
      // 验证必填字段
      if (!gameData.slug || !gameData.title) {
        console.log(`⚠️ 跳过游戏: 缺少必填字段 (slug: ${gameData.slug}, title: ${gameData.title})`)
        continue
      }

      console.log(`\n📦 处理游戏: ${gameData.title} (${gameData.slug})`)

      let game: Game | null = null
      let keywordsForArticleGeneration = gameData.keywords || []

      // 第一步：查询现有游戏
      const { data: existingGame } = await supabase
        .from('games')
        .select('*')
        .eq('slug', gameData.slug)
        .single()

      if (existingGame) {
        // 游戏已存在：使用现有游戏
        console.log(`ℹ️ 游戏已存在: ${gameData.slug}`)

        // 构建更新对象：只更新 image_url（如果提供）
        const updateData: Partial<Game> = {
          updated_at: new Date().toISOString(),
        }

        // 如果提供了新的 image_url，则更新
        if (gameData.image_url !== undefined && gameData.image_url !== null) {
          updateData.image_url = gameData.image_url
          console.log(`🖼️ 更新图片 URL: ${gameData.image_url}`)
        }

        const { data: updatedGame, error: updateError } = await supabase
          .from('games')
          .update(updateData)
          .eq('slug', gameData.slug)
          .select()
          .single()

        if (updateError) {
          console.error('❌ 更新游戏失败:', updateError)
          continue
        }

        game = updatedGame as Game
        console.log(`✅ 游戏已更新: ${game.title} (ID: ${game.id})`)

        // 为所有提供的关键词生成文章（关键词检查在前端完成）
        keywordsForArticleGeneration = gameData.keywords || []
        if (keywordsForArticleGeneration.length > 0) {
          console.log(`🎯 将为 ${keywordsForArticleGeneration.length} 个关键词生成文章:`, keywordsForArticleGeneration)
        } else {
          console.log(`ℹ️ 没有关键词，跳过文章生成`)
        }
      } else {
        // 游戏不存在：创建新游戏
        console.log(`ℹ️ 游戏不存在，创建新游戏: ${gameData.slug}`)

        const { data: newGame, error: createError } = await supabase
          .from('games')
          .insert({
            slug: gameData.slug,
            title: gameData.title,
            description: gameData.description || null,
            image_url: gameData.image_url || null,
            website_url: gameData.website_url || null,
            discord_url: gameData.discord_url || null,
            rating: gameData.rating || 5,
            category: gameData.category || null,
          })
          .select()
          .single()

        if (createError) {
          console.error('❌ 创建游戏失败:', createError)
          continue
        }

        game = newGame as Game
        console.log(`✅ 游戏已创建: ${game.title} (ID: ${game.id})`)
      }

      // 确保 game 不为 null
      if (!game) {
        console.error('❌ 游戏对象为空')
        continue
      }

      // 存储生成的文章
      const createdArticles = []
      let articles = []  // 提升到外部作用域
      let successfulArticles = []  // 提升到外部作用域

      // 为每个关键词生成并创建文章
      console.log(`📝 待生成文章的关键词列表:`, keywordsForArticleGeneration)

      if (keywordsForArticleGeneration && keywordsForArticleGeneration.length > 0) {
        console.log(`🎯 开始为 ${keywordsForArticleGeneration.length} 个关键词生成文章`)

        // 新增：根据游戏和所有关键词批量搜索并提取内容
        const extractedContentMap = await searchContentForKeywords(
          gameData.title,
          keywordsForArticleGeneration
        )

        // 使用批量并发生成（传入按关键词分组的内容）
        articles = await generateArticlesBatch(
          gameData,
          keywordsForArticleGeneration,
          undefined, // 使用默认并发数
          extractedContentMap // 每个关键词使用自己的内容
        )

        // 过滤掉生成失败的文章
        successfulArticles = articles.filter(article => {
          const isFailed = article.content.includes('⚠️ 文章生成失败')
          if (isFailed) {
            console.log(`  ⚠️ 跳过保存失败的文章: ${article.title}`)
          }
          return !isFailed
        })

        console.log(`📊 生成统计: 成功 ${successfulArticles.length}/${articles.length}`)

        if (successfulArticles.length === 0) {
          console.error(`❌ 所有文章生成失败`)
          createdGames.push({
            slug: game.slug,
            title: game.title,
            articles: [],
            error: '所有文章生成失败，请检查 AI API 配置和网络连接'
          })
          continue
        }

        // 批量保存到数据库
        for (const article of successfulArticles) {
          try {
            // 检查文章是否已存在
            const { data: existingArticle } = await supabase
              .from('articles')
              .select('id, slug')
              .eq('game_id', game.id)
              .eq('slug', article.slug)
              .single()

            if (existingArticle) {
              console.log(`  ⚠️ 文章已存在，跳过: ${article.slug}`)
              continue
            }

            // 直接插入数据库
            const { data: createdArticle, error: articleError } = await supabase
              .from('articles')
              .insert({
                game_id: game.id,
                slug: article.slug,
                title: article.title,
                description: article.description || null,
                content: article.content,
                category: article.category || null,
                priority: article.priority || 0,
                keywords: article.keywords || []
              })
              .select('*')
              .single()

            if (!articleError && createdArticle) {
              createdArticles.push(createdArticle)
              console.log(`  💾 文章已保存到数据库: ${createdArticle.slug} (ID: ${createdArticle.id})`)
            } else {
              console.error(`  ❌ 保存文章失败:`, articleError)
            }
          } catch (error) {
            console.error(`  ❌ 保存文章失败 (${article.slug}):`, error)
          }
        }
      } else {
        console.log(`⚠️ 没有关键词，跳过文章生成`)
      }

      // 将游戏和文章信息一起返回
      createdGames.push({
        ...game,
        articles: createdArticles,
        stats: {
          total: articles.length,
          successful: successfulArticles.length,
          failed: articles.length - successfulArticles.length
        }
      })

      console.log(`\n✅ 游戏处理完成: ${game.title}`)
      console.log(`   成功: ${successfulArticles.length}/${articles.length} 篇文章`)
      console.log(`   - 生成文章数: ${createdArticles.length}`)
    }

    console.log('\n🎉 ===== 批量创建完成 =====')
    console.log(`📊 总计创建游戏: ${createdGames.length}`)
    console.log(`📊 总计生成文章: ${createdGames.reduce((sum, g) => sum + (g.articles?.length || 0), 0)}`)

    return NextResponse.json({
      success: true,
      games: createdGames,
      count: createdGames.length,
      message: `成功创建 ${createdGames.length} 个游戏及其文章`
    })
  } catch (error) {
    console.error('批量创建失败:', error)
    return NextResponse.json(
      {
        error: '批量创建失败',
        details: error instanceof Error ? error.message : String(error),
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    )
  }
}
