#!/usr/bin/env node

// 清除系统环境变量
delete process.env.OPENAI_BASE_URL
delete process.env.OPENAI_API_KEY
delete process.env.OPENAI_MODEL

// 加载 .env.local 文件
require('dotenv').config({ path: '.env.local', override: true })

const API_BASE_URL = process.env.OPENAI_BASE_URL
const API_KEY = process.env.OPENAI_API_KEY
const GROUP = process.env.OPENAI_GROUP || 'default'

const modelsToTest = [
  'claude-sonnet-4-5-20250929',
  'claude-3-5-sonnet-20241022',
  'claude-3-sonnet-20240229',
  'gpt-4o',
  'gpt-4',
  'gemini-2.5-flash',
  'gemini-pro'
]

async function testModel(model) {
  const url = API_BASE_URL + '/v1/chat/completions'
  
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: model,
        messages: [{ role: 'user', content: '测试' }],
        stream: false,
        max_tokens: 100,
        group: GROUP
      })
    })
    
    const text = await response.text()
    return {
      model,
      status: response.status,
      success: response.status === 200,
      message: text.substring(0, 100)
    }
  } catch (error) {
    return {
      model,
      status: 'error',
      success: false,
      error: error.message
    }
  }
}

async function main() {
  console.log('🔍 测试可用模型...\n')
  console.log(`API 端点: ${API_BASE_URL}`)
  console.log(`分组: ${GROUP}\n`)
  
  for (const model of modelsToTest) {
    const result = await testModel(model)
    const icon = result.success ? '✅' : '❌'
    console.log(`${icon} ${model}: ${result.status}`)
    
    // 避免请求过快
    await new Promise(resolve => setTimeout(resolve, 500))
  }
}

main()
