import type { Metadata } from 'next'

import { ContentFeed } from '@/components/home/ContentFeed'
import { PageSection } from '@/components/site/PageSection'
import { getArticlesByContentType } from '@/lib/data/articles'
import { createMetadata } from '@/lib/site-content'

export const metadata: Metadata = createMetadata(
  'Roblox Game Guides',
  'Beginner tutorials, advanced strategies, farming routes, and event walkthroughs for Roblox games.',
  '/guides',
)

export const revalidate = 60

export default async function GuidesPage() {
  const guides = await getArticlesByContentType('guide')

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-12 px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <section className="overflow-hidden rounded-[32px] border border-white/10 bg-[radial-gradient(circle_at_top_left,rgba(34,211,238,0.18),transparent_35%),linear-gradient(180deg,rgba(15,23,42,0.96),rgba(2,6,23,0.92))] px-6 py-10 sm:px-8 lg:px-10 lg:py-12">
        <div className="max-w-3xl space-y-5">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-cyan-200/80">
            Guides
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-5xl">
            Roblox Game Guides
          </h1>
          <p className="max-w-2xl text-base leading-8 text-slate-300">
            Beginner tutorials, advanced strategies, farming routes, and event
            walkthroughs for Roblox games.
          </p>
        </div>
      </section>

      <PageSection
        eyebrow="All Guides"
        title="Browse Guides"
        description="Walkthroughs and strategies organized by game."
      >
        <ContentFeed
          articles={guides}
          emptyMessage="No guides available yet. Check back soon!"
          view="cards"
        />
      </PageSection>
    </div>
  )
}
