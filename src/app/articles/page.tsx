import type { Metadata } from 'next'

import { ContentFeed } from '@/components/home/ContentFeed'
import { PageSection } from '@/components/site/PageSection'
import { getLatestArticles } from '@/lib/data/articles'
import { createMetadata } from '@/lib/site-content'

export const metadata: Metadata = createMetadata(
  'Roblox Game Articles',
  'Patch notes, update summaries, community highlights, and in-depth analysis for Roblox games.',
  '/articles',
)

export const revalidate = 60

export default async function ArticlesPage() {
  const articles = await getLatestArticles(50)

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-12 px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <section className="overflow-hidden rounded-[32px] border border-white/10 bg-[radial-gradient(circle_at_top_left,rgba(34,211,238,0.18),transparent_35%),linear-gradient(180deg,rgba(15,23,42,0.96),rgba(2,6,23,0.92))] px-6 py-10 sm:px-8 lg:px-10 lg:py-12">
        <div className="max-w-3xl space-y-5">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-cyan-200/80">
            Articles
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-5xl">
            Roblox Game Articles
          </h1>
          <p className="max-w-2xl text-base leading-8 text-slate-300">
            Patch notes, update summaries, community highlights, and in-depth
            analysis for Roblox games.
          </p>
        </div>
      </section>

      <PageSection
        eyebrow="All Content"
        title="All Articles"
        description="Browse all articles, codes, tier lists, and guides across every game."
      >
        <ContentFeed
          articles={articles}
          emptyMessage="No articles available yet. Check back soon!"
          view="cards"
        />
      </PageSection>
    </div>
  )
}
