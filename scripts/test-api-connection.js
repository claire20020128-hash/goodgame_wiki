#!/usr/bin/env node

/**
 * 测试AI API连接
 * 参考: 需求/0201AnimeParadox/utils/test_api_connection.py
 */

// 清除系统环境变量中的 OPENAI 配置，避免覆盖 .env.local
delete process.env.OPENAI_BASE_URL
delete process.env.OPENAI_API_KEY
delete process.env.OPENAI_MODEL
delete process.env.OPENAI_MAX_TOKENS
delete process.env.OPENAI_TEMPERATURE
delete process.env.OPENAI_GROUP

// 加载 .env.local 文件
require('dotenv').config({ path: '.env.local', override: true })

const API_BASE_URL = process.env.OPENAI_BASE_URL || 'https://www.zhongzhuan.win'
const API_KEY = process.env.OPENAI_API_KEY || 'sk-eVJt9v8Kqg75CI1ND2gJHmv27xHS3Gt6oSpFtYAXWeIdZCzZ'
const MODEL = process.env.OPENAI_MODEL || 'gemini-2.5-flash'
const MAX_TOKENS = parseInt(process.env.OPENAI_MAX_TOKENS || '12288')
const GROUP = process.env.OPENAI_GROUP || 'default'

function printSection(title) {
  console.log('\n' + '='.repeat(60))
  console.log(`  ${title}`)
  console.log('='.repeat(60) + '\n')
}

async function testNonStreamResponse() {
  printSection('测试: 非流式响应')

  // 确保URL正确拼接，避免重复/v1
  let url = API_BASE_URL
  if (!url.endsWith('/v1')) {
    url = url + '/v1'
  }
  url = url + '/chat/completions'

  const payload = {
    model: MODEL,
    messages: [
      { role: 'user', content: '什么是Roblox游戏?' }
    ],
    stream: false,
    max_tokens: MAX_TOKENS,
    group: GROUP
  }

  try {
    console.log(`📡 发送非流式请求到: ${url}`)
    console.log(`🤖 使用模型: ${MODEL}`)
    console.log(`💬 测试消息: 什么是Roblox游戏?\n`)

    const startTime = Date.now()

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    })

    const elapsedTime = ((Date.now() - startTime) / 1000).toFixed(2)

    console.log(`⏱️  响应时间: ${elapsedTime}秒`)
    console.log(`📊 状态码: ${response.status}`)

    if (response.status === 200) {
      const data = await response.json()

      console.log(`✅ 请求成功!`)

      if (data.choices && data.choices.length > 0) {
        const content = data.choices[0].message.content
        console.log(`\n🤖 AI 回复:\n${content}`)

        console.log(`\n📋 响应结构:`)
        console.log(`   - ID: ${data.id || 'N/A'}`)
        console.log(`   - 对象类型: ${data.object || 'N/A'}`)
        console.log(`   - 创建时间: ${data.created || 'N/A'}`)
        console.log(`   - 模型: ${data.model || 'N/A'}`)

        if (data.usage) {
          console.log(`\n📈 Token 使用:`)
          console.log(`   - 提示词: ${data.usage.prompt_tokens || 'N/A'}`)
          console.log(`   - 完成: ${data.usage.completion_tokens || 'N/A'}`)
          console.log(`   - 总计: ${data.usage.total_tokens || 'N/A'}`)
        }

        return true
      } else {
        console.log('⚠️  响应格式异常: 缺少 choices 字段')
        return false
      }
    } else {
      console.log(`❌ 请求失败!`)
      const errorText = await response.text()
      console.log(`错误信息: ${errorText}`)
      return false
    }

  } catch (error) {
    console.log(`❌ 请求错误: ${error.message}`)
    return false
  }
}

async function main() {
  console.log('\n' + '='.repeat(60))
  console.log('  AI API 连通性测试')
  console.log('='.repeat(60))
  console.log(`\n🔧 配置信息:`)
  console.log(`   - API 端点: ${API_BASE_URL}`)
  console.log(`   - API 密钥: ${API_KEY.substring(0, 10)}...`)
  console.log(`   - 模型: ${MODEL}`)
  console.log(`   - 最大Tokens: ${MAX_TOKENS}`)
  console.log(`   - 分组: ${GROUP}`)

  const success = await testNonStreamResponse()

  printSection('测试总结')

  if (success) {
    console.log('✅ 非流式响应: 通过')
    console.log('\n' + '='.repeat(60))
    console.log('🎉 测试通过! API连接正常')
    console.log('='.repeat(60) + '\n')
    process.exit(0)
  } else {
    console.log('❌ 非流式响应: 失败')
    console.log('\n' + '='.repeat(60))
    console.log('⚠️  测试失败, 请检查配置和网络连接')
    console.log('='.repeat(60) + '\n')
    process.exit(1)
  }
}

main()
