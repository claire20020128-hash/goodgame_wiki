import * as fs from 'fs'
import * as path from 'path'
import type { ExtractedContent } from '@/lib/supabase/types'

interface GameInfo {
  title: string
  description?: string
  category?: string
  keywords?: string[]
}

interface ArticlePromptInput {
  gameInfo: GameInfo
  keyword: string
  additionalContext?: string
  extractedContent?: ExtractedContent[]
}

/**
 * 从 YouTube URL 提取视频 ID
 */
function extractYoutubeId(url: string): string {
  const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\s]+)/)
  return match ? match[1] : ''
}

/**
 * 格式化提取的内容为 Markdown
 */
function formatExtractedContent(contents: ExtractedContent[]): string {
  if (!contents || contents.length === 0) {
    return ''
  }

  let formatted = '\n\n## Reference Content\n\n'
  formatted += 'The following content was extracted from YouTube videos and web articles:\n\n'

  for (let i = 0; i < contents.length; i++) {
    const content = contents[i]
    formatted += `### Source ${i + 1}: ${content.title}\n\n`
    formatted += `- **Type**: ${content.type === 'youtube' ? 'YouTube Video' : 'Web Article'}\n`
    formatted += `- **URL**: ${content.url}\n`

    // 添加元数据
    if (content.metadata) {
      if (content.metadata.duration) {
        formatted += `- **Duration**: ${content.metadata.duration}\n`
      }
      if (content.metadata.author) {
        formatted += `- **Author**: ${content.metadata.author}\n`
      }
      if (content.metadata.publishDate) {
        formatted += `- **Published**: ${content.metadata.publishDate}\n`
      }
    }

    formatted += '\n**Content**:\n\n'

    // 获取内容文本
    const contentText = content.type === 'youtube' ? content.transcript : content.content
    if (contentText) {
      // 智能截断：最多 3000 字符
      const truncated = contentText.length > 3000
        ? contentText.substring(0, 3000) + '\n\n[Content truncated...]'
        : contentText

      formatted += truncated + '\n\n'
    } else {
      formatted += '[No content available]\n\n'
    }

    formatted += '---\n\n'
  }

  // 🆕 新增：提取 YouTube 视频列表（放在文章最后的 Content Guidelines 部分）
  const youtubeVideos = contents.filter(c => c.type === 'youtube')
  if (youtubeVideos.length > 0) {
    formatted += '\n## Available YouTube Videos for Embedding\n\n'
    formatted += 'Select 1-2 videos that are highly relevant to the article topic:\n\n'

    for (const video of youtubeVideos) {
      // 从 URL 提取视频 ID
      const videoId = extractYoutubeId(video.url)
      formatted += `- ID: ${videoId} | Title: ${video.title}`
      if (video.metadata?.duration) {
        formatted += ` | Duration: ${video.metadata.duration}`
      }
      formatted += '\n'
    }

    formatted += '\n'
  }

  return formatted
}

/**
 * 构建文章生成的prompt
 * 使用简化的prompt模板
 */
export function buildArticlePrompt(input: ArticlePromptInput): string {
  // 读取prompt模板
  const templatePath = path.join(process.cwd(), 'src/lib/prompts/article-generation-prompt.txt')
  const template = fs.readFileSync(templatePath, 'utf-8')

  // 获取当前日期
  const currentDate = new Date().toISOString().split('T')[0]

  // 格式化提取的内容
  let extractedContentText = ''
  if (input.extractedContent && input.extractedContent.length > 0) {
    extractedContentText = formatExtractedContent(input.extractedContent)
  } else {
    extractedContentText = '\n[No reference content available]\n'
  }

  // 替换模板变量
  const prompt = template
    .replace('{game_title}', input.gameInfo.title)
    .replace('{game_description}', input.gameInfo.description || 'A popular game')
    .replace('{keyword}', input.keyword)
    .replace('{current_date}', currentDate)
    .replace('{extracted_content}', extractedContentText)

  return prompt
}
