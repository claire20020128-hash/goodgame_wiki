import { NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase/server'
import { processTaskInBackground } from '@/lib/services/batch-task-processor'
import type { EditableGameWithKeywordStatus } from '@/lib/supabase/types'

export async function POST(request: Request) {
  try {
    const { games } = await request.json() as { games: EditableGameWithKeywordStatus[] }

    if (!games || games.length === 0) {
      return NextResponse.json(
        { success: false, error: '没有游戏数据' },
        { status: 400 }
      )
    }

    console.log(`📥 收到批量创建请求: ${games.length} 个游戏`)

    // 创建任务记录
    const { data: task, error: taskError } = await supabaseServer
      .from('batch_tasks')
      .insert({
        status: 'pending',
        type: 'batch_create',
        input_data: { games },
        progress: { current: 0, total: games.length, message: '等待处理...' }
      })
      .select()
      .single()

    if (taskError || !task) {
      console.error('❌ 创建任务失败:', taskError)
      return NextResponse.json(
        { success: false, error: '创建任务失败: ' + taskError?.message },
        { status: 500 }
      )
    }

    console.log(`✅ 任务已创建: ${task.id}`)

    // 立即返回任务ID
    const response = NextResponse.json({
      success: true,
      taskId: task.id,
      message: '任务已创建，正在后台处理'
    })

    // 在后台处理任务（不等待）
    processTaskInBackground(task.id).catch(error => {
      console.error('❌ 后台任务处理失败:', error)
    })

    return response
  } catch (error) {
    console.error('❌ 批量创建异步任务失败:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : '未知错误'
      },
      { status: 500 }
    )
  }
}
