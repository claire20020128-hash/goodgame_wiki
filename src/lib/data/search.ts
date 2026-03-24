import { supabaseServer } from '@/lib/supabase/server'
import type { Article, Game } from '@/lib/supabase/types'

export async function searchAll(
  query: string,
): Promise<{ games: Game[]; articles: (Article & { game: Game })[] }> {
  if (!query.trim()) {
    return { games: [], articles: [] }
  }

  const searchTerm = `%${query.trim()}%`

  const [gamesResult, articlesResult] = await Promise.all([
    supabaseServer
      .from('games')
      .select('*')
      .ilike('title', searchTerm)
      .limit(10),
    supabaseServer
      .from('articles')
      .select('*, game:games(*)')
      .or(`title.ilike.${searchTerm},description.ilike.${searchTerm}`)
      .limit(20),
  ])

  const games = gamesResult.data ?? []
  const articles = (articlesResult.data ?? []).map((item) => ({
    ...item,
    game: item.game as unknown as Game,
  }))

  return { games, articles }
}
