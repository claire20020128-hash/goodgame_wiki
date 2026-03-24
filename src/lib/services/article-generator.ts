/**
 * 文章生成服务
 * 统一管理 AI 客户端和文章生成逻辑
 */

import type { BatchGameInput, BatchArticleInput, ExtractedContent } from '@/lib/supabase/types'
import { buildArticlePrompt } from '@/lib/prompts/article-prompt-builder'
import { OpenAIClient } from '@/lib/ai/openai-client'
import { getBatchGenerationConfig } from '@/lib/config/batch-generation.config'
import { getContentPipelineClient } from '@/lib/services/content-pipeline-client'
import pLimit from 'p-limit'

// 创建AI客户端单例
let aiClient: OpenAIClient | null = null

/**
 * 获取 AI 客户端实例（单例模式）
 */
export function getAIClient(): OpenAIClient {
  if (!aiClient) {
    aiClient = new OpenAIClient()
  }
  return aiClient
}

/**
 * 使用 AI 生成文章
 * @param gameInfo 游戏信息
 * @param keyword 关键词
 * @param extractedContent 提取的内容（可选）
 * @returns 生成的文章数据
 */
export async function generateArticleFromKeyword(
  gameInfo: BatchGameInput,
  keyword: string,
  extractedContent?: ExtractedContent[]
): Promise<BatchArticleInput> {
  try {
    console.log(`📝 开始生成文章: ${keyword} - ${gameInfo.title}`)

    // 显示是否使用了提取的内容
    if (extractedContent && extractedContent.length > 0) {
      console.log(`   📚 使用 ${extractedContent.length} 个源内容增强`)
    }

    // 构建prompt
    const prompt = buildArticlePrompt({
      gameInfo: {
        title: gameInfo.title,
        description: gameInfo.description,
        category: gameInfo.category,
        keywords: gameInfo.keywords
      },
      keyword: keyword,
      extractedContent: extractedContent
    })

    // 保存 prompt 到文件（用于调试和问题排查）
    // 使用 try-catch 进行优雅降级，避免权限问题影响文章生成
    try {
      const fs = await import('fs')
      const path = await import('path')
      const promptsDir = path.join(process.cwd(), 'logs', 'prompts')

      // 确保目录存在
      if (!fs.existsSync(promptsDir)) {
        fs.mkdirSync(promptsDir, { recursive: true })
      }

      // 生成文件名：游戏名-关键词-时间戳.txt
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
      const safeGameTitle = gameInfo.title.replace(/[^a-zA-Z0-9]/g, '-')
      const safeKeyword = keyword.replace(/[^a-zA-Z0-9]/g, '-')
      const promptFileName = `${safeGameTitle}-${safeKeyword}-${timestamp}.txt`
      const promptFilePath = path.join(promptsDir, promptFileName)

      // 保存 prompt
      fs.writeFileSync(promptFilePath, prompt, 'utf-8')
      console.log(`   💾 Prompt 已保存: logs/prompts/${promptFileName}`)
    } catch (error) {
      // 日志保存失败不应影响文章生成，仅输出警告
      console.warn(`   ⚠️  无法保存 Prompt 日志: ${error instanceof Error ? error.message : String(error)}`)
    }

    // 调用AI生成文章
    const client = getAIClient()
    const result = await client.generateArticle({ prompt })

    // 验证生成的内容
    if (!result.content || result.content.trim().length === 0) {
      throw new Error('AI 生成的内容为空')
    }

    console.log(`  📝 生成内容长度: ${result.content.length} 字符`)

    // 从 YAML frontmatter 中提取标题和描述
    const frontmatterMatch = result.content.match(/^---\n([\s\S]*?)\n---/)
    let title = ''
    let description = ''

    if (frontmatterMatch) {
      const frontmatterContent = frontmatterMatch[1]

      // 提取标题
      const titleMatch = frontmatterContent.match(/title:\s*["']?([^"'\n]+)["']?/)
      if (titleMatch && titleMatch[1]) {
        title = titleMatch[1].trim()
      }

      // 提取描述
      const descMatch = frontmatterContent.match(/description:\s*["']?([^"'\n]+)["']?/)
      if (descMatch && descMatch[1]) {
        description = descMatch[1].trim()
      }
    }

    const slug = keyword.toLowerCase().replace(/\s+/g, '-')

    console.log(`✅ 文章生成成功: ${title} (${result.tokensUsed.total} tokens)`)

    return {
      slug: slug,
      title: title,
      description: description,
      content: result.content,
      category: 'guide',
      priority: 5,
      keywords: [keyword]
    }

  } catch (error) {
    console.error(`❌ 生成文章失败 (关键词: ${keyword}):`, error)

    // 失败时返回基础模板，避免整个批次失败
    const slug = keyword.toLowerCase().replace(/\s+/g, '-')
    return {
      slug: slug,
      title: `${keyword} - ${gameInfo.title}攻略`,
      description: `关于${gameInfo.title}的${keyword}相关攻略指南`,
      content: `# ${keyword} - ${gameInfo.title}攻略\n\n⚠️ 文章生成失败，请稍后重试。\n\n错误信息: ${error instanceof Error ? error.message : '未知错误'}`,
      category: 'guide',
      priority: 5,
      keywords: [keyword]
    }
  }
}

/**
 * 批量并发生成文章
 * 参考 Heartopia 的 generate_articles_batch 实现
 *
 * @param gameInfo 游戏信息
 * @param keywords 关键词列表
 * @param concurrency 并发数（可选，默认从配置读取）
 * @param extractedContentMap 按关键词分组的提取内容（可选）
 * @returns 生成的文章列表
 */
export async function generateArticlesBatch(
  gameInfo: BatchGameInput,
  keywords: string[],
  concurrency?: number,
  extractedContentMap?: Map<string, ExtractedContent[]>
): Promise<BatchArticleInput[]> {
  const config = getBatchGenerationConfig()
  const batchSize = concurrency || config.concurrency

  const results: BatchArticleInput[] = []
  const startTime = Date.now()

  console.log(`\n🚀 开始并发生成 ${keywords.length} 篇文章，并发数: ${batchSize}`)

  // 使用 p-limit 控制并发数，避免资源耗尽
  const limit = pLimit(batchSize)

  // 创建所有任务，使用 p-limit 控制并发
  const tasks = keywords.map(keyword =>
    limit(() => {
      // 查找该关键词对应的提取内容
      const extractedContent = extractedContentMap?.get(keyword)
      return generateArticleFromKeyword(gameInfo, keyword, extractedContent)
    })
  )

  // 并发执行所有任务
  const allResults = await Promise.allSettled(tasks)

  // 收集结果
  allResults.forEach((result, index) => {
    if (result.status === 'fulfilled') {
      results.push(result.value)
      if (config.verboseLogging) {
        console.log(`  ✅ ${keywords[index]}: 成功`)
      }
    } else {
      console.error(`  ❌ ${keywords[index]}: 失败 - ${result.reason}`)
    }
  })

  const duration = ((Date.now() - startTime) / 1000).toFixed(2)
  console.log(`\n✅ 批量生成完成: ${results.length}/${keywords.length} 成功`)
  console.log(`⏱️  总耗时: ${duration}秒`)

  if (keywords.length > 0) {
    const avgTime = (parseFloat(duration) / keywords.length).toFixed(2)
    console.log(`📊 平均每篇: ${avgTime}秒`)
  }

  return results
}

/**
 * 为关键词批量搜索内容
 * @param gameTitle 游戏标题
 * @param keywords 关键词列表
 * @returns 按关键词分组的提取内容 Map
 */
export async function searchContentForKeywords(
  gameTitle: string,
  keywords: string[]
): Promise<Map<string, ExtractedContent[]> | undefined> {
  // 检查是否启用 Content Pipeline
  const pipelineEnabled = process.env.CONTENT_PIPELINE_ENABLED !== 'false'

  if (!pipelineEnabled) {
    console.log(`\nℹ️ Content Pipeline 已禁用 (CONTENT_PIPELINE_ENABLED=false)`)
    console.log(`   将使用标准流程生成文章（不使用搜索内容）`)
    return undefined
  }

  if (!keywords || keywords.length === 0) {
    console.log(`\nℹ️ 没有关键词需要搜索`)
    return undefined
  }

  console.log(`\n📡 启用内容搜索增强，为游戏 "${gameTitle}" 批量搜索内容...`)
  console.log(`   关键词数量: ${keywords.length}`)
  console.log(`   关键词列表: ${keywords.join(', ')}`)

  try {
    const pipelineClient = getContentPipelineClient()

    // 批量搜索：一次调用，返回按关键词分组的结果
    const extractedContentMap = await pipelineClient.searchAndExtractBatch(
      gameTitle,
      keywords
    )

    if (extractedContentMap && extractedContentMap.size > 0) {
      console.log(`✅ 内容搜索完成`)

      // 显示每个关键词的内容数量
      for (const [keyword, contents] of extractedContentMap.entries()) {
        console.log(`   - ${keyword}: ${contents.length} 个内容源`)
      }

      console.log(`   将用于生成 ${keywords.length} 篇文章`)
      return extractedContentMap
    } else {
      // 根据用户要求：搜不到内容直接报错，禁止生成文章
      console.error(`❌ 未找到任何相关内容，无法生成文章`)
      throw new Error(`未找到游戏 "${gameTitle}" 的相关内容，无法生成文章`)
    }
  } catch (error) {
    // 根据用户要求：搜索失败直接报错，禁止生成文章
    console.error('❌ Content Pipeline 调用失败，无法生成文章:', error)
    throw new Error(`Content Pipeline 调用失败: ${error instanceof Error ? error.message : '未知错误'}`)
  }
}
