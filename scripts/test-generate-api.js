/**
 * 测试 /api/batch/generate 接口
 * 使用 Sorcerer Ascent 游戏和 guide 关键词
 */

const API_URL = 'http://localhost:3000/api/batch/generate'

const testData = {
  games: [
    {
      slug: 'sorcerer-ascent',
      title: 'Sorcerer Ascent',
      description: 'Join the global Game Wiki experts for more info.',
      rating: 5,
      category: 'RPG',
      keywords: ['guide']
    }
  ]
}

async function testGenerateAPI() {
  console.log('🧪 ===== 测试 /api/batch/generate 接口 =====\n')
  console.log('📤 发送请求数据:')
  console.log(JSON.stringify(testData, null, 2))
  console.log('\n⏳ 正在调用 API...\n')

  const startTime = Date.now()

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(testData)
    })

    const elapsedTime = ((Date.now() - startTime) / 1000).toFixed(2)

    console.log(`⏱️  响应时间: ${elapsedTime}秒`)
    console.log(`📊 状态码: ${response.status}`)

    if (!response.ok) {
      const errorText = await response.text()
      console.error(`❌ 请求失败: ${response.status}`)
      console.error(`错误信息: ${errorText}`)
      return
    }

    const result = await response.json()

    console.log('\n✅ ===== API 调用成功 =====\n')
    console.log('📊 返回数据结构:')
    console.log(`   - success: ${result.success}`)
    console.log(`   - games 数量: ${result.games?.length || 0}`)

    if (result.games && result.games.length > 0) {
      const game = result.games[0]
      console.log('\n📦 游戏信息:')
      console.log(`   - 标题: ${game.title}`)
      console.log(`   - Slug: ${game.slug}`)
      console.log(`   - 文章数量: ${game.articles?.length || 0}`)

      if (game.articles && game.articles.length > 0) {
        console.log('\n📝 生成的文章:')
        game.articles.forEach((article, index) => {
          console.log(`\n   文章 ${index + 1}:`)
          console.log(`   - Slug: ${article.slug}`)
          console.log(`   - 标题: ${article.title}`)
          console.log(`   - 描述: ${article.description}`)
          console.log(`   - 内容长度: ${article.content?.length || 0} 字符`)
          console.log(`   - 关键词: ${article.keywords?.join(', ')}`)

          // 显示内容预览
          if (article.content) {
            const preview = article.content.substring(0, 200)
            console.log(`   - 内容预览: ${preview}...`)
          }
        })
      }
    }

    console.log('\n🎉 ===== 测试完成 =====')

  } catch (error) {
    console.error('\n❌ ===== 测试失败 =====')
    console.error(`错误类型: ${error.constructor.name}`)
    console.error(`错误信息: ${error.message}`)
    if (error.stack) {
      console.error(`\n堆栈信息:\n${error.stack}`)
    }
  }
}

// 运行测试
testGenerateAPI()
