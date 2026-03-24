import type { Metadata } from 'next'

import { ContentFeed } from '@/components/home/ContentFeed'
import { PageSection } from '@/components/site/PageSection'
import { getArticlesByContentType } from '@/lib/data/articles'
import { createMetadata } from '@/lib/site-content'

export const metadata: Metadata = createMetadata(
  'Roblox Game Tier Lists',
  'Character, weapon, and team rankings organized by SS/S/A/B/C tiers for Roblox games.',
  '/tier-list',
)

export const revalidate = 60

export default async function TierListPage() {
  const tierLists = await getArticlesByContentType('tier-list')

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-12 px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <section className="overflow-hidden rounded-[32px] border border-white/10 bg-[radial-gradient(circle_at_top_left,rgba(34,211,238,0.18),transparent_35%),linear-gradient(180deg,rgba(15,23,42,0.96),rgba(2,6,23,0.92))] px-6 py-10 sm:px-8 lg:px-10 lg:py-12">
        <div className="max-w-3xl space-y-5">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-cyan-200/80">
            Tier List
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-5xl">
            Roblox Game Tier Lists
          </h1>
          <p className="max-w-2xl text-base leading-8 text-slate-300">
            Character, weapon, and team rankings organized by SS/S/A/B/C tiers
            for your favorite Roblox games.
          </p>
        </div>
      </section>

      <PageSection
        eyebrow="Rankings"
        title="All Tier Lists"
        description="Browse tier lists and rankings across all supported games."
      >
        <ContentFeed
          articles={tierLists}
          emptyMessage="No tier lists available yet. Check back soon!"
          view="cards"
        />
      </PageSection>
    </div>
  )
}
