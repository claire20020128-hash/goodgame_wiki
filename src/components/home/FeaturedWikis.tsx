import { BadgeCheck } from 'lucide-react'
import Link from 'next/link'

import GameImage from '@/components/GameImage'
import type { Game } from '@/lib/supabase/types'

import { EmptyState } from './EmptyState'

type FeaturedWikisProps = {
  games: Game[]
}

export function FeaturedWikis({ games }: FeaturedWikisProps) {
  if (games.length === 0) {
    return <EmptyState message="No featured wikis yet. Check back soon!" />
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {games.map((game) => (
        <Link
          key={game.id}
          href={`/wikis/${game.slug}`}
          className="group overflow-hidden rounded-[28px] border border-white/10 bg-white/5 transition hover:border-cyan-300/40 hover:bg-white/[0.08]"
        >
          {game.image_url && (
            <div className="relative h-40 w-full overflow-hidden">
              <GameImage
                src={game.image_url}
                alt={game.title}
                fill
                className="object-cover transition group-hover:scale-105"
              />
            </div>
          )}
          <div className="space-y-2 p-5">
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-semibold text-white">
                {game.title}
              </h3>
              {game.is_verified && (
                <BadgeCheck className="h-4 w-4 text-cyan-400" />
              )}
            </div>
            {game.description && (
              <p className="line-clamp-2 text-sm text-slate-300">
                {game.description}
              </p>
            )}
            {game.active_codes > 0 && (
              <span className="inline-block rounded-full bg-green-500/10 px-2.5 py-0.5 text-xs font-medium text-green-400">
                {game.active_codes} active codes
              </span>
            )}
          </div>
        </Link>
      ))}
    </div>
  )
}
