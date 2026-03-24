interface GenerateArticleOptions {
  prompt: string
  maxTokens?: number
  temperature?: number
  retryAttempts?: number
}

interface GenerateArticleResult {
  content: string
  tokensUsed: {
    prompt: number
    completion: number
    total: number
  }
  finishReason: string
}

/**
 * OpenAI API客户端
 * 使用原生 fetch 替代 OpenAI SDK，避免 SDK 的隐藏行为
 * 支持重试机制、速率限制处理、Token统计
 */
export class OpenAIClient {
  private apiKey: string
  private apiUrl: string
  private model: string
  private maxTokens: number
  private temperature: number
  private group: string

  constructor() {
    const apiKey = process.env.AI_API_KEY
    if (!apiKey) {
      throw new Error('AI_API_KEY environment variable is not set')
    }

    this.apiKey = apiKey

    // 确保URL正确拼接，避免重复/v1
    let baseURL = process.env.AI_BASE_URL || 'https://www.zhongzhuan.win'
    if (!baseURL.endsWith('/v1')) {
      baseURL = baseURL + '/v1'
    }
    this.apiUrl = `${baseURL}/chat/completions`

    this.model = process.env.AI_MODEL || 'aws.amazon/claude-opus-4-5:once'
    this.maxTokens = parseInt(process.env.AI_MAX_TOKENS || '12288')
    this.temperature = parseFloat(process.env.AI_TEMPERATURE || '0.7')
    this.group = process.env.AI_GROUP || 'default'

    console.log('🔧 初始化AI客户端:')
    console.log(`   - API端点: ${this.apiUrl}`)
    console.log(`   - API密钥: ${apiKey.substring(0, 10)}...`)
    console.log(`   - 模型: ${this.model}`)
    console.log(`   - 最大Tokens: ${this.maxTokens}`)
    console.log(`   - 温度: ${this.temperature}`)
    console.log(`   - 分组: ${this.group}`)
  }

  /**
   * 生成文章内容
   * 使用原生 fetch 发送请求
   */
  async generateArticle(options: GenerateArticleOptions): Promise<GenerateArticleResult> {
    const {
      prompt,
      maxTokens = this.maxTokens,
      temperature = this.temperature,
      retryAttempts = 3
    } = options

    let lastError: Error | null = null

    for (let attempt = 0; attempt < retryAttempts; attempt++) {
      try {
        console.log(`🤖 调用AI API (尝试 ${attempt + 1}/${retryAttempts})...`)
        console.log(`   - 模型: ${this.model}`)
        console.log(`   - 最大Tokens: ${maxTokens}`)
        console.log(`   - 温度: ${temperature}`)
        console.log(`   - 流式: false (非流式调用)`)

        const startTime = Date.now()

        // 构建请求体
        const requestBody = {
          model: this.model,
          messages: [
            {
              role: 'system',
              content: 'You are a professional SEO content writer specializing in gaming articles. You write engaging, informative, and well-structured content that ranks well in search engines.'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          stream: false,
          max_tokens: maxTokens,
          temperature: temperature,
          group: this.group
        }

        // 只打印请求摘要，不打印完整内容（避免日志过大）
        const promptLength = prompt.length
        console.log(`📤 请求摘要: prompt 长度 ${promptLength} 字符, max_tokens: ${maxTokens}`)

        // 创建 AbortController，设置2分钟超时（单个文章生成）
        const controller = new AbortController()
        const timeoutId = setTimeout(() => controller.abort(), 2 * 60 * 1000) // 2分钟

        try {
          // 使用原生 fetch 发送请求
          const response = await fetch(this.apiUrl, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${this.apiKey}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(requestBody),
            signal: controller.signal
          })

          clearTimeout(timeoutId)

          const elapsedTime = ((Date.now() - startTime) / 1000).toFixed(2)
          console.log(`⏱️  响应时间: ${elapsedTime}秒`)
          console.log(`📊 状态码: ${response.status}`)

          if (!response.ok) {
            const errorText = await response.text()
            throw new Error(`${response.status} ${errorText}`)
          }

          const data = await response.json()
          const content = data.choices[0]?.message?.content

          if (!content) {
            throw new Error('No content generated from API')
          }

          // 检查是否被截断
          const finishReason = data.choices[0]?.finish_reason || 'unknown'
          if (finishReason === 'length') {
            console.warn('⚠️ 响应因长度限制被截断，考虑增加max_tokens')
          }

          // Token使用统计
          const tokensUsed = {
            prompt: data.usage?.prompt_tokens || 0,
            completion: data.usage?.completion_tokens || 0,
            total: data.usage?.total_tokens || 0
          }

          console.log(`✅ 文章生成成功`)
          console.log(`📈 Token使用:`)
          console.log(`   - 提示词: ${tokensUsed.prompt}`)
          console.log(`   - 完成: ${tokensUsed.completion}`)
          console.log(`   - 总计: ${tokensUsed.total}`)
          console.log(`   - 完成原因: ${finishReason}`)

          return {
            content,
            tokensUsed,
            finishReason
          }
        } catch (error) {
          clearTimeout(timeoutId)

          if (error instanceof Error && error.name === 'AbortError') {
            throw new Error('AI API 请求超时（超过2分钟）')
          }
          throw error
        }

      } catch (error) {
        lastError = error as Error
        console.error(`❌ 尝试 ${attempt + 1}/${retryAttempts} 失败:`)
        console.error(`   错误信息: ${error instanceof Error ? error.message : '未知错误'}`)

        // 如果是速率限制错误(429)，等待更长时间
        if (error instanceof Error && (error.message.includes('429') || error.message.includes('rate_limit'))) {
          const waitTime = Math.pow(2, attempt) * 2000 // 指数退避: 2s, 4s, 8s
          console.log(`⏳ 遇到速率限制，等待 ${waitTime}ms 后重试...`)
          await new Promise(resolve => setTimeout(resolve, waitTime))
        } else if (attempt < retryAttempts - 1) {
          // 其他错误，短暂等待后重试
          const waitTime = 1000 * (attempt + 1)
          console.log(`⏳ 等待 ${waitTime}ms 后重试...`)
          await new Promise(resolve => setTimeout(resolve, waitTime))
        }
      }
    }

    // 所有重试都失败
    console.error(`❌ 所有重试都失败，最后错误:`, lastError)
    throw lastError || new Error('Failed to generate article after all retry attempts')
  }

  /**
   * 批量生成文章（带并发控制）
   */
  async generateArticlesBatch(
    prompts: string[],
    concurrencyLimit: number = 3
  ): Promise<Array<GenerateArticleResult | Error>> {
    const results: Array<GenerateArticleResult | Error> = []

    console.log(`📦 开始批量生成 ${prompts.length} 篇文章`)
    console.log(`   - 并发限制: ${concurrencyLimit}`)

    // 分批处理
    for (let i = 0; i < prompts.length; i += concurrencyLimit) {
      const batch = prompts.slice(i, i + concurrencyLimit)
      const batchNum = Math.floor(i / concurrencyLimit) + 1
      const totalBatches = Math.ceil(prompts.length / concurrencyLimit)

      console.log(`\n📦 处理批次 ${batchNum}/${totalBatches} (${batch.length} 篇文章)`)

      const batchResults = await Promise.allSettled(
        batch.map(prompt => this.generateArticle({ prompt }))
      )

      results.push(...batchResults.map(result =>
        result.status === 'fulfilled' ? result.value : result.reason
      ))
    }

    const successCount = results.filter(r => !(r instanceof Error)).length
    const failCount = results.filter(r => r instanceof Error).length

    console.log(`\n✅ 批量生成完成:`)
    console.log(`   - 成功: ${successCount}`)
    console.log(`   - 失败: ${failCount}`)

    return results
  }
}
