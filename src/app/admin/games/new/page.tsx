import { GameForm } from '@/components/admin/GameForm'

export const dynamic = 'force-static'

export default function NewGamePage() {
  return (
    <div>
      <h1 className="text-3xl font-bold mb-8">创建游戏</h1>
      <GameForm />
    </div>
  )
}
