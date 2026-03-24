'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

interface Article {
  id: string
  game_id: string
  slug: string
  title: string
  description: string | null
  content: string
  category: string | null
  content_type?: string
  priority: number
  keywords: string[]
  games?: {
    id: string
    title: string
    slug: string
  }
}

interface Game {
  id: string
  title: string
  slug: string
}

interface ArticleEditFormProps {
  article: Article
  games: Game[]
}

export default function ArticleEditForm({ article, games }: ArticleEditFormProps) {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [formData, setFormData] = useState({
    game_id: article.game_id,
    slug: article.slug,
    title: article.title,
    description: article.description || '',
    content: article.content,
    category: article.category || 'guide',
    content_type: article.content_type || 'article',
    priority: article.priority,
    keywords: article.keywords.join(', ')
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError(null)

    try {
      const response = await fetch(`/api/articles/${article.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          keywords: formData.keywords.split(',').map(k => k.trim()).filter(Boolean)
        })
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Update failed')
      }

      router.push('/admin/articles')
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this article? This cannot be undone.')) {
      return
    }

    setIsSubmitting(true)
    setError(null)

    try {
      const response = await fetch(`/api/articles/${article.id}`, {
        method: 'DELETE'
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Delete failed')
      }

      router.push('/admin/articles')
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed')
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="bg-red-500/10 border border-red-500 text-red-500 px-4 py-3 rounded">
          {error}
        </div>
      )}

      {/* 游戏选择 */}
      <div>
        <label className="block text-sm font-medium mb-2">
          所属游戏 <span className="text-red-500">*</span>
        </label>
        <select
          value={formData.game_id}
          onChange={(e) => setFormData({ ...formData, game_id: e.target.value })}
          className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded focus:border-cyan-500 focus:outline-none"
          required
        >
          {games.map((game) => (
            <option key={game.id} value={game.id}>
              {game.title} ({game.slug})
            </option>
          ))}
        </select>
      </div>

      {/* Slug */}
      <div>
        <label className="block text-sm font-medium mb-2">
          Slug <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          value={formData.slug}
          onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
          className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded focus:border-cyan-500 focus:outline-none"
          placeholder="article-slug"
          required
        />
        <p className="text-xs text-gray-500 mt-1">
          URL 友好的标识符，只能包含小写字母、数字和连字符
        </p>
      </div>

      {/* 标题 */}
      <div>
        <label className="block text-sm font-medium mb-2">
          标题 <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          value={formData.title}
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded focus:border-cyan-500 focus:outline-none"
          placeholder="文章标题"
          required
        />
      </div>

      {/* 描述 */}
      <div>
        <label className="block text-sm font-medium mb-2">
          描述
        </label>
        <textarea
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded focus:border-cyan-500 focus:outline-none"
          placeholder="文章简短描述（用于 SEO）"
          rows={3}
        />
        <p className="text-xs text-gray-500 mt-1">
          建议 150-160 字符，用于搜索引擎结果页面
        </p>
      </div>

      {/* Content Type */}
      <div>
        <label className="block text-sm font-medium mb-2">
          Content Type <span className="text-red-500">*</span>
        </label>
        <select
          value={formData.content_type}
          onChange={(e) => setFormData({ ...formData, content_type: e.target.value })}
          className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded focus:border-cyan-500 focus:outline-none"
        >
          <option value="codes">Codes</option>
          <option value="tier-list">Tier List</option>
          <option value="guide">Guide</option>
          <option value="article">Article</option>
        </select>
        <p className="text-xs text-gray-500 mt-1">
          Determines which section this content appears in
        </p>
      </div>

      {/* Category */}
      <div>
        <label className="block text-sm font-medium mb-2">
          Category
        </label>
        <select
          value={formData.category}
          onChange={(e) => setFormData({ ...formData, category: e.target.value })}
          className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded focus:border-cyan-500 focus:outline-none"
        >
          <option value="guide">Guide</option>
          <option value="tutorial">Tutorial</option>
          <option value="tips">Tips</option>
          <option value="news">News</option>
          <option value="review">Review</option>
        </select>
      </div>

      {/* 优先级 */}
      <div>
        <label className="block text-sm font-medium mb-2">
          优先级
        </label>
        <input
          type="number"
          value={formData.priority}
          onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value) })}
          className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded focus:border-cyan-500 focus:outline-none"
          min="1"
          max="10"
        />
        <p className="text-xs text-gray-500 mt-1">
          1-10，数字越大优先级越高
        </p>
      </div>

      {/* 关键词 */}
      <div>
        <label className="block text-sm font-medium mb-2">
          关键词
        </label>
        <input
          type="text"
          value={formData.keywords}
          onChange={(e) => setFormData({ ...formData, keywords: e.target.value })}
          className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded focus:border-cyan-500 focus:outline-none"
          placeholder="关键词1, 关键词2, 关键词3"
        />
        <p className="text-xs text-gray-500 mt-1">
          用逗号分隔多个关键词
        </p>
      </div>

      {/* 内容 */}
      <div>
        <label className="block text-sm font-medium mb-2">
          内容 (Markdown) <span className="text-red-500">*</span>
        </label>
        <textarea
          value={formData.content}
          onChange={(e) => setFormData({ ...formData, content: e.target.value })}
          className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded focus:border-cyan-500 focus:outline-none font-mono text-sm"
          placeholder="# 标题&#10;&#10;文章内容..."
          rows={20}
          required
        />
        <p className="text-xs text-gray-500 mt-1">
          支持 Markdown 格式
        </p>
      </div>

      {/* 操作按钮 */}
      <div className="flex items-center justify-between pt-6 border-t border-gray-700">
        <button
          type="button"
          onClick={handleDelete}
          disabled={isSubmitting}
          className="px-6 py-2 bg-red-600 hover:bg-red-700 disabled:bg-gray-700 disabled:cursor-not-allowed rounded font-medium transition-colors"
        >
          🗑️ 删除文章
        </button>

        <div className="flex gap-3">
          <Link
            href="/admin/articles"
            className="px-6 py-2 bg-gray-700 hover:bg-gray-600 rounded font-medium transition-colors"
          >
            取消
          </Link>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-6 py-2 bg-cyan-600 hover:bg-cyan-700 disabled:bg-gray-700 disabled:cursor-not-allowed rounded font-medium transition-colors"
          >
            {isSubmitting ? '保存中...' : '💾 保存更改'}
          </button>
        </div>
      </div>
    </form>
  )
}
