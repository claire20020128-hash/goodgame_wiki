import { NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase/server'
import type { BatchTask } from '@/lib/supabase/types'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: taskId } = await params

    if (!taskId) {
      return NextResponse.json(
        { success: false, error: '缺少任务 ID' },
        { status: 400 }
      )
    }

    // 查询任务状态
    const { data: task, error } = await supabaseServer
      .from('batch_tasks')
      .select('*')
      .eq('id', taskId)
      .single()

    if (error || !task) {
      console.error('❌ 查询任务失败:', error)
      return NextResponse.json(
        { success: false, error: '任务不存在' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      task: task as BatchTask
    })
  } catch (error) {
    console.error('❌ 查询任务状态失败:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : '未知错误'
      },
      { status: 500 }
    )
  }
}
