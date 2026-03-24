import { supabaseServer } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import ArticleEditForm from '@/components/admin/articles/ArticleEditForm'

export default async function ArticleEditPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  // 获取文章数据
  const { data: article, error } = await supabaseServer
    .from('articles')
    .select('*, games(id, title, slug)')
    .eq('id', id)
    .single()

  if (error || !article) {
    notFound()
  }

  // 获取所有游戏列表（用于下拉选择）
  const { data: games } = await supabaseServer
    .from('games')
    .select('id, title, slug')
    .order('title')

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">编辑文章</h1>
        <p className="text-gray-400">修改文章内容和设置</p>
      </div>

      <ArticleEditForm article={article} games={games || []} />
    </div>
  )
}
