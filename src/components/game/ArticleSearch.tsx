'use client'

import { useState } from 'react'
import Link from 'next/link'
import type { Article } from '@/lib/supabase/types'

export function ArticleSearch({
  articles,
  gameSlug
}: {
  articles: Article[]
  gameSlug: string
}) {
  const [query, setQuery] = useState('')
  const [sortBy, setSortBy] = useState<'priority' | 'title' | 'date'>('priority')

  // 搜索和排序逻辑
  const filteredArticles = articles
    .filter(article =>
      article.title.toLowerCase().includes(query.toLowerCase()) ||
      article.description?.toLowerCase().includes(query.toLowerCase())
    )
    .sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title)
      if (sortBy === 'date') return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      return a.priority - b.priority
    })

  return (
    <>
      {/* 搜索和过滤栏 */}
      <section className="sticky top-0 z-30 backdrop-blur-xl border-y border-cyan-500/20 py-6 mb-12 relative">
        {/* 背景效果 */}
        <div className="absolute inset-0 bg-black/60" />
        <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/5 via-transparent to-fuchsia-500/5" />

        <div className="container mx-auto px-4 relative">
          <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
            {/* 搜索框 */}
            <div className="relative w-full md:max-w-xl group">
              {/* 终端提示符 */}
              <div className="absolute left-4 top-1/2 -translate-y-1/2 flex items-center gap-2 pointer-events-none">
                <span className="text-cyan-400 font-mono text-sm">$</span>
                <svg
                  className="w-4 h-4 text-cyan-400/60"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>

              {/* 输入框 */}
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="search --query='article title'"
                className="w-full pl-16 pr-4 py-3.5 bg-black/40 border border-cyan-500/30 rounded-sm
                         focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 outline-none
                         transition-all font-mono text-sm text-gray-200 placeholder:text-gray-600
                         group-hover:border-cyan-500/50"
              />

              {/* 光晕效果 */}
              <div className="absolute inset-0 bg-cyan-500/5 rounded-sm opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
            </div>

            {/* 排序控制 */}
            <div className="flex items-center gap-3 shrink-0">
              <span className="text-xs font-mono text-gray-500 uppercase tracking-wider">
                --sort=
              </span>
              <div className="relative">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'priority' | 'title' | 'date')}
                  className="appearance-none pl-4 pr-10 py-3 bg-black/40 border border-fuchsia-500/30 rounded-sm
                           text-xs font-mono font-bold text-fuchsia-400 cursor-pointer outline-none
                           hover:border-fuchsia-500/50 focus:border-fuchsia-500 focus:ring-2 focus:ring-fuchsia-500/20
                           transition-all"
                >
                  <option value="priority">priority</option>
                  <option value="title">alphabetical</option>
                  <option value="date">recent</option>
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                  <svg className="w-4 h-4 text-fuchsia-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>
            </div>
          </div>

          {/* 结果计数 */}
          {query && (
            <div className="mt-4 flex items-center gap-2 text-xs font-mono text-cyan-400">
              <div className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-pulse" />
              <span>Found {filteredArticles.length} result{filteredArticles.length !== 1 ? 's' : ''}</span>
            </div>
          )}
        </div>
      </section>

      {/* 文章网格 */}
      <section className="container mx-auto px-4">
        {filteredArticles.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredArticles.map((article, index) => (
              <Link
                key={article.id}
                href={`/${gameSlug}/${article.slug}`}
                className="article-card group relative"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                {/* 卡片背景 */}
                <div className="absolute inset-0 bg-gradient-to-br from-black/80 to-black/60 backdrop-blur-sm border border-cyan-500/20 rounded-sm transition-all duration-300 group-hover:border-cyan-500/60" />

                {/* 悬停光晕 */}
                <div className="absolute -inset-0.5 bg-gradient-to-br from-cyan-500/0 to-fuchsia-500/0 rounded-sm opacity-0 group-hover:opacity-20 blur transition-opacity duration-300" />

                {/* 内容 */}
                <div className="relative p-6 flex flex-col h-full">
                  {/* 文章编号 */}
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-mono text-cyan-400/60">
                      #{String(index + 1).padStart(3, '0')}
                    </span>
                    {article.category && (
                      <span className="text-[9px] font-mono px-2 py-1 bg-fuchsia-500/10 border border-fuchsia-500/30 rounded text-fuchsia-400 uppercase tracking-wider">
                        {article.category}
                      </span>
                    )}
                  </div>

                  {/* 标题 */}
                  <h2 className="text-lg font-bold mb-3 text-gray-100 group-hover:text-cyan-400 transition-colors duration-300 leading-tight">
                    {article.title}
                  </h2>

                  {/* 描述 */}
                  {article.description && (
                    <p className="text-xs text-gray-400 leading-relaxed line-clamp-3 mb-6 flex-grow font-light">
                      {article.description}
                    </p>
                  )}

                  {/* 底部操作栏 */}
                  <div className="flex items-center justify-between pt-4 border-t border-cyan-500/10 group-hover:border-cyan-500/30 transition-colors">
                    <span className="inline-flex items-center gap-2 text-[10px] font-mono text-cyan-400 uppercase tracking-wider group-hover:gap-3 transition-all">
                      <span>Access</span>
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                      </svg>
                    </span>

                    {/* 优先级指示器 */}
                    <div className="flex items-center gap-1">
                      {[...Array(Math.min(article.priority, 5))].map((_, i) => (
                        <div key={i} className="w-1 h-3 bg-cyan-500/30 rounded-full" />
                      ))}
                    </div>
                  </div>
                </div>

                {/* 扫描线效果 */}
                <div className="absolute inset-0 bg-gradient-to-b from-transparent via-cyan-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none rounded-sm"
                     style={{ animation: 'scan 3s linear infinite' }} />
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-center py-20">
            <div className="inline-block p-8 bg-black/40 border border-cyan-500/20 rounded-sm backdrop-blur-sm">
              <div className="w-16 h-16 mx-auto mb-4 border-2 border-cyan-500/30 rounded-full flex items-center justify-center">
                <svg className="w-8 h-8 text-cyan-400/60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <p className="text-gray-400 font-mono text-sm">
                {query ? (
                  <>
                    <span className="text-cyan-400">Error:</span> No results found for "{query}"
                  </>
                ) : (
                  <>
                    <span className="text-cyan-400">Status:</span> No articles available
                  </>
                )}
              </p>
            </div>
          </div>
        )}
      </section>
    </>
  )
}
