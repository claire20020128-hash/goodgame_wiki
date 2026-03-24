import { ArrowRight } from 'lucide-react'
import Link from 'next/link'

import type { ArticleWithGame } from '@/lib/data/articles'

import { EmptyState } from './EmptyState'

type ContentFeedProps = {
  articles: ArticleWithGame[]
  emptyMessage: string
  view?: 'cards' | 'rows'
}

const contentTypeBadgeColors: Record<string, string> = {
  codes: 'bg-green-500/10 text-green-400',
  'tier-list': 'bg-purple-500/10 text-purple-400',
  guide: 'bg-blue-500/10 text-blue-400',
  article: 'bg-amber-500/10 text-amber-400',
}

export function ContentFeed({
  articles,
  emptyMessage,
  view = 'cards',
}: ContentFeedProps) {
  if (articles.length === 0) {
    return <EmptyState message={emptyMessage} />
  }

  if (view === 'rows') {
    return (
      <div className="space-y-3">
        {articles.map((article) => (
          <Link
            key={article.id}
            href={`/wikis/${article.game.slug}/${article.slug}`}
            className="group flex items-center justify-between gap-4 rounded-[20px] border border-white/10 bg-white/5 px-5 py-4 transition hover:border-cyan-300/40 hover:bg-white/[0.08]"
          >
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium text-slate-300">
                  {article.game.title}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${contentTypeBadgeColors[article.content_type] || contentTypeBadgeColors.article}`}
                >
                  {article.content_type}
                </span>
              </div>
              <h3 className="truncate text-sm font-semibold text-white">
                {article.title}
              </h3>
              {article.description && (
                <p className="truncate text-xs text-slate-400">
                  {article.description}
                </p>
              )}
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-cyan-200 transition group-hover:translate-x-1" />
          </Link>
        ))}
      </div>
    )
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {articles.map((article) => (
        <Link
          key={article.id}
          href={`/wikis/${article.game.slug}/${article.slug}`}
          className="group rounded-[28px] border border-white/10 bg-white/5 p-5 transition hover:border-cyan-300/40 hover:bg-white/[0.08]"
        >
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium text-slate-300">
                {article.game.title}
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${contentTypeBadgeColors[article.content_type] || contentTypeBadgeColors.article}`}
              >
                {article.content_type}
              </span>
            </div>
            <h3 className="text-sm font-semibold text-white group-hover:text-cyan-200">
              {article.title}
            </h3>
            {article.description && (
              <p className="line-clamp-2 text-xs text-slate-400">
                {article.description}
              </p>
            )}
            <p className="text-xs text-slate-500">
              {new Date(article.created_at).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
            </p>
          </div>
        </Link>
      ))}
    </div>
  )
}
