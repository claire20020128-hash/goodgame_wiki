'use client'

import { useState } from 'react'

export const dynamic = 'force-static'
import { BatchCreate } from '@/components/admin/batch/BatchCreate'
import { BatchExport } from '@/components/admin/batch/BatchExport'

export default function BatchOperationsPage() {
  const [activeTab, setActiveTab] = useState<'create' | 'export'>('create')

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">批量操作</h1>

      {/* Tab导航 */}
      <div className="flex gap-4 mb-8 border-b border-gray-700">
        <button
          onClick={() => setActiveTab('create')}
          className={`px-6 py-3 ${
            activeTab === 'create'
              ? 'border-b-2 border-purple-500 text-purple-400'
              : 'text-gray-400 hover:text-gray-300'
          }`}
        >
          批量创建(更新)
        </button>
        <button
          onClick={() => setActiveTab('export')}
          className={`px-6 py-3 ${
            activeTab === 'export'
              ? 'border-b-2 border-purple-500 text-purple-400'
              : 'text-gray-400 hover:text-gray-300'
          }`}
        >
          导出数据
        </button>
      </div>

      {/* Tab内容 */}
      {activeTab === 'create' && <BatchCreate />}
      {activeTab === 'export' && <BatchExport />}
    </div>
  )
}
