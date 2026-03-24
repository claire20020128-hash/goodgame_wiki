/**
 * Content Pipeline 客户端
 * 用于调用 Content Pipeline 微服务的 /api/v1/pipeline 端点
 */

import type { ExtractedContent, ContentPipelineResponse } from '@/lib/supabase/types'

interface PipelineRequestBody {
  query: string[]              // ✅ 正确的字段名
  max_results?: number
  sources?: string[]           // 数据源列表
  extract_youtube?: boolean
  extract_web?: boolean
  smart_retry?: boolean        // 智能重试
  deduplicate_urls?: boolean   // URL 去重
}

interface PipelineTaskResponse {
  task_id: string
  status: 'pending' | 'running' | 'completed' | 'failed'
  progress?: number
  result?: Record<string, PipelineContentItem[]>
  error?: string
}

interface PipelineContentItem {
  id?: string
  source: 'youtube' | 'web'
  title: string
  url: string
  content?: string
  metadata?: Record<string, string | number | boolean | undefined>
}

export class ContentPipelineClient {
  private baseUrl: string
  private timeout: number
  private maxResults: number
  private pollInterval: number = 2000 // 2秒轮询一次

  constructor() {
    this.baseUrl = process.env.CONTENT_PIPELINE_URL || 'http://localhost:8000'
    this.timeout = parseInt(process.env.CONTENT_PIPELINE_TIMEOUT || '300000') // 默认5分钟
    this.maxResults = parseInt(process.env.CONTENT_PIPELINE_MAX_RESULTS || '2')
  }

  /**
   * 根据游戏和关键词批量搜索并提取内容
   * @param gameTitle 游戏标题
   * @param keywords 关键词列表
   * @returns 按关键词分组的提取内容 Map
   */
  async searchAndExtractBatch(
    gameTitle: string,
    keywords: string[]
  ): Promise<Map<string, ExtractedContent[]>> {
    console.log(`   📡 批量搜索 ${keywords.length} 个关键词`)

    // 构建查询列表
    const queries = keywords.map(kw => `${gameTitle} ${kw}`)

    // 调用 /api/v1/pipeline 批量查询
    const requestBody: PipelineRequestBody = {
      query: queries,                    // ✅ 正确的字段名
      max_results: this.maxResults,
      sources: ["youtube", "web"],       // 使用 sources 数组
      extract_youtube: true,
      extract_web: true,
      smart_retry: true,                 // 启用智能重试
      deduplicate_urls: true             // 启用 URL 去重
    }

    console.log(`   📡 调用 Content Pipeline API（批量查询）`)
    console.log(`      - 查询数量: ${queries.length}`)
    console.log(`      - 每个查询最多结果数: ${this.maxResults}`)

    // 创建任务
    const createResponse = await this.fetchWithTimeout(
      `${this.baseUrl}/api/v1/pipeline`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody)
      }
    )

    if (!createResponse.ok) {
      const errorText = await createResponse.text()
      throw new Error(`Content Pipeline API 调用失败: ${createResponse.status} - ${errorText}`)
    }

    const createResult = await createResponse.json()
    const taskId = createResult.task_id

    if (!taskId) {
      throw new Error('Content Pipeline API 未返回 task_id')
    }

    console.log(`      - 任务已创建: ${taskId}`)

    // 轮询任务状态直到完成
    await this.pollTaskStatus(taskId)

    // 从 /results 端点获取结果
    const result = await this.fetchResults(taskId)

    // 解析结果：返回按关键词分组的内容
    return this.parseExtractedContentByKeyword(result, keywords)
  }

  /**
   * 轮询任务状态直到完成
   */
  private async pollTaskStatus(taskId: string): Promise<void> {
    const startTime = Date.now()
    let lastProgress = 0

    while (true) {
      // 检查超时
      if (Date.now() - startTime > this.timeout) {
        throw new Error(`Content Pipeline 任务超时 (${this.timeout}ms)`)
      }

      // 查询任务状态
      const statusResponse = await this.fetchWithTimeout(
        `${this.baseUrl}/api/v1/tasks/${taskId}`,
        { method: 'GET' }
      )

      if (!statusResponse.ok) {
        throw new Error(`查询任务状态失败: ${statusResponse.status}`)
      }

      const status: PipelineTaskResponse = await statusResponse.json()

      // 显示进度
      if (status.progress && status.progress !== lastProgress) {
        console.log(`      ⏳ 进度: ${Math.round(status.progress)}%`)
        lastProgress = status.progress
      }

      // 检查状态
      if (status.status === 'completed') {
        console.log(`      ✅ 批量搜索完成`)
        return  // 只返回，不返回结果
      }

      if (status.status === 'failed') {
        throw new Error(`Content Pipeline 任务失败: ${status.error || '未知错误'}`)
      }

      // 等待后继续轮询
      await new Promise(resolve => setTimeout(resolve, this.pollInterval))
    }
  }

  /**
   * 获取任务结果
   */
  private async fetchResults(taskId: string): Promise<Record<string, PipelineContentItem[]>> {
    const response = await this.fetchWithTimeout(
      `${this.baseUrl}/api/v1/tasks/${taskId}/results`,
      { method: 'GET' }
    )

    if (!response.ok) {
      throw new Error(`获取任务结果失败: ${response.status}`)
    }

    return await response.json()
  }

  /**
   * 解析提取的内容，按关键词分组
   */
  private parseExtractedContentByKeyword(
    result: Record<string, PipelineContentItem[]>,
    keywords: string[]
  ): Map<string, ExtractedContent[]> {
    const contentMap = new Map<string, ExtractedContent[]>()

    if (!result) {
      console.log(`      ⚠️ API 未返回结果`)
      return contentMap
    }

    // 遍历每个关键词
    for (const keyword of keywords) {
      const keywordContents: ExtractedContent[] = []

      // 查找匹配的查询结果
      // 结果的 key 是完整查询字符串，如 "Test Game beginner-guide"
      // 需要找到包含该关键词的结果
      for (const [queryKey, items] of Object.entries(result)) {
        if (queryKey.includes(keyword)) {
          if (Array.isArray(items)) {
            for (const item of items) {
              const extractedContent: ExtractedContent = {
                url: item.url || '',
                type: item.source === 'youtube' ? 'youtube' : 'web',
                title: item.title || '',
                content: item.content || '',
                metadata: item.metadata || {}
              }

              // YouTube 内容使用 transcript 字段
              if (extractedContent.type === 'youtube' && item.content) {
                extractedContent.transcript = item.content
                delete extractedContent.content
              }

              keywordContents.push(extractedContent)
            }
          }
          break  // 找到匹配的查询后跳出
        }
      }

      if (keywordContents.length > 0) {
        contentMap.set(keyword, keywordContents)
      }
    }

    return contentMap
  }

  /**
   * 带超时的 fetch
   */
  private async fetchWithTimeout(
    url: string,
    options: RequestInit
  ): Promise<Response> {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), this.timeout)

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal
      })
      return response
    } finally {
      clearTimeout(timeoutId)
    }
  }
}

// 单例实例
let clientInstance: ContentPipelineClient | null = null

/**
 * 获取 Content Pipeline 客户端实例（单例模式）
 */
export function getContentPipelineClient(): ContentPipelineClient {
  if (!clientInstance) {
    clientInstance = new ContentPipelineClient()
  }
  return clientInstance
}
