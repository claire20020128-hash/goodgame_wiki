'use client'

import { useState } from 'react'
import Image from 'next/image'
import type { BatchGameInput, BatchImportData, Game, EditableGameWithKeywordStatus, KeywordWithStatus, Article, EditableGameWithUpload } from '@/lib/supabase/types'

interface KeywordCheckResult {
  gameSlug: string
  keyword: string
  status: 'new' | 'exists' | 'game_not_found'
  existingArticle?: unknown
}

type GameWithArticles = Game & {
  articles?: Article[]
}

export function BatchCreate() {
  const [jsonInput, setJsonInput] = useState('')
  const [parsedData, setParsedData] = useState<BatchGameInput[] | null>(null)
  const [editableData, setEditableData] = useState<EditableGameWithUpload[]>([])
  const [generatedData, setGeneratedData] = useState<BatchImportData | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isCheckingKeywords, setIsCheckingKeywords] = useState(false)
  const [errors, setErrors] = useState<string[]>([])
  const [createdGames, setCreatedGames] = useState<GameWithArticles[]>([])
  const [expandedCards, setExpandedCards] = useState<Set<number>>(new Set())

  // 异步任务状态
  const [taskId, setTaskId] = useState<string | null>(null)
  const [taskProgress, setTaskProgress] = useState<{ current: number; total: number; message?: string } | null>(null)

  // 文件上传状态
  const [uploadingFiles, setUploadingFiles] = useState<Set<number>>(new Set())
  const [uploadErrors, setUploadErrors] = useState<Map<number, string>>(new Map())
  const [imageLoadErrors, setImageLoadErrors] = useState<Set<number>>(new Set())

  // 检查 URL 是否是配置的域名（可以使用 Next.js Image）
  const isConfiguredDomain = (url: string): boolean => {
    try {
      const urlObj = new URL(url)
      const configuredDomains = [
        'source.unsplash.com',
        'images.unsplash.com',
        'ext.same-assets.com',
        'ugc.same-assets.com',
        'tr.rbxcdn.com',
        'euqhubyjanqfvohxrrjl.supabase.co',
      ]

      // 检查是否是配置的域名
      if (configuredDomains.includes(urlObj.hostname)) {
        return true
      }

      // 检查是否匹配通配符模式（*.supabase.co）
      if (urlObj.hostname.endsWith('.supabase.co')) {
        return true
      }

      return false
    } catch {
      return false
    }
  }

  // 解析JSON（只包含游戏信息和关键词）
  const handleParseJson = async () => {
    try {
      setErrors([])
      const data = JSON.parse(jsonInput)

      if (!data.games || !Array.isArray(data.games)) {
        setErrors(['JSON格式错误：需要包含games数组'])
        return
      }

      // 验证必填字段
      const validationErrors: string[] = []
      data.games.forEach((game: BatchGameInput, index: number) => {
        if (!game.slug) {
          validationErrors.push(`游戏 ${index + 1}: 缺少slug字段`)
        }
        if (!game.title) {
          validationErrors.push(`游戏 ${index + 1}: 缺少title字段`)
        }
      })

      if (validationErrors.length > 0) {
        setErrors(validationErrors)
        return
      }

      setParsedData(data.games)

      // 2. 初始化可编辑数据（关键词状态为checking）
      const initialData: EditableGameWithKeywordStatus[] = data.games.map((game: BatchGameInput) => ({
        ...game,
        keywordsWithStatus: game.keywords?.map(kw => ({
          keyword: kw,
          status: 'checking' as const
        })) || []
      }))
      setEditableData(initialData)

      // 默认展开所有卡片
      setExpandedCards(new Set(data.games.map((_: BatchGameInput, i: number) => i)))

      // 3. 提取所有关键词对
      const allKeywords = data.games.flatMap((game: BatchGameInput) =>
        game.keywords?.map(kw => ({
          gameSlug: game.slug,
          keyword: kw
        })) || []
      )

      if (allKeywords.length === 0) {
        return
      }

      // 4. 调用API检查关键词
      setIsCheckingKeywords(true)
      const response = await fetch('/api/batch/check-keywords', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keywords: allKeywords })
      })

      if (!response.ok) {
        console.error('检查关键词失败')
        setIsCheckingKeywords(false)
        return
      }

      const checkResult = await response.json()

      // 5. 更新关键词状态
      const updatedData = initialData.map(game => {
        const keywordsWithStatus = game.keywordsWithStatus.map(kw => {
          const result = checkResult.results.find(
            (r: KeywordCheckResult) => r.gameSlug === game.slug && r.keyword === kw.keyword
          )
          return {
            keyword: kw.keyword,
            status: result?.status === 'exists' ? 'exists' : 'new',
            existingArticle: result?.existingArticle
          } as KeywordWithStatus
        })
        return { ...game, keywordsWithStatus }
      })

      setEditableData(updatedData)
      setIsCheckingKeywords(false)
    } catch (error) {
      setErrors(['JSON格式错误：' + (error as Error).message])
      setIsCheckingKeywords(false)
    }
  }

  // 编辑字段
  const handleFieldChange = (gameIndex: number, field: keyof EditableGameWithKeywordStatus, value: string | number | string[]) => {
    const updated = [...editableData]
    updated[gameIndex] = { ...updated[gameIndex], [field]: value }
    setEditableData(updated)

    // 如果修改的是 image_url，清除图片加载错误状态
    if (field === 'image_url') {
      setImageLoadErrors(prev => {
        const next = new Set(prev)
        next.delete(gameIndex)
        return next
      })
    }
  }

  // 处理文件选择和上传 - 暂时禁用（图片上传功能已隐藏）
  const handleFileSelect = async (gameIndex: number, file: File | null) => {
    // 空实现 - 图片上传功能已隐藏
    console.log('handleFileSelect is disabled')
  }

  // 删除已上传的文件 - 暂时禁用（图片上传功能已隐藏）
  const handleRemoveUploadedFile = async (gameIndex: number) => {
    // 空实现 - 图片上传功能已隐藏
    console.log('handleRemoveUploadedFile is disabled')
  }

  // 删除游戏
  const handleDeleteGame = async (gameIndex: number) => {
    const game = editableData[gameIndex]

    // 如果有上传的文件，先删除 - 暂时禁用
    // (图片上传功能已隐藏)

    setEditableData(editableData.filter((_, i) => i !== gameIndex))
    const newExpanded = new Set(expandedCards)
    newExpanded.delete(gameIndex)
    // 重新索引
    const reindexed = new Set<number>()
    newExpanded.forEach(idx => {
      if (idx < gameIndex) reindexed.add(idx)
      else if (idx > gameIndex) reindexed.add(idx - 1)
    })
    setExpandedCards(reindexed)
  }

  // 添加关键词
  const handleAddKeyword = async (e: React.KeyboardEvent<HTMLInputElement>, gameIndex: number) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      const input = e.target as HTMLInputElement
      const keyword = input.value.trim()

      if (keyword) {
        const game = editableData[gameIndex]

        // 添加为checking状态
        const updated = [...editableData]
        updated[gameIndex].keywordsWithStatus = [
          ...updated[gameIndex].keywordsWithStatus,
          { keyword, status: 'checking' }
        ]
        setEditableData(updated)
        input.value = ''

        // 检查这个关键词
        try {
          const response = await fetch('/api/batch/check-keywords', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              keywords: [{ gameSlug: game.slug, keyword }]
            })
          })

          if (response.ok) {
            const result = await response.json()

            // 更新状态
            const finalUpdated = [...editableData]
            const kwIndex = finalUpdated[gameIndex].keywordsWithStatus.findIndex(
              k => k.keyword === keyword && k.status === 'checking'
            )
            if (kwIndex !== -1) {
              finalUpdated[gameIndex].keywordsWithStatus[kwIndex] = {
                keyword,
                status: result.results[0]?.status === 'exists' ? 'exists' : 'new',
                existingArticle: result.results[0]?.existingArticle
              }
              setEditableData(finalUpdated)
            }
          }
        } catch (error) {
          console.error('检查关键词失败:', error)
          // 失败时默认设为new
          const finalUpdated = [...editableData]
          const kwIndex = finalUpdated[gameIndex].keywordsWithStatus.findIndex(
            k => k.keyword === keyword && k.status === 'checking'
          )
          if (kwIndex !== -1) {
            finalUpdated[gameIndex].keywordsWithStatus[kwIndex] = {
              keyword,
              status: 'new'
            }
            setEditableData(finalUpdated)
          }
        }
      }
    }
  }

  // 删除关键词（按索引）
  const handleRemoveKeywordByIndex = (gameIndex: number, keywordIndex: number) => {
    const updated = [...editableData]
    updated[gameIndex].keywordsWithStatus = updated[gameIndex].keywordsWithStatus.filter(
      (_, i) => i !== keywordIndex
    )
    setEditableData(updated)
  }

  // 移除单个游戏的所有重复关键词
  const handleRemoveDuplicateKeywords = (gameIndex: number) => {
    const updated = [...editableData]
    updated[gameIndex].keywordsWithStatus = updated[gameIndex].keywordsWithStatus.filter(
      kw => kw.status !== 'exists'
    )
    setEditableData(updated)
  }

  // 移除所有游戏的重复关键词
  const handleRemoveAllDuplicates = () => {
    const updated = editableData.map(game => ({
      ...game,
      keywordsWithStatus: game.keywordsWithStatus.filter(kw => kw.status !== 'exists')
    }))
    setEditableData(updated)
  }

  // 重新检查关键词状态
  const handleRefreshKeywordStatus = async () => {
    const allKeywords = editableData.flatMap(game =>
      game.keywordsWithStatus.map(kw => ({
        gameSlug: game.slug,
        keyword: kw.keyword
      }))
    )

    if (allKeywords.length === 0) return

    setIsCheckingKeywords(true)
    try {
      const response = await fetch('/api/batch/check-keywords', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keywords: allKeywords })
      })

      if (response.ok) {
        const checkResult = await response.json()

        const updatedData = editableData.map(game => {
          const keywordsWithStatus = game.keywordsWithStatus.map(kw => {
            const result = checkResult.results.find(
              (r: KeywordCheckResult) => r.gameSlug === game.slug && r.keyword === kw.keyword
            )
            return {
              keyword: kw.keyword,
              status: result?.status === 'exists' ? 'exists' : 'new',
              existingArticle: result?.existingArticle
            } as KeywordWithStatus
          })
          return { ...game, keywordsWithStatus }
        })

        setEditableData(updatedData)
      }
    } catch (error) {
      console.error('重新检查关键词失败:', error)
    } finally {
      setIsCheckingKeywords(false)
    }
  }

  // 切换卡片展开状态
  const toggleCard = (index: number) => {
    const newExpanded = new Set(expandedCards)
    if (newExpanded.has(index)) {
      newExpanded.delete(index)
    } else {
      newExpanded.add(index)
    }
    setExpandedCards(newExpanded)
  }

  // 调用后台API生成文章
  const handleGenerateArticles = async () => {
    setIsGenerating(true)
    setErrors([])

    try {
      // 过滤掉已存在的关键词，只生成新关键词的文章
      const gamesToGenerate = editableData.map(game => ({
        ...game,
        keywords: game.keywordsWithStatus
          .filter(kw => kw.status === 'new')  // 只生成新关键词的文章
          .map(kw => kw.keyword)
      })).filter(game => game.keywords && game.keywords.length > 0)  // 过滤掉没有新关键词的游戏

      if (gamesToGenerate.length === 0) {
        setErrors(['没有需要生成的新关键词'])
        setIsGenerating(false)
        return
      }

      // 显示提示
      const totalNew = gamesToGenerate.reduce((sum, g) => sum + (g.keywords?.length || 0), 0)
      console.log(`将为 ${totalNew} 个新关键词生成文章`)

      const response = await fetch('/api/batch/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ games: gamesToGenerate })
      })

      if (!response.ok) {
        throw new Error('生成文章失败')
      }

      const result = await response.json()
      setGeneratedData(result)
    } catch (error) {
      setErrors(['生成文章失败：' + (error as Error).message])
    } finally {
      setIsGenerating(false)
    }
  }

  // 提交创建（预览后提交）
  const handleSubmit = async () => {
    setIsSubmitting(true)
    setErrors([])

    try {
      // 使用专门的 API，直接保存预览数据，不重新生成
      const response = await fetch('/api/batch/create-from-preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(generatedData)
      })

      if (!response.ok) {
        throw new Error('创建失败')
      }

      const result = await response.json()
      setCreatedGames(result.games)

      // 清空输入
      setJsonInput('')
      setParsedData(null)
      setEditableData([])
      setGeneratedData(null)
      setExpandedCards(new Set())
    } catch (error) {
      setErrors(['创建失败：' + (error as Error).message])
    } finally {
      setIsSubmitting(false)
    }
  }

  // 直接提交（后台生成）
  const handleDirectSubmit = async () => {
    setIsSubmitting(true)
    setErrors([])
    setTaskId(null)
    setTaskProgress(null)

    try {
      // 调试：打印当前数据状态
      console.log('=== 提交前的数据状态 ===')
      console.log('editableData:', JSON.stringify(editableData, null, 2))

      editableData.forEach((game, index) => {
        console.log(`游戏 ${index}: ${game.slug}`)
        game.keywordsWithStatus.forEach((kw, kwIndex) => {
          console.log(`  关键词 ${kwIndex}: "${kw.keyword}" - 状态: ${kw.status}`)
        })
      })

      // 过滤掉已存在的关键词，只生成新关键词的文章
      const gamesToSubmit = editableData.map(game => {
        const newKeywords = game.keywordsWithStatus.filter(kw => {
          const isNew = kw.status === 'new'
          console.log(`过滤关键词 "${kw.keyword}": status="${kw.status}", 保留=${isNew}`)
          return isNew
        })

        return {
          ...game,
          keywords: newKeywords.map(kw => kw.keyword)
        }
      }).filter(game => {
        const hasKeywords = game.keywords && game.keywords.length > 0
        console.log(`游戏 "${game.slug}": 关键词数=${game.keywords?.length}, 保留=${hasKeywords}`)
        return hasKeywords
      })

      console.log('=== 过滤后的提交数据 ===')
      console.log('gamesToSubmit:', JSON.stringify(gamesToSubmit, null, 2))

      if (gamesToSubmit.length === 0) {
        // 提供详细的错误信息
        const totalKeywords = editableData.reduce(
          (sum, game) => sum + game.keywordsWithStatus.length, 0
        )
        const newKeywords = editableData.reduce(
          (sum, game) => sum + game.keywordsWithStatus.filter(k => k.status === 'new').length, 0
        )
        const existingKeywords = editableData.reduce(
          (sum, game) => sum + game.keywordsWithStatus.filter(k => k.status === 'exists').length, 0
        )
        const checkingKeywords = editableData.reduce(
          (sum, game) => sum + game.keywordsWithStatus.filter(k => k.status === 'checking').length, 0
        )

        console.log('=== 关键词统计 ===')
        console.log(`总关键词: ${totalKeywords}`)
        console.log(`新关键词: ${newKeywords}`)
        console.log(`已存在: ${existingKeywords}`)
        console.log(`检查中: ${checkingKeywords}`)

        const errors = []
        if (totalKeywords === 0) {
          errors.push('没有任何关键词')
        } else if (existingKeywords === totalKeywords) {
          errors.push(`所有关键词都已存在文章（${existingKeywords}/${totalKeywords}）`)
          errors.push('💡 解决方法：')
          errors.push('1. 点击"移除所有重复关键词"按钮清理已存在的关键词')
          errors.push('2. 或者在 JSON 中添加新的关键词后重新解析')
        } else if (checkingKeywords > 0) {
          errors.push(`还有 ${checkingKeywords} 个关键词正在检查中，请稍候`)
        } else {
          errors.push(`没有新关键词可以生成（新:${newKeywords}, 已存在:${existingKeywords}, 总:${totalKeywords}）`)
        }

        setErrors(errors)
        setIsSubmitting(false)
        return
      }

      // 显示提示
      const totalNew = gamesToSubmit.reduce((sum, g) => sum + (g.keywords?.length || 0), 0)
      console.log(`将为 ${totalNew} 个新关键词生成文章`)

      // 提交异步任务
      const response = await fetch('/api/batch/create-async', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ games: gamesToSubmit })
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || '提交任务失败')
      }

      const result = await response.json()

      if (!result.success || !result.taskId) {
        throw new Error(result.error || '提交任务失败')
      }

      console.log(`✅ 任务已提交: ${result.taskId}`)
      setTaskId(result.taskId)

      // 开始轮询任务状态
      pollTaskStatus(result.taskId)
    } catch (error) {
      console.error('提交失败:', error)
      if (error instanceof Error) {
        setErrors(['提交失败：' + error.message])
      } else {
        setErrors(['提交失败：未知错误'])
      }
      setIsSubmitting(false)
    }
  }

  // 轮询任务状态
  const pollTaskStatus = async (taskId: string) => {
    const pollInterval = setInterval(async () => {
      try {
        const response = await fetch(`/api/batch/task-status/${taskId}`)

        if (!response.ok) {
          throw new Error('查询任务状态失败')
        }

        const result = await response.json()

        if (!result.success || !result.task) {
          throw new Error(result.error || '查询任务失败')
        }

        const task = result.task

        // 更新进度
        if (task.progress) {
          setTaskProgress(task.progress)
          console.log(`📊 进度: ${task.progress.current}/${task.progress.total} - ${task.progress.message || ''}`)
        }

        // 检查是否完成
        if (task.status === 'completed') {
          clearInterval(pollInterval)
          setIsSubmitting(false)
          setTaskProgress(null)

          console.log('✅ 任务完成')

          // 显示结果
          if (task.result) {
            const summary = task.result.summary
            console.log(`📊 成功: ${summary.successful}/${summary.total}`)
            console.log(`📊 失败: ${summary.failed}/${summary.total}`)

            if (summary.failed > 0) {
              setErrors([
                `⚠️ 部分游戏处理失败（${summary.failed}/${summary.total}）`,
                '请检查服务器日志查看详细错误信息'
              ])
            }

            // 转换结果格式以兼容现有显示逻辑
            const gamesWithArticles = task.result.games
              .filter((g: { success: boolean }) => g.success)
              .map((g: {
                gameId?: string
                slug: string
                title: string
                articles?: Array<{
                  id: string
                  slug: string
                  title: string
                  description?: string
                  content: string
                  keywords?: string[]
                  created_at: string
                }>
              }) => ({
                id: g.gameId || '',
                slug: g.slug,
                title: g.title,
                description: null,
                image_url: null,
                website_url: null,
                discord_url: null,
                rating: 5,
                category: null,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
                articles: g.articles || []
              }))

            setCreatedGames(gamesWithArticles)
          }

          // 清空输入
          setJsonInput('')
          setParsedData(null)
          setEditableData([])
          setExpandedCards(new Set())
        } else if (task.status === 'failed') {
          clearInterval(pollInterval)
          setIsSubmitting(false)
          setTaskProgress(null)
          setErrors([task.error || '任务处理失败'])
          console.error('❌ 任务失败:', task.error)
        }
      } catch (error) {
        clearInterval(pollInterval)
        setIsSubmitting(false)
        setTaskProgress(null)
        console.error('查询任务状态失败:', error)
        setErrors(['查询任务状态失败：' + (error instanceof Error ? error.message : '未知错误')])
      }
    }, 5000) // 每5秒轮询一次
  }

  // 导出单个游戏（关键词版本）
  const handleExportGame = async (gameSlug: string) => {
    try {
      const response = await fetch(`/api/batch/export?slug=${gameSlug}&format=keywords`)
      const data = await response.json()

      const json = JSON.stringify({ games: [data] }, null, 2)
      const blob = new Blob([json], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${gameSlug}-keywords.json`
      a.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      alert('导出失败')
    }
  }

  // 导出所有游戏（关键词版本）
  const handleExportAll = async () => {
    try {
      const response = await fetch('/api/batch/export?slug=all&format=keywords')
      const data = await response.json()

      const json = JSON.stringify(data, null, 2)
      const blob = new Blob([json], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'all-games-keywords.json'
      a.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      alert('导出失败')
    }
  }

  // 重置
  const handleReset = () => {
    setJsonInput('')
    setParsedData(null)
    setEditableData([])
    setGeneratedData(null)
    setErrors([])
    setCreatedGames([])
    setExpandedCards(new Set())
  }

  // 计算统计信息
  const totalKeywords = editableData.reduce(
    (sum, game) => sum + game.keywordsWithStatus.length, 0
  )
  const totalNewKeywords = editableData.reduce(
    (sum, game) => sum + game.keywordsWithStatus.filter(k => k.status === 'new').length, 0
  )
  const totalExistingKeywords = editableData.reduce(
    (sum, game) => sum + game.keywordsWithStatus.filter(k => k.status === 'exists').length, 0
  )

  return (
    <div className="space-y-6">
      {/* 添加动画样式 */}
      <style jsx>{`
        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes pulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.5;
          }
        }
      `}</style>

      <div className="bg-gray-800 p-6 rounded-lg">
        <h2 className="text-xl font-bold mb-4">批量创建游戏和文章</h2>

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

        {/* JSON输入区域 */}
        {!parsedData && !createdGames.length && (
          <div>
            <label className="block text-sm font-medium mb-2">
              输入JSON数据（包含游戏信息和关键词）
            </label>
            <textarea
              value={jsonInput}
              onChange={(e) => setJsonInput(e.target.value)}
              placeholder={`{\n  "games": [\n    {\n      "slug": "game-slug",\n      "title": "游戏名称",\n      "keywords": ["keyword1", "keyword2"]\n    }\n  ]\n}`}
              rows={15}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded focus:border-purple-500 focus:outline-none font-mono text-sm"
            />
            <div className="mt-4 flex gap-4">
              <button
                onClick={handleParseJson}
                disabled={isCheckingKeywords}
                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 rounded font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isCheckingKeywords ? '🔍 检查关键词中...' : '解析JSON'}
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

        {/* 显示解析后的数据 - 可编辑卡片 */}
        {parsedData && !generatedData && (
          <div>
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-cyan-400">
                <span className="inline-block w-2 h-2 bg-cyan-400 rounded-full animate-pulse mr-2"></span>
                数据已加载 | {editableData.length} 个游戏单元
              </h3>
              <div className="flex gap-2">
                <button
                  onClick={() => setExpandedCards(new Set(editableData.map((_, i) => i)))}
                  className="px-3 py-1 text-xs bg-gray-700 hover:bg-gray-600 rounded border border-gray-600"
                >
                  全部展开
                </button>
                <button
                  onClick={() => setExpandedCards(new Set())}
                  className="px-3 py-1 text-xs bg-gray-700 hover:bg-gray-600 rounded border border-gray-600"
                >
                  全部折叠
                </button>
              </div>
            </div>

            {/* 关键词统计和批量操作 */}
            {editableData.length > 0 && totalKeywords > 0 && (
              <div className="mb-6 p-4 bg-gray-900/50 rounded-lg border border-cyan-500/30">
                <div className="flex justify-between items-center mb-3">
                  <h4 className="text-sm font-mono text-cyan-400 uppercase">关键词统计</h4>
                  <div className="flex gap-4 text-sm">
                    <span className="text-green-400">
                      ✓ 新关键词: {totalNewKeywords}
                    </span>
                    <span className="text-yellow-400">
                      ⚠️ 已存在: {totalExistingKeywords}
                    </span>
                    <span className="text-gray-400">
                      📊 总计: {totalKeywords}
                    </span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={handleRemoveAllDuplicates}
                    disabled={totalExistingKeywords === 0}
                    className="px-3 py-1.5 text-xs bg-yellow-600/20 hover:bg-yellow-600/30 text-yellow-400 rounded border border-yellow-500/50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                  >
                    🗑️ 移除所有重复关键词 ({totalExistingKeywords})
                  </button>

                  <button
                    onClick={handleRefreshKeywordStatus}
                    disabled={isCheckingKeywords}
                    className="px-3 py-1.5 text-xs bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-400 rounded border border-cyan-500/50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                  >
                    {isCheckingKeywords ? '🔄 检查中...' : '🔄 重新检查关键词'}
                  </button>
                </div>
              </div>
            )}

            {/* 可编辑游戏卡片 */}
            <div className="space-y-4 mb-6">
              {editableData.map((game, index) => (
                <div
                  key={index}
                  className="relative bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 rounded-lg border border-cyan-500/30 shadow-lg shadow-cyan-500/10 overflow-hidden group hover:border-cyan-500/50 transition-all duration-300"
                  style={{
                    animation: `slideIn 0.3s ease-out ${index * 0.05}s both`
                  }}
                >
                  {/* 装饰性扫描线 */}
                  <div className="absolute inset-0 bg-gradient-to-b from-cyan-500/5 via-transparent to-transparent pointer-events-none"></div>

                  {/* 卡片头部 */}
                  <div
                    className="flex justify-between items-center p-4 bg-gradient-to-r from-cyan-900/20 to-transparent border-b border-cyan-500/20 cursor-pointer"
                    onClick={() => toggleCard(index)}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-cyan-500/20 rounded border border-cyan-500/50 flex items-center justify-center font-mono text-cyan-400 text-sm">
                        {String(index + 1).padStart(2, '0')}
                      </div>
                      <div>
                        <h4 className="font-bold text-lg text-white">{game.title || '未命名游戏'}</h4>
                        <p className="text-xs text-cyan-400 font-mono">/{game.slug}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          handleDeleteGame(index)
                        }}
                        className="px-3 py-1 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded border border-red-500/50 text-sm transition-colors"
                      >
                        删除
                      </button>
                      <div className="text-cyan-400 transition-transform duration-200" style={{ transform: expandedCards.has(index) ? 'rotate(180deg)' : 'rotate(0deg)' }}>
                        ▼
                      </div>
                    </div>
                  </div>

                  {/* 可编辑内容区域 */}
                  {expandedCards.has(index) && (
                    <div className="p-6 space-y-4">
                      {/* 第一行：Slug 和 Title */}
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-mono text-cyan-400 mb-1.5 uppercase tracking-wider">
                            Slug <span className="text-red-400">*</span>
                          </label>
                          <input
                            type="text"
                            value={game.slug}
                            onChange={(e) => handleFieldChange(index, 'slug', e.target.value)}
                            className="w-full px-3 py-2 bg-black/40 border border-cyan-500/30 rounded text-white font-mono text-sm focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500/50 transition-all"
                            placeholder="game-slug"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-mono text-cyan-400 mb-1.5 uppercase tracking-wider">
                            游戏名称 <span className="text-red-400">*</span>
                          </label>
                          <input
                            type="text"
                            value={game.title}
                            onChange={(e) => handleFieldChange(index, 'title', e.target.value)}
                            className="w-full px-3 py-2 bg-black/40 border border-cyan-500/30 rounded text-white text-sm focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500/50 transition-all"
                            placeholder="游戏标题"
                          />
                        </div>
                      </div>

                      {/* 描述 */}
                      <div>
                        <label className="block text-xs font-mono text-cyan-400 mb-1.5 uppercase tracking-wider">
                          描述
                        </label>
                        <textarea
                          value={game.description || ''}
                          onChange={(e) => handleFieldChange(index, 'description', e.target.value)}
                          rows={3}
                          className="w-full px-3 py-2 bg-black/40 border border-cyan-500/30 rounded text-white text-sm focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500/50 transition-all resize-none"
                          placeholder="游戏描述..."
                        />
                      </div>

                      {/* 图片URL字段 - 暂时隐藏 */}
                      {false && (
                        <>
                          {/* 第二行：图片上传和URL */}
                          <div className="grid grid-cols-2 gap-4">
                            {/* 左侧：文件上传 */}
                            <div>
                              <label className="block text-xs font-mono text-cyan-400 mb-1.5 uppercase tracking-wider">
                                图片上传 (自动转换为WebP)
                              </label>
                              {!game.uploadedFile ? (
                                <div>
                                  <input
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp,image/gif"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0] || null
                                      handleFileSelect(index, file)
                                    }}
                                    disabled={uploadingFiles.has(index)}
                                    className="w-full px-3 py-2 bg-black/40 border border-cyan-500/30 rounded text-white font-mono text-xs focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500/50 transition-all file:mr-4 file:py-1 file:px-3 file:rounded file:border-0 file:text-xs file:font-mono file:bg-cyan-500/20 file:text-cyan-400 hover:file:bg-cyan-500/30 disabled:opacity-50 disabled:cursor-not-allowed"
                                  />
                                  {uploadingFiles.has(index) && (
                                    <div className="mt-2 text-xs text-yellow-400 font-mono flex items-center gap-2">
                                      <span className="animate-spin">⏳</span>
                                      <span>上传并转换中...</span>
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <div className="flex items-center gap-2 px-3 py-2 bg-green-500/10 border border-green-500/30 rounded">
                                  <span className="text-green-400 text-xs font-mono flex-1 truncate">
                                    ✅ {game.uploadedFile?.file.name}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveUploadedFile(index)}
                                    className="text-red-400 hover:text-red-300 text-sm font-bold transition-colors"
                                    title="删除已上传的文件"
                                  >
                                    ✕
                                  </button>
                                </div>
                              )}
                              {uploadErrors.has(index) && (
                                <div className="mt-2 text-xs text-red-400 font-mono flex items-start gap-2">
                                  <span>⚠️</span>
                                  <span>{uploadErrors.get(index)}</span>
                                </div>
                              )}
                            </div>

                            {/* 右侧：手动输入URL */}
                            <div>
                              <label className="block text-xs font-mono text-cyan-400 mb-1.5 uppercase tracking-wider">
                                或手动输入图片URL
                              </label>
                              <input
                                type="text"
                                value={game.image_url || ''}
                                onChange={(e) => handleFieldChange(index, 'image_url', e.target.value)}
                                disabled={!!game.uploadedFile}
                                className="w-full px-3 py-2 bg-black/40 border border-cyan-500/30 rounded text-white font-mono text-xs focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                placeholder="https://..."
                              />
                              {game.uploadedFile && (
                                <div className="mt-2 text-xs text-gray-400 font-mono">
                                  已使用上传的图片
                                </div>
                              )}
                            </div>
                          </div>

                          {/* 图片预览 */}
                          {game.image_url && (
                            <div>
                              <label className="block text-xs font-mono text-cyan-400 mb-1.5 uppercase tracking-wider">
                                预览
                              </label>
                              <div className="relative w-full h-48 rounded border border-cyan-500/30 overflow-hidden bg-black/40">
                                {imageLoadErrors.has(index) ? (
                                  <div className="flex items-center justify-center h-full text-red-400 text-sm">
                                    图片加载失败
                                  </div>
                                ) : isConfiguredDomain(game.image_url || '') ? (
                                  <Image
                                    src={game.image_url || ''}
                                    alt="预览"
                                    fill
                                    sizes="(max-width: 768px) 100vw, 600px"
                                    quality={75}
                                    className="object-contain"
                                    onError={() => {
                                      setImageLoadErrors(prev => new Set(prev).add(index))
                                    }}
                                  />
                                ) : (
                                  // 使用普通 img 标签处理未配置的域名
                                  <img
                                    src={game.image_url}
                                    alt="预览"
                                    className="w-full h-full object-contain"
                                    onError={() => {
                                      setImageLoadErrors(prev => new Set(prev).add(index))
                                    }}
                                  />
                                )}
                              </div>
                            </div>
                          )}
                        </>
                      )}

                      {/* 网站URL和Discord URL字段 - 暂时隐藏 */}
                      {false && (
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-mono text-cyan-400 mb-1.5 uppercase tracking-wider">
                              官网URL
                            </label>
                            <input
                              type="text"
                              value={game.website_url || ''}
                              onChange={(e) => handleFieldChange(index, 'website_url', e.target.value)}
                              className="w-full px-3 py-2 bg-black/40 border border-cyan-500/30 rounded text-white font-mono text-xs focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500/50 transition-all"
                              placeholder="https://..."
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-mono text-cyan-400 mb-1.5 uppercase tracking-wider">
                              Discord URL
                            </label>
                            <input
                              type="text"
                              value={game.discord_url || ''}
                              onChange={(e) => handleFieldChange(index, 'discord_url', e.target.value)}
                              className="w-full px-3 py-2 bg-black/40 border border-cyan-500/30 rounded text-white font-mono text-xs focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500/50 transition-all"
                              placeholder="https://discord.gg/..."
                            />
                          </div>
                        </div>
                      )}

                      {/* 评分和分类 */}
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-mono text-cyan-400 mb-1.5 uppercase tracking-wider">
                            评分 (1-5)
                          </label>
                          <input
                            type="number"
                            min="1"
                            max="5"
                            step="0.1"
                            value={game.rating || 5}
                            onChange={(e) => handleFieldChange(index, 'rating', parseFloat(e.target.value))}
                            className="w-full px-3 py-2 bg-black/40 border border-cyan-500/30 rounded text-white text-sm focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500/50 transition-all"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-mono text-cyan-400 mb-1.5 uppercase tracking-wider">
                            分类
                          </label>
                          <input
                            type="text"
                            value={game.category || ''}
                            onChange={(e) => handleFieldChange(index, 'category', e.target.value)}
                            className="w-full px-3 py-2 bg-black/40 border border-cyan-500/30 rounded text-white text-sm focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500/50 transition-all"
                            placeholder="RPG, Strategy, etc."
                          />
                        </div>
                      </div>

                      {/* 关键词标签 */}
                      <div>
                        <div className="flex justify-between items-center mb-2">
                          <label className="block text-xs font-mono text-cyan-400 uppercase tracking-wider">
                            关键词（文章关键词）
                          </label>

                          {/* 统计信息 */}
                          <div className="flex gap-3 text-xs">
                            <span className="text-green-400">
                              ✓ {game.keywordsWithStatus.filter(k => k.status === 'new').length}
                            </span>
                            <span className="text-yellow-400">
                              ⚠️ {game.keywordsWithStatus.filter(k => k.status === 'exists').length}
                            </span>
                          </div>
                        </div>

                        {/* 批量操作 */}
                        {game.keywordsWithStatus.filter(k => k.status === 'exists').length > 0 && (
                          <div className="flex gap-2 mb-2">
                            <button
                              onClick={() => handleRemoveDuplicateKeywords(index)}
                              className="px-2 py-1 text-xs bg-yellow-600/20 hover:bg-yellow-600/30 text-yellow-400 rounded border border-yellow-500/50 transition-all"
                            >
                              🗑️ 移除重复 ({game.keywordsWithStatus.filter(k => k.status === 'exists').length})
                            </button>
                          </div>
                        )}

                        {/* 关键词列表 */}
                        <div className="flex flex-wrap gap-2 mb-3">
                          {game.keywordsWithStatus.map((kw, kIndex) => (
                            <span
                              key={kIndex}
                              className={`px-3 py-1 rounded-full text-sm flex items-center gap-2 border transition-all ${
                                kw.status === 'new'
                                  ? 'bg-gradient-to-r from-fuchsia-600/80 to-purple-600/80 border-fuchsia-400/30 shadow-lg shadow-fuchsia-500/20'
                                  : kw.status === 'exists'
                                  ? 'bg-gradient-to-r from-yellow-600/80 to-orange-600/80 border-yellow-400/30 shadow-lg shadow-yellow-500/20'
                                  : 'bg-gray-600/80 border-gray-400/30 animate-pulse'
                              }`}
                            >
                              <span className={`text-white ${kw.status === 'exists' ? 'line-through opacity-60' : ''}`}>
                                {kw.keyword}
                              </span>

                              {/* 状态图标 */}
                              {kw.status === 'new' && (
                                <span className="text-green-400 text-xs">✓</span>
                              )}
                              {kw.status === 'exists' && (
                                <span className="text-yellow-400 text-xs" title="已有文章">⚠️</span>
                              )}
                              {kw.status === 'checking' && (
                                <span className="text-gray-400 text-xs animate-pulse">...</span>
                              )}

                              {/* 删除按钮 */}
                              <button
                                onClick={() => handleRemoveKeywordByIndex(index, kIndex)}
                                className="text-white hover:text-red-300 font-bold transition-colors"
                              >
                                ×
                              </button>
                            </span>
                          ))}
                        </div>

                        {/* 添加新关键词 */}
                        <input
                          type="text"
                          placeholder="输入关键词后按回车添加..."
                          onKeyDown={(e) => handleAddKeyword(e, index)}
                          className="w-full px-3 py-2 bg-black/40 border border-fuchsia-500/30 rounded text-white text-sm focus:border-fuchsia-500 focus:outline-none focus:ring-1 focus:ring-fuchsia-500/50 transition-all placeholder-gray-500"
                        />
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* 操作按钮 */}
            <div className="space-y-4">
              <div className="h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent"></div>
              <p className="text-sm text-gray-400 font-mono">选择操作模式：</p>
              <div className="flex gap-4">
                <button
                  onClick={handleGenerateArticles}
                  disabled={isGenerating || isSubmitting}
                  className="flex-1 px-6 py-3 bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 rounded font-bold text-white disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-purple-500/30 hover:shadow-purple-500/50 border border-purple-400/30"
                >
                  {isGenerating ? '⚡ 生成中...' : '🎯 生成文章预览'}
                </button>
                <button
                  onClick={handleDirectSubmit}
                  disabled={isGenerating || isSubmitting}
                  className="flex-1 px-6 py-3 bg-gradient-to-r from-green-600 to-cyan-600 hover:from-green-500 hover:to-cyan-500 rounded font-bold text-white disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-green-500/30 hover:shadow-green-500/50 border border-green-400/30"
                >
                  {isSubmitting ? '⚡ 提交中...' : '🚀 直接提交（后台生成）'}
                </button>
                <button
                  onClick={handleReset}
                  className="px-6 py-3 bg-gray-700 hover:bg-gray-600 rounded font-medium border border-gray-600 transition-all"
                >
                  重新开始
                </button>
              </div>
              {isSubmitting && taskProgress && (
                <div className="mt-4 space-y-3 bg-blue-900/20 border border-blue-500/30 rounded p-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-blue-400 font-medium">
                      {taskProgress.message || '正在处理...'}
                    </span>
                    <span className="text-blue-300 font-mono">
                      {taskProgress.current} / {taskProgress.total}
                    </span>
                  </div>
                  <div className="w-full bg-gray-700 rounded-full h-2.5 overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-blue-500 to-cyan-500 h-2.5 rounded-full transition-all duration-500 ease-out shadow-lg shadow-blue-500/50"
                      style={{ width: `${(taskProgress.current / taskProgress.total) * 100}%` }}
                    />
                  </div>
                  <div className="text-xs text-gray-400 space-y-1">
                    <p>⏳ 任务正在后台处理中</p>
                    <p>💡 您可以关闭页面，任务会继续在后台运行</p>
                    {taskId && (
                      <p className="font-mono text-gray-500">任务ID: {taskId}</p>
                    )}
                  </div>
                </div>
              )}
              {isSubmitting && !taskProgress && (
                <div className="text-yellow-400 text-sm mt-3 space-y-1 bg-yellow-900/20 border border-yellow-500/30 rounded p-3">
                  <p className="font-bold">⏳ 正在提交任务...</p>
                  <p className="text-xs">请稍候</p>
                </div>
              )}
              <div className="text-xs text-gray-400 space-y-1 font-mono bg-black/20 p-3 rounded border border-gray-700">
                <p>• <strong className="text-cyan-400">生成文章预览</strong>：先生成文章内容，您可以查看和编辑后再提交</p>
                <p>• <strong className="text-green-400">直接提交</strong>：后台自动调用AI生成文章并直接创建到数据库（更快）</p>
              </div>
            </div>
          </div>
        )}

        {/* 显示生成的文章 - 赛博朋克终端风格 */}
        {generatedData && !createdGames.length && (
          <div className="relative">
            {/* 终端标题栏 */}
            <div className="relative mb-6 overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/20 via-purple-500/20 to-pink-500/20 blur-xl" />
              <div className="relative bg-black/80 backdrop-blur-sm border-2 border-cyan-400/50 rounded-lg p-4">
                <div className="flex items-center gap-3 mb-2">
                  <div className="flex gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-red-500 shadow-lg shadow-red-500/50" />
                    <div className="w-3 h-3 rounded-full bg-yellow-500 shadow-lg shadow-yellow-500/50" />
                    <div className="w-3 h-3 rounded-full bg-green-500 shadow-lg shadow-green-500/50 animate-pulse" />
                  </div>
                  <div className="flex-1 font-mono text-xs text-cyan-400 tracking-wider">
                    <span className="text-green-400">●</span> ARTICLE_GENERATION_TERMINAL
                  </div>
                  <div className="text-xs font-mono text-gray-500">
                    {new Date().toLocaleTimeString('en-US', { hour12: false })}
                  </div>
                </div>
                <h3 className="font-mono text-lg font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-purple-400 to-pink-400 animate-pulse">
                  &gt; GENERATION_COMPLETE :: {generatedData.games.reduce((sum, g) => sum + (g.articles?.length || 0), 0)} ARTICLES_READY
                </h3>
              </div>
            </div>

            {/* 文章列表 - 扫描线效果 */}
            <div className="space-y-6 mb-4 max-h-[600px] overflow-y-auto relative pr-2 scrollbar-thin scrollbar-track-gray-900 scrollbar-thumb-cyan-500/50">
              {/* 扫描线动画 */}
              <div className="absolute inset-0 pointer-events-none z-10 opacity-10">
                <div className="absolute inset-0 bg-gradient-to-b from-transparent via-cyan-400/20 to-transparent h-32 animate-scan" />
              </div>

              {generatedData.games.map((game, gameIndex) => (
                <div
                  key={gameIndex}
                  className="relative group"
                  style={{ animationDelay: `${gameIndex * 100}ms` }}
                >
                  {/* 发光边框效果 */}
                  <div className="absolute -inset-0.5 bg-gradient-to-r from-cyan-500 via-purple-500 to-pink-500 rounded-lg opacity-0 group-hover:opacity-100 blur transition-all duration-500" />

                  <div className="relative bg-gradient-to-br from-gray-900 via-black to-gray-900 rounded-lg border border-cyan-500/30 group-hover:border-cyan-400/60 transition-all duration-300 overflow-hidden">
                    {/* 网格背景 */}
                    <div className="absolute inset-0 opacity-5" style={{
                      backgroundImage: `
                        linear-gradient(to right, cyan 1px, transparent 1px),
                        linear-gradient(to bottom, cyan 1px, transparent 1px)
                      `,
                      backgroundSize: '20px 20px'
                    }} />

                    {/* 游戏标题区 */}
                    <div className="relative p-6 border-b border-cyan-500/20">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-xs font-mono text-cyan-400 opacity-60">[GAME_ID]</span>
                            <span className="text-xs font-mono text-gray-500">{game.slug}</span>
                          </div>
                          <h4 className="font-bold text-2xl text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-400 tracking-tight">
                            {game.title}
                          </h4>
                        </div>
                        <div className="flex items-center gap-2 px-3 py-1 bg-cyan-500/10 border border-cyan-500/30 rounded-full">
                          <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse shadow-lg shadow-cyan-400/50" />
                          <span className="text-xs font-mono text-cyan-400">ACTIVE</span>
                        </div>
                      </div>
                    </div>

                    {/* 文章列表 */}
                    {game.articles && game.articles.length > 0 && (
                      <div className="relative p-6 space-y-4">
                        <div className="flex items-center gap-2 mb-4">
                          <div className="h-px flex-1 bg-gradient-to-r from-cyan-500/50 to-transparent" />
                          <span className="text-xs font-mono text-cyan-400 tracking-widest">
                            GENERATED_ARTICLES :: {game.articles.length}
                          </span>
                          <div className="h-px flex-1 bg-gradient-to-l from-cyan-500/50 to-transparent" />
                        </div>

                        {game.articles.map((article, articleIndex) => (
                          <div
                            key={articleIndex}
                            className="relative group/article"
                            style={{ animationDelay: `${(gameIndex * 100) + (articleIndex * 50)}ms` }}
                          >
                            {/* 文章卡片发光效果 */}
                            <div className="absolute -inset-0.5 bg-gradient-to-r from-purple-500/0 via-purple-500/50 to-pink-500/0 rounded-lg opacity-0 group-hover/article:opacity-100 blur-sm transition-all duration-300" />

                            <div className="relative bg-black/60 backdrop-blur-sm rounded-lg border border-purple-500/20 group-hover/article:border-purple-400/50 transition-all duration-300 overflow-hidden">
                              {/* 故障艺术效果 */}
                              <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-400 to-transparent opacity-0 group-hover/article:opacity-100 transition-opacity" />

                              <div className="p-4 space-y-3">
                                {/* 标题和状态 */}
                                <div className="flex items-start justify-between gap-4">
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 mb-1">
                                      <span className="text-[10px] font-mono text-purple-400 opacity-60">[ARTICLE_{articleIndex + 1}]</span>
                                      <span className="text-[10px] font-mono text-gray-600">{article.slug}</span>
                                    </div>
                                    <h5 className="font-bold text-base text-white group-hover/article:text-transparent group-hover/article:bg-clip-text group-hover/article:bg-gradient-to-r group-hover/article:from-purple-400 group-hover/article:to-pink-400 transition-all truncate">
                                      {article.title}
                                    </h5>
                                  </div>

                                  {/* 字符计数器 */}
                                  <div className="flex flex-col items-end gap-1">
                                    <div className="flex items-center gap-1.5 px-2 py-1 bg-green-500/10 border border-green-500/30 rounded">
                                      <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                                      <span className="text-xs font-mono text-green-400 font-bold">
                                        {(article.content?.length || 0).toLocaleString()}
                                      </span>
                                    </div>
                                    <span className="text-[10px] font-mono text-gray-600">CHARS</span>
                                  </div>
                                </div>

                                {/* 描述 */}
                                {article.description && (
                                  <div className="relative pl-3 border-l-2 border-purple-500/30">
                                    <div className="absolute left-0 top-0 w-0.5 h-full bg-gradient-to-b from-purple-500 to-transparent" />
                                    <p className="text-[10px] font-mono text-purple-400/60 mb-1 tracking-wider">DESCRIPTION</p>
                                    <p className="text-sm text-gray-300 leading-relaxed">{article.description}</p>
                                  </div>
                                )}

                                {/* 关键词标签 */}
                                {article.keywords && article.keywords.length > 0 && (
                                  <div className="flex flex-wrap gap-1.5">
                                    {article.keywords.map((kw, kwIndex) => (
                                      <span
                                        key={kwIndex}
                                        className="relative group/tag px-2 py-1 text-xs font-mono bg-gradient-to-r from-pink-500/10 to-purple-500/10 border border-pink-500/30 rounded text-pink-300 hover:border-pink-400/60 hover:shadow-lg hover:shadow-pink-500/20 transition-all cursor-default"
                                      >
                                        <span className="relative z-10">{kw}</span>
                                        <div className="absolute inset-0 bg-gradient-to-r from-pink-500/0 via-pink-500/20 to-purple-500/0 opacity-0 group-hover/tag:opacity-100 transition-opacity rounded" />
                                      </span>
                                    ))}
                                  </div>
                                )}

                                {/* 内容预览 */}
                                {article.content && (
                                  <div className="relative">
                                    <div className="absolute -left-4 top-0 bottom-0 w-px bg-gradient-to-b from-cyan-500/50 via-purple-500/50 to-pink-500/50" />
                                    <div className="bg-black/80 rounded border border-cyan-500/20 p-3 overflow-hidden">
                                      <div className="flex items-center gap-2 mb-2">
                                        <span className="text-[10px] font-mono text-cyan-400 tracking-wider">CONTENT_PREVIEW</span>
                                        <div className="flex-1 h-px bg-gradient-to-r from-cyan-500/30 to-transparent" />
                                      </div>
                                      <div className="relative">
                                        {/* 代码行号 */}
                                        <div className="absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-cyan-500/5 to-transparent border-r border-cyan-500/10 flex flex-col text-[10px] font-mono text-cyan-500/30 pt-1">
                                          <span className="px-1">01</span>
                                          <span className="px-1">02</span>
                                          <span className="px-1">03</span>
                                        </div>
                                        <pre className="pl-10 text-xs font-mono text-gray-400 leading-relaxed overflow-hidden">
                                          <code className="line-clamp-3">{article.content.substring(0, 300)}...</code>
                                        </pre>
                                      </div>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <div className="flex gap-4">
              <button
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="px-6 py-2 bg-green-600 hover:bg-green-700 rounded font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? '创建中...' : '提交创建'}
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

        {/* 显示创建成功的游戏 */}
        {createdGames.length > 0 && (
          <div>
            <h3 className="text-lg font-bold mb-4 text-green-400">
              ✓ 创建成功！共创建 {createdGames.length} 个游戏
            </h3>
            <div className="space-y-4 mb-4">
              {createdGames.map((game) => (
                <div key={game.id} className="p-4 bg-gray-900 rounded">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h4 className="font-bold">{game.title}</h4>
                      <p className="text-sm text-gray-400">Slug: {game.slug}</p>
                    </div>
                    <button
                      onClick={() => handleExportGame(game.slug)}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded text-sm"
                    >
                      导出
                    </button>
                  </div>

                  {/* 显示生成的文章 */}
                  {game.articles && game.articles.length > 0 && (
                    <div className="mt-3 pl-4 border-l-2 border-green-500">
                      <p className="text-sm text-green-400 mb-3 font-bold">
                        ✓ 生成了 {game.articles.length} 篇文章
                      </p>
                      <div className="space-y-3">
                        {game.articles.map((article, idx: number) => (
                          <div key={article.id} className="bg-gray-800 rounded-lg overflow-hidden border border-gray-700">
                            {/* 文章头部 */}
                            <div className="p-3 bg-gray-800/50 border-b border-gray-700">
                              <div className="flex justify-between items-start">
                                <div className="flex-1">
                                  <h5 className="font-bold text-white mb-1">{article.title}</h5>
                                  <p className="text-xs text-gray-400">Slug: {article.slug}</p>
                                </div>
                                <span className="px-2 py-1 bg-green-600/20 text-green-400 text-xs rounded border border-green-500/30">
                                  #{idx + 1}
                                </span>
                              </div>
                            </div>

                            {/* 文章详情 */}
                            <div className="p-3 space-y-2">
                              {/* 描述 */}
                              {article.description && (
                                <div>
                                  <p className="text-xs text-gray-500 mb-1">描述:</p>
                                  <p className="text-sm text-gray-300">{article.description}</p>
                                </div>
                              )}

                              {/* 关键词 */}
                              {article.keywords && article.keywords.length > 0 && (
                                <div>
                                  <p className="text-xs text-gray-500 mb-1">关键词:</p>
                                  <div className="flex flex-wrap gap-1">
                                    {article.keywords.map((kw: string, kwIdx: number) => (
                                      <span key={kwIdx} className="px-2 py-0.5 bg-purple-600/20 text-purple-300 text-xs rounded border border-purple-500/30">
                                        {kw}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* 内容预览 */}
                              {article.content && (
                                <div>
                                  <p className="text-xs text-gray-500 mb-1">内容预览:</p>
                                  <div className="bg-black/30 p-2 rounded border border-gray-700 max-h-32 overflow-y-auto">
                                    <p className="text-xs text-gray-400 font-mono whitespace-pre-wrap">
                                      {article.content.substring(0, 300)}
                                      {article.content.length > 300 && '...'}
                                    </p>
                                  </div>
                                  <p className="text-xs text-gray-500 mt-1">
                                    总长度: {article.content.length} 字符
                                  </p>
                                </div>
                              )}

                              {/* 操作按钮 */}
                              <div className="flex gap-2 pt-2">
                                <a
                                  href={`/${game.slug}/${article.slug}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-3 py-1 bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 text-xs rounded border border-blue-500/30 transition-all"
                                >
                                  🔗 查看文章
                                </a>
                                <a
                                  href={`/admin/articles/${article.id}/edit`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-3 py-1 bg-yellow-600/20 hover:bg-yellow-600/30 text-yellow-400 text-xs rounded border border-yellow-500/30 transition-all"
                                >
                                  ✏️ 编辑
                                </a>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 显示文章生成失败的提示 */}
                  {(!game.articles || game.articles.length === 0) && (
                    <div className="mt-3 pl-4 border-l-2 border-yellow-500">
                      <p className="text-sm text-yellow-400">
                        ⚠️ 未生成文章（可能是API密钥未配置或生成失败）
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
            <div className="flex gap-4">
              <button
                onClick={handleExportAll}
                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 rounded font-medium"
              >
                导出所有游戏
              </button>
              <button
                onClick={handleReset}
                className="px-6 py-2 bg-gray-700 hover:bg-gray-600 rounded font-medium"
              >
                创建更多
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
