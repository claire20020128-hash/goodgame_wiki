// 测试 Next.js API 路由中的环境变量
export async function GET() {
  const envVars = {
    AI_BASE_URL: process.env.AI_BASE_URL || '未设置',
    AI_MODEL: process.env.AI_MODEL || '未设置',
    AI_API_KEY: process.env.AI_API_KEY ? `${process.env.AI_API_KEY.substring(0, 10)}...` : '未设置',
    AI_MAX_TOKENS: process.env.AI_MAX_TOKENS || '未设置',
    AI_TEMPERATURE: process.env.AI_TEMPERATURE || '未设置',
    AI_GROUP: process.env.AI_GROUP || '未设置',
    NODE_ENV: process.env.NODE_ENV,
  }

  return Response.json({
    message: '环境变量检查',
    env: envVars
  })
}
