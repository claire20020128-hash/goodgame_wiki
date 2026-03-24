import type { Article } from '@/lib/supabase/types'
import { supabaseServer } from '@/lib/supabase/server'

// 去重同一数组内的关键词
export function deduplicateKeywords(keywords: string[]): string[] {
  return Array.from(new Set(keywords.map(k => k.trim().toLowerCase())))
}

// 过滤掉已存在于数据库的关键词
// 注意：一篇文章只对应一个关键词，所以这里是过滤文章关键词
export function filterExistingKeywords(
  newKeywords: string[],
  existingKeywords: string[]
): {
  filtered: string[]
  removed: string[]
} {
  const existingSet = new Set(existingKeywords.map(k => k.toLowerCase()))
  const filtered: string[] = []
  const removed: string[] = []

  newKeywords.forEach(keyword => {
    if (existingSet.has(keyword.toLowerCase())) {
      removed.push(keyword)
    } else {
      filtered.push(keyword)
    }
  })

  return { filtered, removed }
}

// 从文章数组中提取关键词列表（每篇文章只有一个关键词）
export function extractArticleKeywords(articles: Article[]): string[] {
  return articles.map(article => article.keywords[0]).filter(Boolean)
}

// 从游戏的文章中获取所有关键词（用于替代 game.keywords）
export async function getGameKeywordsFromArticles(gameId: string): Promise<string[]> {
  const { data: articles } = await supabaseServer
    .from('articles')
    .select('keywords')
    .eq('game_id', gameId)

  if (!articles || articles.length === 0) {
    return []
  }

  return extractArticleKeywords(articles as Article[])
}
