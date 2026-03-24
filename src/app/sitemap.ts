import type { MetadataRoute } from 'next'

import { siteUrl, staticPagePaths } from '@/lib/site-content'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPages: MetadataRoute.Sitemap = staticPagePaths.map((path, index) => ({
    url: `${siteUrl}${path}`,
    lastModified: new Date(),
    changeFrequency: path === '/' ? 'daily' : 'weekly',
    priority: index === 0 ? 1 : 0.7,
  }))

  const hasSupabaseConfig =
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    Boolean(
      process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    )

  if (!hasSupabaseConfig) {
    return staticPages
  }

  try {
    const { supabaseServer } = await import('@/lib/supabase/server')

    const { data: games } = await supabaseServer
      .from('games')
      .select('slug, updated_at')
      .order('updated_at', { ascending: false })

    const { data: articles } = await supabaseServer
      .from('articles')
      .select('slug, updated_at, games!inner(slug)')
      .order('updated_at', { ascending: false })

    type ArticleWithGame = {
      slug: string
      updated_at: string
      games: { slug: string } | null
    }

    const gamePages: MetadataRoute.Sitemap = []
    for (const game of games ?? []) {
      // Game hub page
      gamePages.push({
        url: `${siteUrl}/wikis/${game.slug}`,
        lastModified: new Date(game.updated_at),
        changeFrequency: 'weekly',
        priority: 0.8,
      })
      // Game sub-pages
      for (const subPage of ['codes', 'tier-list', 'guides']) {
        gamePages.push({
          url: `${siteUrl}/wikis/${game.slug}/${subPage}`,
          lastModified: new Date(game.updated_at),
          changeFrequency: 'weekly',
          priority: 0.7,
        })
      }
    }

    const articlePages: MetadataRoute.Sitemap =
      (articles as ArticleWithGame[] | null)?.map((article) => ({
        url: `${siteUrl}/wikis/${article.games?.slug}/${article.slug}`,
        lastModified: new Date(article.updated_at),
        changeFrequency: 'weekly',
        priority: 0.6,
      })) || []

    return [...staticPages, ...gamePages, ...articlePages]
  } catch {
    return staticPages
  }
}
