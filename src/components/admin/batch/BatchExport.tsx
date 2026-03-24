'use client'

import { useState, useEffect } from 'react'
import type { Game } from '@/lib/supabase/types'

export function BatchExport() {
  const [games, setGames] = useState<Game[]>([])
  const [selectedGameSlug, setSelectedGameSlug] = useState<string>('all')
  const [exportFormat, setExportFormat] = useState<'keywords-only' | 'keywords' | 'full'>('keywords-only')
  const [isLoading, setIsLoading] = useState(true)
  const [isExporting, setIsExporting] = useState(false)
  const [copySuccess, setCopySuccess] = useState(false)

  // 获取游戏列表
  useEffect(() => {
    fetchGames()
  }, [])

  const fetchGames = async () => {
    try {
      const response = await fetch('/api/games')
      const data = await response.json()
      setGames(data)
    } catch (error) {
      console.error('获取游戏列表失败:', error)
    } finally {
      setIsLoading(false)
    }
  }

  // 导出JSON
  const handleExport = async () => {
    setIsExporting(true)

    try {
      const response = await fetch(
        `/api/batch/export?slug=${selectedGameSlug}&format=${exportFormat}`
      )

      if (!response.ok) {
        throw new Error('导出失败')
      }

      const data = await response.json()

      // 下载为JSON文件
      const json = JSON.stringify(data, null, 2)
      const blob = new Blob([json], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url

      const filename = selectedGameSlug === 'all'
        ? `all-games-${exportFormat}.json`
        : `${selectedGameSlug}-${exportFormat}.json`

      a.download = filename
      a.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      alert('导出失败：' + (error as Error).message)
    } finally {
      setIsExporting(false)
    }
  }

  // 复制到剪贴板
  const handleCopyToClipboard = async () => {
    setIsExporting(true)
    setCopySuccess(false)

    try {
      const response = await fetch(
        `/api/batch/export?slug=${selectedGameSlug}&format=${exportFormat}`
      )

      if (!response.ok) {
        throw new Error('导出失败')
      }

      const data = await response.json()
      const json = JSON.stringify(data, null, 2)

      await navigator.clipboard.writeText(json)

      // 显示成功提示，2秒后自动消失
      setCopySuccess(true)
      setTimeout(() => setCopySuccess(false), 2000)
    } catch (error) {
      alert('复制失败：' + (error as Error).message)
    } finally {
      setIsExporting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="bg-gray-800 p-6 rounded-lg">
        <p className="text-gray-400">加载中...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="bg-gray-800 p-6 rounded-lg">
        <h2 className="text-xl font-bold mb-4">导出游戏数据</h2>

        <div className="space-y-4">
          {/* 选择游戏 */}
          <div>
            <label className="block text-sm font-medium mb-2">选择游戏</label>
            <select
              value={selectedGameSlug}
              onChange={(e) => setSelectedGameSlug(e.target.value)}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded focus:border-purple-500 focus:outline-none"
            >
              <option value="all">全部游戏</option>
              {games.map((game) => (
                <option key={game.id} value={game.slug}>
                  {game.title}
                </option>
              ))}
            </select>
          </div>

          {/* 选择导出格式 */}
          <div>
            <label className="block text-sm font-medium mb-2">导出格式</label>
            <select
              value={exportFormat}
              onChange={(e) => setExportFormat(e.target.value as 'keywords-only' | 'keywords' | 'full')}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded focus:border-purple-500 focus:outline-none"
            >
              <option value="keywords-only">纯关键词版本（最精简）</option>
              <option value="keywords">关键词版本（含游戏属性）</option>
              <option value="full">完整版本（包含文章内容）</option>
            </select>
            <p className="text-xs text-gray-400 mt-1">
              {exportFormat === 'keywords-only'
                ? '只包含 slug、title 和 keywords，最精简的格式'
                : exportFormat === 'keywords'
                ? '包含游戏信息和文章关键词，可用于再次生成文章'
                : '包含所有文章的完整内容，用于备份或迁移'}
            </p>
          </div>

          {/* 格式说明 */}
          <div className="p-4 bg-gray-900 rounded">
            <h3 className="font-medium mb-2">格式说明：</h3>
            {exportFormat === 'keywords-only' ? (
              <div className="text-sm text-gray-400 space-y-1">
                <p>• 只包含 slug、title 和 keywords 三个字段</p>
                <p>• 最精简的格式，适合快速批量生成文章</p>
                <p>• keywords 包含文章关键词列表</p>
                <p>• 可以直接提交到批量创建 API</p>
              </div>
            ) : exportFormat === 'keywords' ? (
              <div className="text-sm text-gray-400 space-y-1">
                <p>• 包含游戏的基本信息（描述、图片、链接等）</p>
                <p>• keywords 字段包含文章关键词列表</p>
                <p>• 每个关键词对应一篇文章</p>
                <p>• 可以将此JSON再次提交到批量创建，重新生成文章</p>
              </div>
            ) : (
              <div className="text-sm text-gray-400 space-y-1">
                <p>• 包含游戏的所有信息和标签</p>
                <p>• 包含所有文章的完整内容</p>
                <p>• 适合用于数据备份或迁移</p>
              </div>
            )}
          </div>

          {/* 操作按钮 */}
          <div className="flex gap-4 items-center">
            <button
              onClick={handleExport}
              disabled={isExporting}
              className="px-6 py-2 bg-blue-600 hover:bg-blue-700 rounded font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isExporting ? '导出中...' : '下载JSON文件'}
            </button>
            <button
              onClick={handleCopyToClipboard}
              disabled={isExporting}
              className="px-6 py-2 bg-purple-600 hover:bg-purple-700 rounded font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isExporting ? '复制中...' : '复制到剪贴板'}
            </button>
            {/* 复制成功提示 */}
            {copySuccess && (
              <span className="text-green-400 text-sm flex items-center gap-1 animate-fade-in">
                ✓ 已复制到剪贴板
              </span>
            )}
          </div>
        </div>
      </div>

      {/* 使用示例 */}
      <div className="bg-gray-800 p-6 rounded-lg">
        <h3 className="text-lg font-bold mb-4">使用示例</h3>
        <div className="space-y-4 text-sm">
          <div>
            <h4 className="font-medium mb-2">纯关键词版本示例：</h4>
            <pre className="p-3 bg-gray-900 rounded overflow-x-auto text-xs">
{`{
  "games": [
    {
      "slug": "sorcerer-ascent",
      "title": "Sorcerer Ascent",
      "keywords": ["beginner", "spells", "advanced"]
    }
  ]
}`}
            </pre>
          </div>
          <div>
            <h4 className="font-medium mb-2">关键词版本示例：</h4>
            <pre className="p-3 bg-gray-900 rounded overflow-x-auto text-xs">
{`{
  "games": [
    {
      "slug": "sorcerer-ascent",
      "title": "Sorcerer Ascent",
      "description": "A magical roguelike adventure",
      "image_url": "https://example.com/image.jpg",
      "rating": 8,
      "category": "Roguelike",
      "website_url": "https://sorcererascent.com",
      "discord_url": "https://discord.gg/sorcerer",
      "keywords": ["Sorcerer Ascent beginner", "Sorcerer Ascent spells", "Sorcerer Ascent advanced"]
    }
  ]
}`}
            </pre>
          </div>
          <div>
            <h4 className="font-medium mb-2">完整版本示例：</h4>
            <pre className="p-3 bg-gray-900 rounded overflow-x-auto text-xs">
{`{
  "games": [
    {
      "slug": "sorcerer-ascent",
      "title": "Sorcerer Ascent",
      "keywords": ["magic", "roguelike"],
      "articles": [
        {
          "slug": "beginner-guide",
          "title": "新手指南",
          "content": "...",
          "keywords": ["beginner"]
        }
      ]
    }
  ]
}`}
            </pre>
          </div>
        </div>
      </div>
    </div>
  )
}
