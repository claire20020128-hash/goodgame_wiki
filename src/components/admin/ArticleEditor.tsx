'use client'

import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

interface ArticleEditorProps {
  content: string
  onChange: (content: string) => void
}

export function ArticleEditor({ content, onChange }: ArticleEditorProps) {
  const [showPreview, setShowPreview] = useState(false)

  return (
    <div className="space-y-4">
      <div className="flex gap-2 border-b border-gray-700 pb-2">
        <button
          type="button"
          onClick={() => setShowPreview(false)}
          className={`px-4 py-2 rounded ${
            !showPreview
              ? 'bg-purple-600 text-white'
              : 'bg-gray-800 text-gray-400 hover:text-white'
          }`}
        >
          ✏️ 编辑
        </button>
        <button
          type="button"
          onClick={() => setShowPreview(true)}
          className={`px-4 py-2 rounded ${
            showPreview
              ? 'bg-purple-600 text-white'
              : 'bg-gray-800 text-gray-400 hover:text-white'
          }`}
        >
          👁️ 预览
        </button>
      </div>

      {showPreview ? (
        <div className="bg-gray-900 rounded-lg p-6 min-h-[400px] prose prose-invert max-w-none">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {content || '*暂无内容*'}
          </ReactMarkdown>
        </div>
      ) : (
        <div>
          <textarea
            value={content}
            onChange={(e) => onChange(e.target.value)}
            placeholder="输入 Markdown 内容...

示例：
# 标题
## 子标题

这是一段文字。

- 列表项 1
- 列表项 2

**粗体** 和 *斜体*

```javascript
// 代码块
console.log('Hello World')
```
"
            rows={20}
            className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded focus:border-purple-500 focus:outline-none font-mono text-sm"
          />
          <p className="text-xs text-gray-400 mt-2">
            支持 Markdown 语法，包括标题、列表、代码块、表格等
          </p>
        </div>
      )}
    </div>
  )
}
