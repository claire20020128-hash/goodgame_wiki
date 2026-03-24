import type { Metadata } from 'next'
import { ArrowRight } from 'lucide-react'

import { ContentFeed } from '@/components/home/ContentFeed'
import { FeaturedWikis } from '@/components/home/FeaturedWikis'
import { SiteStats } from '@/components/home/SiteStats'
import { WikiDirectory } from '@/components/home/WikiDirectory'
import { PageSection } from '@/components/site/PageSection'
import { SmartLink } from '@/components/site/SmartLink'
import { getArticlesByContentType, getAggregatedStats, getLatestArticles } from '@/lib/data/articles'
import { getAllGames, getFeaturedGames } from '@/lib/data/games'
import { createMetadata, directoryItems, primaryNavigation } from '@/lib/site-content'

export const metadata: Metadata = createMetadata(
  'GameWiki — Your Roblox Game Wiki Hub',
  'Codes, tier lists, guides, and articles for your favorite Roblox games — all in one place.',
  '/',
)

export const revalidate = 60

export default async function HomePage() {
  const [stats, featuredGames, latestCodes, latestArticles, latestGuides, allGames] =
    await Promise.all([
      getAggregatedStats(),
      getFeaturedGames(),
      getArticlesByContentType('codes', 6),
      getLatestArticles(6),
      getArticlesByContentType('guide', 6),
      getAllGames(),
    ])

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-14 px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      {/* Hero Section */}
      <section className="grid gap-8 overflow-hidden rounded-[36px] border border-white/10 bg-[radial-gradient(circle_at_top_left,rgba(34,211,238,0.16),transparent_34%),radial-gradient(circle_at_85%_15%,rgba(251,191,36,0.14),transparent_18%),linear-gradient(180deg,rgba(15,23,42,0.96),rgba(2,6,23,0.92))] px-6 py-10 sm:px-8 lg:grid-cols-[1.2fr_0.8fr] lg:px-10 lg:py-12">
        <div className="space-y-6">
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-cyan-200/80">
              Roblox Game Wiki Hub
            </p>
            <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Your go-to source for Roblox game wikis
            </h1>
            <p className="max-w-2xl text-base leading-8 text-slate-300">
              Find codes, tier lists, guides, and articles for your favorite
              Roblox games. Everything organized in one place.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            {primaryNavigation.slice(1).map((item) => (
              <SmartLink
                key={item.href}
                href={item.href}
                className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-slate-100 transition hover:border-cyan-300/40 hover:bg-cyan-300/10"
              >
                {item.label}
              </SmartLink>
            ))}
          </div>
        </div>

        <SiteStats
          totalWikis={stats.totalWikis}
          totalCodes={stats.totalCodes}
          totalGuides={stats.totalGuides}
          totalArticles={stats.totalArticles}
        />
      </section>

      {/* Featured Wikis */}
      <PageSection
        eyebrow="Featured"
        title="Featured Wikis"
        description="Hand-picked game wikis with the most active content and communities."
      >
        <FeaturedWikis games={featuredGames} />
      </PageSection>

      {/* Latest Codes */}
      <PageSection
        eyebrow="Codes"
        title="Latest Codes"
        description="Recently updated redeem codes across all supported games."
      >
        <ContentFeed
          articles={latestCodes}
          emptyMessage="No codes available yet."
          view="rows"
        />
      </PageSection>

      {/* Recent Content Updates */}
      <PageSection
        eyebrow="Updates"
        title="Recent Content Updates"
        description="The latest articles and guides added across all game wikis."
      >
        <ContentFeed
          articles={latestArticles}
          emptyMessage="No content yet. Stay tuned!"
          view="rows"
        />
      </PageSection>

      {/* Latest Guides */}
      <PageSection
        eyebrow="Guides"
        title="Latest Guides"
        description="Fresh walkthroughs, strategies, and tutorials for Roblox games."
      >
        <ContentFeed
          articles={latestGuides}
          emptyMessage="No guides available yet."
          view="cards"
        />
      </PageSection>

      {/* All Wikis Directory */}
      <PageSection
        eyebrow="Directory"
        title="All Wikis"
        description="Browse all game wikis available on GameWiki."
      >
        <WikiDirectory games={allGames} />
      </PageSection>

      {/* Quick Directory */}
      <PageSection
        eyebrow="Navigate"
        title="Explore by Category"
        description="Jump directly to the content type you're looking for."
      >
        <div className="grid gap-4 lg:grid-cols-2">
          {directoryItems.map((item) => (
            <SmartLink
              key={item.href}
              href={item.href}
              className="group flex items-center justify-between gap-4 rounded-[28px] border border-white/10 bg-white/5 px-6 py-5 transition hover:border-cyan-300/40 hover:bg-white/[0.08]"
            >
              <div className="space-y-2">
                <p className="text-xs uppercase tracking-[0.28em] text-slate-400">
                  {item.meta}
                </p>
                <h3 className="text-xl font-semibold text-white">
                  {item.title}
                </h3>
                <p className="text-sm leading-7 text-slate-300">
                  {item.description}
                </p>
              </div>
              <ArrowRight className="h-5 w-5 shrink-0 text-cyan-200 transition group-hover:translate-x-1" />
            </SmartLink>
          ))}
        </div>
      </PageSection>
    </div>
  )
}
