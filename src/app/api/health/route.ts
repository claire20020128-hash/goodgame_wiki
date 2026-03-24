import { NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase/server'

export async function GET() {
  try {
    // 检查数据库连接
    const { error } = await supabaseServer
      .from('games')
      .select('count')
      .limit(1)

    if (error) {
      return NextResponse.json(
        { status: 'unhealthy', error: 'Database connection failed' },
        { status: 503 }
      )
    }

    return NextResponse.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      version: process.env.npm_package_version || '1.0.0'
    })
  } catch (error) {
    return NextResponse.json(
      { status: 'unhealthy', error: 'Internal error' },
      { status: 503 }
    )
  }
}
