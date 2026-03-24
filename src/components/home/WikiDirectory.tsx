'use client'

import { BadgeCheck, Search } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'

import GameImage from '@/components/GameImage'
import type { Game } from '@/lib/supabase/types'

import { EmptyState } from './EmptyState'

type WikiDirectoryProps = {
  games: Game[]
}

export function WikiDirectory({ games }: WikiDirectoryProps) {
  const [search, setSearch] = useState('')

  const filtered = games.filter((g) =>
    g.title.toLowerCase().includes(search.toLowerCase()),
  )

  if (games.length === 0) {
    return (
      <EmptyState message="No wikis added yet. Games will appear here as they're added." />
    )
  }

  return (
    <div className="space-y-6">
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          placeholder="Search wikis..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-full border border-white/10 bg-white/5 py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-slate-500 focus:border-cyan-300/40 focus:outline-none"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState message="No wikis match your search." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((game) => (
            <Link
              key={game.id}
              href={`/wikis/${game.slug}`}
              className="group overflow-hidden rounded-[24px] border border-white/10 bg-white/5 transition hover:border-cyan-300/40 hover:bg-white/[0.08]"
            >
              {game.image_url ? (
                <div className="relative h-32 w-full overflow-hidden">
                  <GameImage
                    src={game.image_url}
                    alt={game.title}
                    fill
                    className="object-cover transition group-hover:scale-105"
                  />
                </div>
              ) : (
                <div className="flex h-32 items-center justify-center bg-slate-800/50">
                  <span className="text-3xl font-bold text-slate-600">
                    {game.title.charAt(0)}
                  </span>
                </div>
              )}
              <div className="p-4">
                <div className="flex items-center gap-1.5">
                  <h3 className="truncate text-sm font-semibold text-white">
                    {game.title}
                  </h3>
                  {game.is_verified && (
                    <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
                  )}
                </div>
                {game.active_codes > 0 && (
                  <span className="mt-2 inline-block rounded-full bg-green-500/10 px-2 py-0.5 text-[10px] font-medium text-green-400">
                    {game.active_codes} codes
                  </span>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
