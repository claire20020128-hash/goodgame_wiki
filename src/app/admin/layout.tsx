import Link from 'next/link'
import type { Metadata } from 'next'

// 禁止搜索引擎索引管理后台
export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    }
  },
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <div className="flex">
        {/* 侧边栏 */}
        <aside className="w-64 bg-gray-900 min-h-screen p-6 border-r border-gray-800">
          <h1 className="text-2xl font-bold mb-8 text-purple-400">管理后台</h1>
          <nav className="space-y-2">
            <Link
              href="/admin"
              className="block px-4 py-2 rounded hover:bg-gray-800 transition-colors"
            >
              📊 管理首页
            </Link>
            <Link
              href="/admin/games"
              className="block px-4 py-2 rounded hover:bg-gray-800 transition-colors"
            >
              🎮 游戏管理
            </Link>
            <Link
              href="/admin/articles"
              className="block px-4 py-2 rounded hover:bg-gray-800 transition-colors"
            >
              📝 文章管理
            </Link>
            <Link
              href="/admin/articles/generate"
              className="block px-4 py-2 rounded hover:bg-gray-800 transition-colors"
            >
              🤖 AI 生成
            </Link>
            <Link
              href="/admin/batch"
              className="block px-4 py-2 rounded hover:bg-gray-800 transition-colors"
            >
              📦 批量操作
            </Link>
            <div className="pt-4 mt-4 border-t border-gray-800">
              <Link
                href="/"
                className="block px-4 py-2 rounded hover:bg-gray-800 transition-colors text-gray-400"
              >
                ← 返回首页
              </Link>
            </div>
          </nav>
        </aside>

        {/* 主内容区 */}
        <main className="flex-1 p-8">
          {children}
        </main>
      </div>
    </div>
  )
}
