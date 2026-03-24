export async function generateArticle({
  topic,
  keywords,
  videoUrl,
}: {
  topic: string
  keywords: string[]
  videoUrl?: string
}) {
  const prompt = `
你是一个游戏 Wiki 文章撰写专家。请根据以下信息生成一篇详细的游戏指南文章：

主题：${topic}
关键词：${keywords.join(', ')}
${videoUrl ? `参考视频：${videoUrl}` : ''}

要求：
1. 使用 Markdown 格式
2. 包含清晰的标题和子标题
3. 内容详细且易于理解
4. 包含实用的技巧和建议
5. 适当使用列表、表格等格式
6. 文章应该包含以下部分：
   - 简介
   - 基础知识
   - 进阶技巧
   - 常见问题
   - 总结

请生成文章内容：
`

  try {
    const response = await fetch(process.env.AI_API_BASE_URL + '/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.AI_API_KEY}`,
      },
      body: JSON.stringify({
        model: process.env.AI_MODEL || 'gpt-4',
        messages: [
          { role: 'system', content: '你是一个专业的游戏 Wiki 文章撰写专家。' },
          { role: 'user', content: prompt },
        ],
        temperature: 0.7,
      }),
    })

    if (!response.ok) {
      throw new Error(`AI API error: ${response.statusText}`)
    }

    const data = await response.json()
    return data.choices[0].message.content
  } catch (error) {
    console.error('AI generation error:', error)
    throw error
  }
}

export function formatAsMDX(content: string): string {
  // 简单的格式化处理
  return content.trim()
}
