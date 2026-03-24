import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowRight, BadgeCheck, ChevronRight, ExternalLink } from 'lucide-react'

import { EmptyState } from '@/components/home/EmptyState'
import GameImage from '@/components/GameImage'
import { getArticlesByGame } from '@/lib/data/articles'
import { getGameBySlug } from '@/lib/data/games'
import { createMetadata } from '@/lib/site-content'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ gameSlug: string }>
}): Promise<Metadata> {
  const { gameSlug } = await params
  const game = await getGameBySlug(gameSlug)
  if (!game) return {}

  return createMetadata(
    `${game.title} Wiki`,
    game.description || `Codes, tier lists, guides, and articles for ${game.title}.`,
    `/wikis/${gameSlug}`,
  )
}

export const revalidate = 60

export default async function GameHubPage({
  params,
}: {
  params: Promise<{ gameSlug: string }>
}) {
  const { gameSlug } = await params
  const game = await getGameBySlug(gameSlug)
  if (!game) notFound()

  const allArticles = await getArticlesByGame(gameSlug)
  const codes = allArticles.filter((a) => a.content_type === 'codes')
  const tierLists = allArticles.filter((a) => a.content_type === 'tier-list')
  const guides = allArticles.filter((a) => a.content_type === 'guide')
  const articles = allArticles.filter((a) => a.content_type === 'article')

  const sections = [
    { title: 'Codes', items: codes, href: `/wikis/${gameSlug}/codes`, badge: 'codes' },
    { title: 'Tier Lists', items: tierLists, href: `/wikis/${gameSlug}/tier-list`, badge: 'tier-list' },
    { title: 'Guides', items: guides, href: `/wikis/${gameSlug}/guides`, badge: 'guide' },
    { title: 'Articles', items: articles, href: `/wikis/${gameSlug}`, badge: 'article' },
  ]

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-12 px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-slate-400">
        <Link href="/" className="transition hover:text-cyan-200">Home</Link>
        <ChevronRight className="h-3 w-3" />
        <Link href="/wikis" className="transition hover:text-cyan-200">Wikis</Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-white">{game.title}</span>
      </nav>

      {/* Game Header */}
      <section className="overflow-hidden rounded-[36px] border border-white/10 bg-[radial-gradient(circle_at_top_left,rgba(34,211,238,0.16),transparent_34%),linear-gradient(180deg,rgba(15,23,42,0.96),rgba(2,6,23,0.92))]">
        <div className="flex flex-col gap-6 p-6 sm:p-8 lg:flex-row lg:items-center lg:gap-10 lg:p-10">
          {game.image_url ? (
            <div className="relative h-48 w-full shrink-0 overflow-hidden rounded-[24px] lg:h-56 lg:w-72">
              <GameImage
                src={game.image_url}
                alt={game.title}
                fill
                className="object-cover"
              />
            </div>
          ) : (
            <div className="flex h-48 w-full shrink-0 items-center justify-center rounded-[24px] bg-slate-800/50 lg:h-56 lg:w-72">
              <span className="text-5xl font-bold text-slate-600">{game.title.charAt(0)}</span>
            </div>
          )}

          <div className="flex-1 space-y-4">
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                {game.title}
              </h1>
              {game.is_verified && (
                <BadgeCheck className="h-6 w-6 text-cyan-400" />
              )}
            </div>

            {game.description && (
              <p className="max-w-2xl text-base leading-8 text-slate-300">
                {game.description}
              </p>
            )}

            <div className="flex flex-wrap gap-3">
              {game.roblox_game_url && (
                <a
                  href={game.roblox_game_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-cyan-300"
                >
                  Play on Roblox
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
              {game.active_codes > 0 && (
                <span className="inline-flex items-center rounded-full bg-green-500/10 px-4 py-2.5 text-sm font-medium text-green-400">
                  {game.active_codes} active codes
                </span>
              )}
              {game.category && (
                <span className="inline-flex items-center rounded-full bg-white/10 px-4 py-2.5 text-sm text-slate-300">
                  {game.category}
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Content Sections */}
      {sections.map((section) => (
        <section key={section.title} className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-white">{section.title}</h2>
            {section.items.length > 0 && (
              <Link
                href={section.href}
                className="flex items-center gap-1 text-sm text-cyan-200 transition hover:text-cyan-100"
              >
                View All <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>

          {section.items.length === 0 ? (
            <EmptyState message={`No ${section.title.toLowerCase()} yet for ${game.title}.`} />
          ) : (
            <div className="space-y-2">
              {section.items.slice(0, 5).map((item) => (
                <Link
                  key={item.id}
                  href={`/wikis/${gameSlug}/${item.slug}`}
                  className="group flex items-center justify-between gap-4 rounded-[20px] border border-white/10 bg-white/5 px-5 py-4 transition hover:border-cyan-300/40 hover:bg-white/[0.08]"
                >
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-semibold text-white group-hover:text-cyan-200">
                      {item.title}
                    </h3>
                    {item.description && (
                      <p className="mt-1 truncate text-xs text-slate-400">
                        {item.description}
                      </p>
                    )}
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-cyan-200 transition group-hover:translate-x-1" />
                </Link>
              ))}
            </div>
          )}
        </section>
      ))}
    </div>
  )
}
