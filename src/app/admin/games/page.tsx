import { notFound } from 'next/navigation'
import { GameForm } from '@/components/admin/GameForm'
import { supabaseServer } from '@/lib/supabase/server'
import type { Game } from '@/lib/supabase/types'

export default async function GameEditPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  // 获取游戏数据
  const { data: game, error } = await supabaseServer
    .from('games')
    .select('*')
    .eq('id', id)
    .single()

  if (error || !game) {
    notFound()
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">编辑游戏</h1>
        <p className="text-gray-400">修改游戏信息和设置</p>
      </div>

      <GameForm game={game} />
    </div>
  )
}
