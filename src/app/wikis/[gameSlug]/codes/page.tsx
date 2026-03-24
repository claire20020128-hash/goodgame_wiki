import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowRight, ChevronRight } from 'lucide-react'

import { EmptyState } from '@/components/home/EmptyState'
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
    `${game.title} Codes`,
    `All active redeem codes and rewards for ${game.title}.`,
    `/wikis/${gameSlug}/codes`,
  )
}

export const revalidate = 60

export default async function GameCodesPage({
  params,
}: {
  params: Promise<{ gameSlug: string }>
}) {
  const { gameSlug } = await params
  const game = await getGameBySlug(gameSlug)
  if (!game) notFound()

  const codes = await getArticlesByGame(gameSlug, 'codes')

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <nav className="flex items-center gap-2 text-xs text-slate-400">
        <Link href="/" className="transition hover:text-cyan-200">Home</Link>
        <ChevronRight className="h-3 w-3" />
        <Link href="/wikis" className="transition hover:text-cyan-200">Wikis</Link>
        <ChevronRight className="h-3 w-3" />
        <Link href={`/wikis/${gameSlug}`} className="transition hover:text-cyan-200">{game.title}</Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-white">Codes</span>
      </nav>

      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-white">
          {game.title} Codes
        </h1>
        <p className="mt-2 text-sm text-slate-300">
          All active redeem codes and rewards for {game.title}.
        </p>
      </div>

      {codes.length === 0 ? (
        <EmptyState message={`No codes available yet for ${game.title}.`} />
      ) : (
        <div className="space-y-3">
          {codes.map((article) => (
            <Link
              key={article.id}
              href={`/wikis/${gameSlug}/${article.slug}`}
              className="group flex items-center justify-between gap-4 rounded-[20px] border border-white/10 bg-white/5 px-5 py-4 transition hover:border-cyan-300/40 hover:bg-white/[0.08]"
            >
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-sm font-semibold text-white group-hover:text-cyan-200">
                  {article.title}
                </h3>
                {article.description && (
                  <p className="mt-1 truncate text-xs text-slate-400">{article.description}</p>
                )}
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-cyan-200 transition group-hover:translate-x-1" />
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
