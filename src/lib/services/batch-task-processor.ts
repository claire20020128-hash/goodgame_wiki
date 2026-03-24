import { supabaseServer } from '@/lib/supabase/server'
import type { BatchGameInput, Game, BatchTask, BatchTaskProgress, BatchTaskResult } from '@/lib/supabase/types'
import { generateArticlesBatch, searchContentForKeywords } from './article-generator'
import pLimit from 'p-limit'
import { getBatchGenerationConfig } from '@/lib/config/batch-generation.config'

/**
 * 更新任务状态
 */
async function updateTaskStatus(
  taskId: string,
  status: 'pending' | 'processing' | 'completed' | 'failed',
  updates?: {
    progress?: BatchTaskProgress
    result?: BatchTaskResult
    error?: string
  }
) {
  const supabase = supabaseServer

  const updateData: Record<string, unknown> = {
    status,
    updated_at: new Date().toISOString()
  }

  if (updates?.progress) {
    updateData.progress = updates.progress
  }

  if (updates?.result) {
    updateData.result = updates.result
  }

  if (updates?.error) {
    updateData.error = updates.error
  }

  if (status === 'completed' || status === 'failed') {
    updateData.completed_at = new Date().toISOString()
  }

  const { error } = await supabase
    .from('batch_tasks')
    .update(updateData)
    .eq('id', taskId)

  if (error) {
    console.error('更新任务状态失败:', error)
  }
}

/**
 * 批量保存文章到数据库
 * 使用批量查询和批量插入减少数据库往返次数
 */
async function saveArticlesBatch(
  gameId: string,
  articles: Array<{
    slug: string
    title: string
    description?: string
    content: string
    category?: string
    priority?: number
    keywords?: string[]
  }>
) {
  const supabase = supabaseServer

  if (articles.length === 0) {
    return { inserted: 0, skipped: 0 }
  }

  try {
    // 1. 批量查询已存在的文章
    const slugs = articles.map(a => a.slug)
    const { data: existingArticles } = await supabase
      .from('articles')
      .select('slug')
      .eq('game_id', gameId)
      .in('slug', slugs)

    const existingSlugs = new Set(existingArticles?.map(a => a.slug) || [])

    // 2. 过滤出需要插入的文章
    const articlesToInsert = articles.filter(a => !existingSlugs.has(a.slug))

    if (articlesToInsert.length === 0) {
      console.log(`  ⚠️ 所有文章都已存在，跳过插入`)
      return { inserted: 0, skipped: articles.length }
    }

    // 3. 批量插入
    const { data, error } = await supabase
      .from('articles')
      .insert(articlesToInsert.map(a => ({
        game_id: gameId,
        slug: a.slug,
        title: a.title,
        description: a.description || null,
        content: a.content,
        category: a.category || null,
        priority: a.priority || 0,
        keywords: a.keywords || []
      })))
      .select('*')

    if (error) {
      console.error('  ❌ 批量插入失败:', error)
      throw error
    }

    const inserted = data?.length || 0
    const skipped = articles.length - inserted

    console.log(`  💾 批量保存完成: 插入 ${inserted} 篇，跳过 ${skipped} 篇`)

    return { inserted, skipped, articles: data || [] }
  } catch (error) {
    console.error('  ❌ 批量保存文章失败:', error)
    throw error
  }
}

/**
 * 获取任务信息
 */
async function getTask(taskId: string): Promise<BatchTask | null> {
  const supabase = supabaseServer

  const { data, error } = await supabase
    .from('batch_tasks')
    .select('*')
    .eq('id', taskId)
    .single()

  if (error) {
    console.error('获取任务失败:', error)
    return null
  }

  return data as BatchTask
}

/**
 * 处理单个游戏
 */
async function processGame(gameData: BatchGameInput): Promise<{
  slug: string
  title: string
  success: boolean
  gameId?: string
  articlesCreated?: number
  articles?: Array<{
    id: string
    slug: string
    title: string
    description?: string
    content: string
    keywords?: string[]
    created_at: string
  }>
  error?: string
}> {
  const supabase = supabaseServer

  try {
    // 验证必填字段
    if (!gameData.slug || !gameData.title) {
      return {
        slug: gameData.slug || 'unknown',
        title: gameData.title || 'unknown',
        success: false,
        error: '缺少必填字段 (slug 或 title)'
      }
    }

    console.log(`\n📦 处理游戏: ${gameData.title} (${gameData.slug})`)

    let game: Game | null = null
    const keywordsForArticleGeneration = gameData.keywords || []

    // 查询现有游戏
    const { data: existingGame } = await supabase
      .from('games')
      .select('*')
      .eq('slug', gameData.slug)
      .single()

    if (existingGame) {
      // 游戏已存在：更新
      console.log(`ℹ️ 游戏已存在: ${gameData.slug}`)

      const updateData: Partial<Game> = {
        updated_at: new Date().toISOString(),
      }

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
        return {
          slug: gameData.slug,
          title: gameData.title,
          success: false,
          error: `更新游戏失败: ${updateError.message}`
        }
      }

      game = updatedGame as Game
      console.log(`✅ 游戏已更新: ${game.title} (ID: ${game.id})`)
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
        return {
          slug: gameData.slug,
          title: gameData.title,
          success: false,
          error: `创建游戏失败: ${createError.message}`
        }
      }

      game = newGame as Game
      console.log(`✅ 游戏已创建: ${game.title} (ID: ${game.id})`)
    }

    // 生成文章
    let articlesCreated = 0
    let savedArticles: Array<{
      id: string
      slug: string
      title: string
      description?: string
      content: string
      keywords?: string[]
      created_at: string
    }> = []

    if (keywordsForArticleGeneration && keywordsForArticleGeneration.length > 0) {
      console.log(`🎯 开始为 ${keywordsForArticleGeneration.length} 个关键词生成文章`)

      // 搜索并提取内容
      const extractedContentMap = await searchContentForKeywords(
        gameData.title,
        keywordsForArticleGeneration
      )

      // 批量生成文章
      const articles = await generateArticlesBatch(
        gameData,
        keywordsForArticleGeneration,
        undefined,
        extractedContentMap
      )

      // 过滤掉生成失败的文章
      const successfulArticles = articles.filter(article => {
        const isFailed = article.content.includes('⚠️ 文章生成失败')
        if (isFailed) {
          console.log(`  ⚠️ 跳过保存失败的文章: ${article.title}`)
        }
        return !isFailed
      })

      console.log(`📊 生成统计: 成功 ${successfulArticles.length}/${articles.length}`)

      // 批量保存文章到数据库
      const result = await saveArticlesBatch(game.id, successfulArticles)
      articlesCreated = result.inserted
      savedArticles = result.articles || []
    }

    console.log(`✅ 游戏处理完成: ${game.title} (创建 ${articlesCreated} 篇文章)`)

    return {
      slug: game.slug,
      title: game.title,
      success: true,
      gameId: game.id,
      articlesCreated,
      articles: savedArticles
    }
  } catch (error) {
    console.error(`❌ 处理游戏失败 (${gameData.slug}):`, error)
    return {
      slug: gameData.slug || 'unknown',
      title: gameData.title || 'unknown',
      success: false,
      error: error instanceof Error ? error.message : String(error)
    }
  }
}

/**
 * 后台处理批量创建任务
 * 使用并发处理提高性能
 */
export async function processTaskInBackground(taskId: string) {
  console.log(`\n🚀 ===== 开始处理任务: ${taskId} =====`)

  try {
    // 更新状态为 processing
    await updateTaskStatus(taskId, 'processing')

    // 获取任务数据
    const task = await getTask(taskId)
    if (!task) {
      throw new Error('任务不存在')
    }

    const games = task.input_data.games || []
    console.log(`📊 待处理游戏数量: ${games.length}`)

    if (games.length === 0) {
      throw new Error('没有游戏数据')
    }

    // 获取配置
    const config = getBatchGenerationConfig()
    console.log(`⚙️ 游戏并发数: ${config.gameConcurrency}`)
    console.log(`⚙️ 文章并发数: ${config.concurrency}`)

    // 创建并发限制器
    const limit = pLimit(config.gameConcurrency)

    // 进度跟踪
    let completedCount = 0
    const totalCount = games.length

    // 并发处理所有游戏
    const results = await Promise.all(
      games.map((game, index) =>
        limit(async () => {
          try {
            console.log(`\n🎮 [${index + 1}/${totalCount}] 开始处理: ${game.title}`)

            // 处理游戏
            const result = await processGame(game)

            // 更新进度（原子操作）
            completedCount++
            await updateTaskStatus(taskId, 'processing', {
              progress: {
                current: completedCount,
                total: totalCount,
                message: `已完成: ${completedCount}/${totalCount} (最新: ${game.title})`
              }
            })

            console.log(`✅ [${completedCount}/${totalCount}] 完成: ${game.title}`)

            return result
          } catch (error) {
            console.error(`❌ 处理游戏失败 (${game.title}):`, error)
            completedCount++
            return {
              slug: game.slug || 'unknown',
              title: game.title || 'unknown',
              success: false,
              error: error instanceof Error ? error.message : String(error)
            }
          }
        })
      )
    )

    // 统计结果
    const summary = {
      total: results.length,
      successful: results.filter(r => r.success).length,
      failed: results.filter(r => !r.success).length
    }

    console.log(`\n✅ 任务完成`)
    console.log(`📊 成功: ${summary.successful}/${summary.total}`)
    console.log(`📊 失败: ${summary.failed}/${summary.total}`)

    // 更新为完成状态
    await updateTaskStatus(taskId, 'completed', {
      result: {
        games: results,
        summary
      }
    })

    console.log(`🎉 ===== 任务处理完成: ${taskId} =====\n`)

    // 触发 Docker 重新部署
    if (process.env.AUTO_DEPLOY_ON_COMPLETION === 'true') {
      try {
        console.log('🚀 触发自动部署...')
        await triggerDeployment(`Batch task ${taskId} completed`)
      } catch (error) {
        console.error('❌ 触发部署失败:', error)
        // 不影响任务完成状态
      }
    }
  } catch (error) {
    console.error(`❌ 任务处理失败 (${taskId}):`, error)

    // 更新为失败状态
    await updateTaskStatus(taskId, 'failed', {
      error: error instanceof Error ? error.message : String(error)
    })
  }
}

/**
 * 触发 Docker 重新部署
 */
async function triggerDeployment(reason: string) {
  const webhookUrl = process.env.DEPLOY_WEBHOOK_URL || 'http://localhost:3000/api/deploy/trigger'
  const webhookSecret = process.env.DEPLOY_WEBHOOK_SECRET

  if (!webhookSecret) {
    console.warn('⚠️ DEPLOY_WEBHOOK_SECRET 未配置，跳过部署触发')
    return
  }

  const response = await fetch(webhookUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${webhookSecret}`
    },
    body: JSON.stringify({ reason })
  })

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`部署触发失败: ${response.status} ${error}`)
  }

  const result = await response.json()
  console.log('✅ 部署触发成功:', result)
}
