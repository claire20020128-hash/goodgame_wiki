#!/usr/bin/env node

// 清除系统环境变量
delete process.env.OPENAI_BASE_URL
delete process.env.OPENAI_API_KEY
delete process.env.OPENAI_MODEL

// 加载 .env.local 文件
require('dotenv').config({ path: '.env.local', override: true })

const API_BASE_URL = process.env.OPENAI_BASE_URL
const API_KEY = process.env.OPENAI_API_KEY

async function testWithoutGroup() {
  const url = API_BASE_URL + '/v1/chat/completions'
  
  console.log('🔍 测试不带 group 参数...\n')
  console.log(`API 端点: ${API_BASE_URL}`)
  console.log(`模型: gpt-4o\n`)
  
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'gpt-4o',
        messages: [{ role: 'user', content: '你好' }],
        stream: false,
        max_tokens: 100
        // 不包含 group 参数
      })
    })
    
    console.log(`状态码: ${response.status}`)
    const text = await response.text()
    console.log(`响应: ${text.substring(0, 500)}`)
    
    if (response.status === 200) {
      console.log('\n✅ 成功！不需要 group 参数')
    }
  } catch (error) {
    console.log(`❌ 错误: ${error.message}`)
  }
}

testWithoutGroup()
