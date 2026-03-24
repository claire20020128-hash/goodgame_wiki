import { NextRequest, NextResponse } from 'next/server'
import { exec } from 'child_process'
import { promisify } from 'util'

const execAsync = promisify(exec)

export async function POST(request: NextRequest) {
  try {
    // 1. 验证安全令牌
    const authHeader = request.headers.get('authorization')
    const expectedToken = process.env.DEPLOY_WEBHOOK_SECRET

    if (!expectedToken) {
      return NextResponse.json(
        { error: 'Deploy webhook not configured' },
        { status: 500 }
      )
    }

    if (authHeader !== `Bearer ${expectedToken}`) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // 2. 获取请求体
    const body = await request.json()
    const { reason = 'Manual trigger' } = body

    console.log(`🚀 部署触发: ${reason}`)

    // 3. 执行部署脚本
    const deployScript = process.env.DEPLOY_SCRIPT_PATH || '/app/scripts/deploy.sh'

    const { stdout, stderr } = await execAsync(deployScript)

    console.log('部署输出:', stdout)
    if (stderr) {
      console.error('部署错误:', stderr)
    }

    return NextResponse.json({
      success: true,
      message: 'Deployment triggered successfully',
      reason,
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    console.error('部署触发失败:', error)
    return NextResponse.json(
      {
        error: 'Deployment failed',
        details: error instanceof Error ? error.message : String(error)
      },
      { status: 500 }
    )
  }
}
