import Link from 'next/link'
import { notFound } from 'next/navigation'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeHighlight from 'rehype-highlight'
import rehypeRaw from 'rehype-raw'
import type { Metadata } from 'next'
import { ChevronRight, Zap } from 'lucide-react'
import matter from 'gray-matter'

import { getArticleByGameAndSlug, getRelatedArticles } from '@/lib/data/articles'

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.gamewiki.wiki'

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ gameSlug: string; slug: string[] }>
}) {
  const { gameSlug, slug } = await params
  const articleSlug = slug.join('/')

  const result = await getArticleByGameAndSlug(gameSlug, articleSlug)
  if (!result) notFound()

  const { game, ...article } = result
  const { content: markdownContent } = matter(article.content)
  const relatedArticles = await getRelatedArticles(game.id, article.id, 5)

  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        '@id': `${siteUrl}/wikis/${gameSlug}/${articleSlug}#article`,
        headline: article.title,
        description: article.description || `${article.title} - ${game.title} Game Guide`,
        image: article.image_url || game.image_url,
        datePublished: article.created_at,
        dateModified: article.updated_at,
        author: { '@type': 'Organization', name: 'GameWiki Team' },
        publisher: {
          '@type': 'Organization',
          name: 'GameWiki',
          logo: { '@type': 'ImageObject', url: `${siteUrl}/logo.svg` },
        },
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': `${siteUrl}/wikis/${gameSlug}/${articleSlug}`,
        },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${siteUrl}/wikis/${gameSlug}/${articleSlug}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
          { '@type': 'ListItem', position: 2, name: 'Wikis', item: `${siteUrl}/wikis` },
          { '@type': 'ListItem', position: 3, name: game.title, item: `${siteUrl}/wikis/${gameSlug}` },
          { '@type': 'ListItem', position: 4, name: article.title, item: `${siteUrl}/wikis/${gameSlug}/${articleSlug}` },
        ],
      },
    ],
  }

  return (
    <div className="relative min-h-screen overflow-hidden pb-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <div className="container mx-auto relative z-10 px-4">
        {/* Breadcrumb */}
        <nav className="mb-10 flex items-center gap-2 pt-8 text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">
          <Link href="/" className="transition-colors hover:text-cyan-400">Home</Link>
          <ChevronRight className="h-3 w-3" />
          <Link href="/wikis" className="transition-colors hover:text-cyan-400">Wikis</Link>
          <ChevronRight className="h-3 w-3" />
          <Link href={`/wikis/${gameSlug}`} className="transition-colors hover:text-cyan-400">{game.title}</Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-cyan-400">{article.title}</span>
        </nav>

        {/* Article Header */}
        <div className="mb-16">
          <h1 className="text-2xl font-black tracking-tighter lg:text-3xl">
            <span className="bg-gradient-to-r from-cyan-400 via-cyan-400 to-cyan-400/80 bg-clip-text text-transparent">
              {article.title}
            </span>
          </h1>
        </div>

        {/* Main Content */}
        <div className="mx-auto max-w-5xl">
          <div className="relative">
            <div className="absolute -left-4 bottom-0 top-0 w-1 rounded-full bg-gradient-to-b from-cyan-400 via-cyan-400/50 to-transparent" />

            {article.description && (
              <div className="mb-12 rounded-r-lg border-l-4 border-cyan-400 bg-cyan-400/5 p-6 backdrop-blur-sm">
                <p className="text-lg leading-relaxed text-muted-foreground">
                  {article.description}
                </p>
              </div>
            )}

            <article className="prose prose-cyan max-w-none prose-headings:font-black prose-headings:tracking-tight prose-headings:text-foreground prose-h1:text-4xl prose-h2:mt-12 prose-h2:mb-8 prose-h2:border-b-2 prose-h2:border-cyan-400/30 prose-h2:pb-3 prose-h2:text-3xl prose-h3:mt-8 prose-h3:mb-4 prose-h3:text-2xl prose-p:mb-6 prose-p:leading-relaxed prose-p:text-foreground prose-a:font-semibold prose-a:text-cyan-400 prose-a:no-underline hover:prose-a:underline prose-strong:font-black prose-strong:text-foreground prose-code:rounded prose-code:border prose-code:border-cyan-400/20 prose-code:bg-cyan-400/10 prose-code:px-2 prose-code:py-1 prose-code:text-cyan-400 prose-code:before:content-none prose-code:after:content-none prose-pre:border-2 prose-pre:border-cyan-400/20 prose-pre:bg-background/50 prose-pre:shadow-lg prose-pre:shadow-cyan-400/5 prose-pre:backdrop-blur-xl prose-ul:text-foreground prose-ol:text-foreground prose-li:text-foreground">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[rehypeRaw, rehypeHighlight]}
              >
                {markdownContent}
              </ReactMarkdown>
            </article>
          </div>

          {/* Related Articles */}
          <div className="relative mt-20 border-t-2 border-cyan-400/20 pt-12">
            <div className="mb-10 flex items-center gap-3">
              <div className="relative">
                <Zap className="relative z-10 h-7 w-7 text-cyan-400" />
                <div className="absolute inset-0 bg-cyan-400 opacity-50 blur-lg" />
              </div>
              <h3 className="text-xl font-black uppercase tracking-wider text-foreground">
                Related Articles
              </h3>
            </div>

            {relatedArticles.length > 0 ? (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {relatedArticles.map((related) => (
                  <Link
                    key={related.id}
                    href={`/wikis/${gameSlug}/${related.slug}`}
                    className="group relative"
                  >
                    <div className="relative flex h-full flex-col rounded-xl border-2 border-cyan-400/20 bg-background/50 p-6 backdrop-blur-xl transition-all duration-300 group-hover:translate-y-[-4px] group-hover:border-cyan-400/50">
                      <h4 className="mb-3 text-sm font-black uppercase tracking-wide transition-colors group-hover:text-cyan-400">
                        {related.title}
                      </h4>
                      {related.description && (
                        <p className="mb-4 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                          {related.description}
                        </p>
                      )}
                      <div className="mt-auto flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-400">
                        <span>Read More</span>
                        <ChevronRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-2" />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="py-16 text-center">
                <div className="inline-block rounded-xl border-2 border-dashed border-cyan-400/20 bg-background/50 p-8 backdrop-blur-xl">
                  <p className="text-lg text-muted-foreground">No related articles yet</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ gameSlug: string; slug: string[] }>
}): Promise<Metadata> {
  const { gameSlug, slug } = await params
  const articleSlug = slug.join('/')

  const result = await getArticleByGameAndSlug(gameSlug, articleSlug)
  if (!result) return {}

  const { game, ...article } = result
  const { data: frontmatter } = matter(article.content)

  return {
    title: frontmatter.title || `${article.title} | ${game.title} Wiki`,
    description: frontmatter.description || article.description || `${article.title} - ${game.title} Game Guide`,
    keywords: frontmatter.keywords || [article.title, game.title, 'Wiki', 'Guide'],
    openGraph: {
      type: 'article',
      locale: 'en_US',
      url: `${siteUrl}/wikis/${gameSlug}/${articleSlug}`,
      siteName: 'GameWiki',
      title: `${article.title} | ${game.title} Wiki`,
      description: article.description || `${article.title} - ${game.title} Game Guide`,
      publishedTime: article.created_at,
      modifiedTime: article.updated_at,
      images: (article.image_url || game.image_url)
        ? [{ url: (article.image_url || game.image_url)!, width: 1200, height: 630, alt: article.title }]
        : [],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${article.title} | ${game.title} Wiki`,
      description: article.description || `${article.title} - ${game.title} Game Guide`,
    },
    alternates: {
      canonical: `${siteUrl}/wikis/${gameSlug}/${articleSlug}`,
    },
  }
}
