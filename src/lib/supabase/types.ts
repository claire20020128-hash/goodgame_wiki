export interface Game {
  id: string
  slug: string
  title: string
  description: string | null
  image_url: string | null
  website_url: string | null
  discord_url: string | null
  rating: number
  category: string | null
  is_verified: boolean
  is_featured: boolean
  roblox_game_url: string | null
  active_codes: number
  tags: string[]
  created_at: string
  updated_at: string
}

export type ContentType = 'codes' | 'tier-list' | 'guide' | 'article'

export interface Article {
  id: string
  game_id: string
  slug: string
  title: string
  description: string | null
  content: string
  category: string | null
  content_type: ContentType
  image_url: string | null
  priority: number
  keywords: string[]
  created_at: string
  updated_at: string
}

export interface GameWithArticles extends Game {
  articles?: Article[]
}

export interface BatchGameInput {
  slug: string
  title: string
  description?: string
  image_url?: string
  website_url?: string
  discord_url?: string
  rating?: number
  category?: string
  keywords?: string[]
  articles?: BatchArticleInput[]
}

export interface BatchArticleInput {
  slug: string
  title: string
  description?: string
  content: string
  category?: string
  priority?: number
  keywords?: string[]
}

export interface BatchImportData {
  games: BatchGameInput[]
}

export interface KeywordWithStatus {
  keyword: string
  status: 'new' | 'exists' | 'checking'
  existingArticle?: Article
}

export interface EditableGameWithKeywordStatus extends BatchGameInput {
  keywordsWithStatus: KeywordWithStatus[]
}

// 提取的内容
export interface ExtractedContent {
  url: string
  type: 'youtube' | 'web'
  title: string
  content?: string      // Web 内容
  transcript?: string   // YouTube 字幕
  metadata?: {
    duration?: string
    author?: string
    publishDate?: string
    [key: string]: string | number | boolean | undefined
  }
  error?: string
}

// Content Pipeline API 响应
export interface ContentPipelineResponse {
  task_id: string
  status: 'pending' | 'running' | 'completed' | 'failed'
  progress?: number
  result?: Record<string, ExtractedContent[]>
  error?: string
}

// 图片上传相关类型
export interface UploadedFile {
  file: File
  url: string  // Supabase Storage 公开 URL
  path: string // Storage 中的路径
  uploadedAt: number
}

// 扩展游戏数据类型，支持文件上传
export interface EditableGameWithUpload extends EditableGameWithKeywordStatus {
  uploadedFile?: UploadedFile
}

// 批量任务相关类型
export interface BatchTaskProgress {
  current: number
  total: number
  message?: string
}

export interface BatchTaskResult {
  games: Array<{
    slug: string
    title: string
    success: boolean
    gameId?: string
    articlesCreated?: number
    error?: string
  }>
  summary: {
    total: number
    successful: number
    failed: number
  }
}

export interface BatchTask {
  id: string
  status: 'pending' | 'processing' | 'completed' | 'failed'
  type: string
  input_data: {
    games: EditableGameWithKeywordStatus[]
  }
  progress?: BatchTaskProgress
  result?: BatchTaskResult
  error?: string
  created_at: string
  updated_at: string
  completed_at?: string
}
