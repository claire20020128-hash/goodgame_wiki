'use client'

import { useState, useEffect } from 'react'

export const dynamic = 'force-static'
import { useRouter } from 'next/navigation'
import { ArticleEditor } from '@/components/admin/ArticleEditor'
import type { Game } from '@/lib/supabase/types'

export default function GenerateArticlePage() {
  const router = useRouter()
  const [games, setGames] = useState<Game[]>([])
  const [formData, setFormData] = useState({
    gameId: '',
    topic: '',
    keywords: '',
    videoUrl: '',
  })
  const [generatedContent, setGeneratedContent] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    fetch('/api/games')
      .then((res) => res.json())
      .then((data) => setGames(data))
      .catch(console.error)
  }, [])

  const handleGenerate = async () => {
    if (!formData.topic) {
      alert('请输入文章主题')
      return
    }

    setIsGenerating(true)

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      if (!response.ok) {
        throw new Error('Failed to generate article')
      }

      const data = await response.json()
      setGeneratedContent(data.content)
    } catch (error) {
      console.error('Error generating article:', error)
      alert('生成失败，请检查 AI API 配置')
    } finally {
      setIsGenerating(false)
    }
  }

  const handleSave = async () => {
    if (!formData.gameId || !generatedContent) {
      alert('请选择游戏并生成内容')
      return
    }

    setIsSaving(true)

    try {
      const slug = formData.topic
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')

      const response = await fetch('/api/articles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          game_id: formData.gameId,
          slug: slug || 'generated-' + Date.now(),
          title: formData.topic,
          content: generatedContent,
          keywords: formData.keywords.split(',').map((k) => k.trim()).filter(Boolean),
          category: 'guides',
          priority: 0,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to save article')
      }

      alert('文章已保存！')
      router.push('/admin/articles')
      router.refresh()
    } catch (error) {
      console.error('Error saving article:', error)
      alert('保存失败，请重试')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div>
      <h1 className="text-3xl font-bold mb-8">🤖 AI 生成文章</h1>

      <div className="space-y-6 max-w-4xl">
        <div className="bg-yellow-900/20 border border-yellow-700 rounded-lg p-4 mb-6">
          <p className="text-yellow-200 text-sm">
            ⚠️ 注意：AI 生成功能需要配置 AI API 密钥。请在 .env.local 中设置 AI_API_KEY 和 AI_API_BASE_URL。
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">
            选择游戏 <span className="text-red-500">*</span>
          </label>
          <select
            value={formData.gameId}
            onChange={(e) => setFormData({ ...formData, gameId: e.target.value })}
            className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded focus:border-purple-500 focus:outline-none"
          >
            <option value="">请选择游戏</option>
            {games.map((game) => (
              <option key={game.id} value={game.id}>
                {game.title}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">
            文章主题 <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={formData.topic}
            onChange={(e) => setFormData({ ...formData, topic: e.target.value })}
            placeholder="例如: 新手入门指南"
            className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded focus:border-purple-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">关键词</label>
          <input
            type="text"
            value={formData.keywords}
            onChange={(e) => setFormData({ ...formData, keywords: e.target.value })}
            placeholder="用逗号分隔，例如: 新手, 教程, 技巧"
            className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded focus:border-purple-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">YouTube 视频 URL（可选）</label>
          <input
            type="url"
            value={formData.videoUrl}
            onChange={(e) => setFormData({ ...formData, videoUrl: e.target.value })}
            placeholder="https://www.youtube.com/watch?v=..."
            className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded focus:border-purple-500 focus:outline-none"
          />
          <p className="text-xs text-gray-400 mt-1">AI 将参考视频内容生成文章</p>
        </div>

        <button
          onClick={handleGenerate}
          disabled={isGenerating}
          className="w-full px-6 py-3 bg-green-600 hover:bg-green-700 rounded font-medium disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isGenerating ? '生成中...' : '🤖 生成文章'}
        </button>

        {generatedContent && (
          <div className="mt-8">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold">生成的内容</h2>
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="px-6 py-2 bg-purple-600 hover:bg-purple-700 rounded font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSaving ? '保存中...' : '💾 保存文章'}
              </button>
            </div>
            <ArticleEditor
              content={generatedContent}
              onChange={setGeneratedContent}
            />
          </div>
        )}
      </div>
    </div>
  )
}
