import { supabaseServer } from '@/lib/supabase/server'
import type { Article, Game } from '@/lib/supabase/types'

export type ArticleWithGame = Article & { game: Game }

export async function getArticlesByContentType(
  type: string,
  limit?: number,
): Promise<ArticleWithGame[]> {
  let query = supabaseServer
    .from('articles')
    .select('*, game:games(*)')
    .eq('content_type', type)
    .order('created_at', { ascending: false })

  if (limit) {
    query = query.limit(limit)
  }

  const { data, error } = await query

  if (error) {
    console.error(`Error fetching ${type} articles:`, error)
    return []
  }

  return (data ?? []).map((item) => ({
    ...item,
    game: item.game as unknown as Game,
  }))
}

export async function getArticlesByGame(
  gameSlug: string,
  contentType?: string,
): Promise<Article[]> {
  const { data: game } = await supabaseServer
    .from('games')
    .select('id')
    .eq('slug', gameSlug)
    .single()

  if (!game) return []

  let query = supabaseServer
    .from('articles')
    .select('*')
    .eq('game_id', game.id)
    .order('priority', { ascending: false })
    .order('created_at', { ascending: false })

  if (contentType) {
    query = query.eq('content_type', contentType)
  }

  const { data, error } = await query

  if (error) {
    console.error('Error fetching game articles:', error)
    return []
  }

  return data ?? []
}

export async function getLatestArticles(
  limit: number,
): Promise<ArticleWithGame[]> {
  const { data, error } = await supabaseServer
    .from('articles')
    .select('*, game:games(*)')
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) {
    console.error('Error fetching latest articles:', error)
    return []
  }

  return (data ?? []).map((item) => ({
    ...item,
    game: item.game as unknown as Game,
  }))
}

export async function getArticleByGameAndSlug(
  gameSlug: string,
  articleSlug: string,
): Promise<(Article & { game: Game }) | null> {
  const { data: game } = await supabaseServer
    .from('games')
    .select('*')
    .eq('slug', gameSlug)
    .single()

  if (!game) return null

  const { data: article } = await supabaseServer
    .from('articles')
    .select('*')
    .eq('game_id', game.id)
    .eq('slug', articleSlug)
    .single()

  if (!article) return null

  return { ...article, game }
}

export async function getRelatedArticles(
  gameId: string,
  excludeId: string,
  limit = 5,
): Promise<Article[]> {
  const { data, error } = await supabaseServer
    .from('articles')
    .select('*')
    .eq('game_id', gameId)
    .neq('id', excludeId)
    .limit(limit)

  if (error) return []
  return data ?? []
}

export async function getAggregatedStats(): Promise<{
  totalWikis: number
  totalArticles: number
  totalCodes: number
  totalGuides: number
}> {
  const [wikiCount, articleCount, codeCount, guideCount] = await Promise.all([
    supabaseServer
      .from('games')
      .select('*', { count: 'exact', head: true })
      .then(({ count }) => count ?? 0),
    supabaseServer
      .from('articles')
      .select('*', { count: 'exact', head: true })
      .then(({ count }) => count ?? 0),
    supabaseServer
      .from('articles')
      .select('*', { count: 'exact', head: true })
      .eq('content_type', 'codes')
      .then(({ count }) => count ?? 0),
    supabaseServer
      .from('articles')
      .select('*', { count: 'exact', head: true })
      .eq('content_type', 'guide')
      .then(({ count }) => count ?? 0),
  ])

  return {
    totalWikis: wikiCount,
    totalArticles: articleCount,
    totalCodes: codeCount,
    totalGuides: guideCount,
  }
}
