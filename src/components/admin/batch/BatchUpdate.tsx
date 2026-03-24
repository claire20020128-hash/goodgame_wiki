'use client'

import { useState } from 'react'
import type { BatchGameInput, BatchImportData } from '@/lib/supabase/types'

interface MatchResult {
  gameSlug: string
  gameTitle: string
  exists: boolean
  articles: {
    slug: string
    title: string
    keyword: string
    exists: boolean
  }[]
}

export function BatchUpdate() {
  const [jsonInput, setJsonInput] = useState('')
  const [matchResults, setMatchResults] = useState<MatchResult[]>([])
  const [isMatching, setIsMatching] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errors, setErrors] = useState<string[]>([])
  const [updateData, setUpdateData] = useState<BatchImportData | null>(null)
  const [success, setSuccess] = useState(false)

  // 解析并匹配现有数据
  const handleParseAndMatch = async () => {
    try {
      setErrors([])
      setIsMatching(true)

      const data = JSON.parse(jsonInput)

      if (!data.games || !Array.isArray(data.games)) {
        setErrors(['JSON格式错误：需要包含games数组'])
        return
      }

      setUpdateData(data)

      // 简单的客户端匹配展示
      // 实际匹配逻辑在服务端进行
      const results: MatchResult[] = data.games.map((game: BatchGameInput) => ({
        gameSlug: game.slug,
        gameTitle: game.title,
        exists: true, // 假设存在，实际需要查询
        articles: (game.articles || []).map(article => ({
          slug: article.slug,
          title: article.title,
          keyword: article.keywords?.[0] || '',
          exists: false // 假设不存在，实际需要查询
        }))
      }))

      setMatchResults(results)
    } catch (error) {
      setErrors(['JSON格式错误：' + (error as Error).message])
    } finally {
      setIsMatching(false)
    }
  }

  // 提交更新
  const handleSubmit = async () => {
    setIsSubmitting(true)
    setErrors([])

    try {
      const response = await fetch('/api/batch/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updateData)
      })

      if (!response.ok) {
        throw new Error('更新失败')
      }

      const result = await response.json()
      setSuccess(true)

      // 清空输入
      setTimeout(() => {
        handleReset()
      }, 3000)
    } catch (error) {
      setErrors(['更新失败：' + (error as Error).message])
    } finally {
      setIsSubmitting(false)
    }
  }

  // 重置
  const handleReset = () => {
    setJsonInput('')
    setMatchResults([])
    setErrors([])
    setUpdateData(null)
    setSuccess(false)
  }

  return (
    <div className="space-y-6">
      <div className="bg-gray-800 p-6 rounded-lg">
        <h2 className="text-xl font-bold mb-4">批量更新游戏和文章</h2>

        {/* 错误提示 */}
        {errors.length > 0 && (
          <div className="mb-4 p-4 bg-red-900/50 border border-red-500 rounded">
            <h3 className="font-bold mb-2">错误：</h3>
            <ul className="list-disc list-inside space-y-1">
              {errors.map((error, index) => (
                <li key={index} className="text-sm">{error}</li>
              ))}
            </ul>
          </div>
        )}

        {/* 成功提示 */}
        {success && (
          <div className="mb-4 p-4 bg-green-900/50 border border-green-500 rounded">
            <p className="text-green-400 font-bold">✓ 更新成功！</p>
          </div>
        )}

        {/* JSON输入区域 */}
        {!matchResults.length && !success && (
          <div>
            <label className="block text-sm font-medium mb-2">
              输入JSON数据（包含要更新的游戏信息）
            </label>
            <textarea
              value={jsonInput}
              onChange={(e) => setJsonInput(e.target.value)}
              placeholder={`{\n  "games": [\n    {\n      "slug": "existing-game-slug",\n      "title": "更新后的标题",\n      "articles": [...]\n    }\n  ]\n}`}
              rows={15}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded focus:border-purple-500 focus:outline-none font-mono text-sm"
            />
            <div className="mt-4 flex gap-4">
              <button
                onClick={handleParseAndMatch}
                disabled={isMatching}
                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 rounded font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isMatching ? '解析中...' : '解析JSON'}
              </button>
              <button
                onClick={handleReset}
                className="px-6 py-2 bg-gray-700 hover:bg-gray-600 rounded font-medium"
              >
                重置
              </button>
            </div>
          </div>
        )}

        {/* 显示匹配结果 */}
        {matchResults.length > 0 && !success && (
          <div>
            <h3 className="text-lg font-bold mb-4">匹配结果</h3>
            <div className="space-y-4 mb-4 max-h-96 overflow-y-auto">
              {matchResults.map((result, index) => (
                <div key={index} className="p-4 bg-gray-900 rounded">
                  <div className="flex items-center gap-2 mb-2">
                    <span className={result.exists ? 'text-green-400' : 'text-red-400'}>
                      {result.exists ? '✅' : '❌'}
                    </span>
                    <h4 className="font-bold">{result.gameTitle}</h4>
                  </div>
                  <p className="text-sm text-gray-400 mb-2">Slug: {result.gameSlug}</p>
                  <p className="text-sm text-gray-400">
                    {result.exists ? '游戏已存在，将更新' : '游戏不存在，将跳过'}
                  </p>

                  {result.articles.length > 0 && (
                    <div className="mt-3 space-y-2">
                      <h5 className="font-medium text-sm">文章:</h5>
                      {result.articles.map((article, articleIndex) => (
                        <div key={articleIndex} className="p-2 bg-gray-800 rounded text-sm flex items-center gap-2">
                          <span className={article.exists ? 'text-green-400' : 'text-blue-400'}>
                            {article.exists ? '✅' : '➕'}
                          </span>
                          <div>
                            <p className="font-medium">{article.title}</p>
                            <p className="text-gray-400 text-xs">
                              关键词: {article.keyword} - {article.exists ? '将更新' : '将创建'}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
            <div className="flex gap-4">
              <button
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="px-6 py-2 bg-green-600 hover:bg-green-700 rounded font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? '更新中...' : '提交更新'}
              </button>
              <button
                onClick={handleReset}
                className="px-6 py-2 bg-gray-700 hover:bg-gray-600 rounded font-medium"
              >
                取消
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
