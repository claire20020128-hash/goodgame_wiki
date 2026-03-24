#!/usr/bin/env node

/**
 * 测试AI文章生成功能
 * 使用方法: node scripts/test-article-generation.js
 */

const testData = {
  games: [
    {
      slug: "test-game",
      title: "测试游戏",
      description: "这是一个用于测试AI文章生成功能的游戏",
      category: "RPG",
      keywords: ["新手攻略"]
    }
  ]
}

async function testGeneration() {
  console.log('🧪 开始测试AI文章生成功能...\n')

  try {
    const response = await fetch('http://localhost:3000/api/batch/generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(testData)
    })

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    const result = await response.json()

    console.log('✅ 测试成功！\n')
    console.log('📊 生成结果:')
    console.log(JSON.stringify(result, null, 2))

    if (result.games && result.games[0]?.articles) {
      const article = result.games[0].articles[0]
      console.log('\n📝 生成的文章预览:')
      console.log('标题:', article.title)
      console.log('描述:', article.description)
      console.log('内容长度:', article.content.length, '字符')
      console.log('\n内容前500字符:')
      console.log(article.content.substring(0, 500) + '...')
    }

  } catch (error) {
    console.error('❌ 测试失败:', error.message)
    console.error('\n请检查:')
    console.error('1. 开发服务器是否运行 (npm run dev)')
    console.error('2. .env.local 中是否配置了 OPENAI_API_KEY')
    console.error('3. API密钥是否有效')
    process.exit(1)
  }
}

// 检查环境
console.log('🔍 检查环境配置...')
console.log('Node版本:', process.version)
console.log('目标地址: http://localhost:3000/api/batch/generate\n')

testGeneration()
