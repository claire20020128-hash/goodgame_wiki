import type { Metadata } from 'next'

import { WikiDirectory } from '@/components/home/WikiDirectory'
import { getAllGames } from '@/lib/data/games'
import { createMetadata } from '@/lib/site-content'

export const metadata: Metadata = createMetadata(
  'Find Wiki — Browse All Roblox Game Wikis',
  'Search and browse all available Roblox game wikis on GameWiki. Find codes, tier lists, and guides for your favorite games.',
  '/wikis',
)

export const revalidate = 60

export default async function WikisPage() {
  const games = await getAllGames()

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-12 px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <section className="overflow-hidden rounded-[32px] border border-white/10 bg-[radial-gradient(circle_at_top_left,rgba(34,211,238,0.18),transparent_35%),linear-gradient(180deg,rgba(15,23,42,0.96),rgba(2,6,23,0.92))] px-6 py-10 sm:px-8 lg:px-10 lg:py-12">
        <div className="max-w-3xl space-y-5">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-cyan-200/80">
            Find Wiki
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-5xl">
            Browse All Game Wikis
          </h1>
          <p className="max-w-2xl text-base leading-8 text-slate-300">
            Search and explore all available Roblox game wikis. Each wiki
            contains codes, tier lists, guides, and articles.
          </p>
        </div>
      </section>

      <WikiDirectory games={games} />
    </div>
  )
}
