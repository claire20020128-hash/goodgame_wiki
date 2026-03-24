# 异步批量创建功能 - 使用说明

## 功能概述

批量创建功能已升级为异步模式，解决了以下问题：
- ✅ 不再有 45 分钟超时限制
- ✅ 实时显示处理进度
- ✅ 可以关闭页面，任务继续在后台运行
- ✅ 明确的错误提示和状态反馈

## 工作流程

### 1. 提交任务
用户点击"直接提交"按钮后：
- 前端立即收到任务 ID
- 任务在后台开始处理
- 不需要等待完成

### 2. 实时进度
任务处理过程中：
- 每 2 秒更新一次进度
- 显示当前处理的游戏
- 显示进度条（X/Y）
- 可以关闭页面

### 3. 完成通知
任务完成后：
- 显示成功/失败统计
- 列出创建的游戏
- 清空输入表单

## 数据库表结构

### batch_tasks 表

```sql
CREATE TABLE batch_tasks (
  id UUID PRIMARY KEY,
  status TEXT NOT NULL,  -- 'pending', 'processing', 'completed', 'failed'
  type TEXT NOT NULL,    -- 'batch_create'
  input_data JSONB NOT NULL,
  progress JSONB,        -- { current: 1, total: 10, message: '...' }
  result JSONB,          -- 最终结果
  error TEXT,            -- 错误信息
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);
```

## API 端点

### POST /api/batch/create-async
创建异步批量任务

**请求体：**
```json
{
  "games": [
    {
      "slug": "game-slug",
      "title": "Game Title",
      "keywords": ["keyword1", "keyword2"]
    }
  ]
}
```

**响应：**
```json
{
  "success": true,
  "taskId": "uuid",
  "message": "任务已创建，正在后台处理"
}
```

### GET /api/batch/task-status/:id
查询任务状态

**响应：**
```json
{
  "success": true,
  "task": {
    "id": "uuid",
    "status": "processing",
    "progress": {
      "current": 3,
      "total": 10,
      "message": "正在处理: Game Title (3/10)"
    },
    "result": null,
    "error": null
  }
}
```

## 前端实现

### 状态管理
```typescript
const [taskId, setTaskId] = useState<string | null>(null)
const [taskProgress, setTaskProgress] = useState<{
  current: number
  total: number
  message?: string
} | null>(null)
```

### 提交任务
```typescript
const response = await fetch('/api/batch/create-async', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ games: gamesToSubmit })
})

const result = await response.json()
setTaskId(result.taskId)
pollTaskStatus(result.taskId)
```

### 轮询状态
```typescript
const pollInterval = setInterval(async () => {
  const response = await fetch(`/api/batch/task-status/${taskId}`)
  const result = await response.json()

  if (result.task.progress) {
    setTaskProgress(result.task.progress)
  }

  if (result.task.status === 'completed') {
    clearInterval(pollInterval)
    // 显示结果
  }
}, 2000)
```

## 进度显示 UI

```tsx
{isSubmitting && taskProgress && (
  <div className="mt-4 space-y-3 bg-blue-900/20 border border-blue-500/30 rounded p-4">
    <div className="flex items-center justify-between text-sm">
      <span className="text-blue-400 font-medium">
        {taskProgress.message || '正在处理...'}
      </span>
      <span className="text-blue-300 font-mono">
        {taskProgress.current} / {taskProgress.total}
      </span>
    </div>
    <div className="w-full bg-gray-700 rounded-full h-2.5 overflow-hidden">
      <div
        className="bg-gradient-to-r from-blue-500 to-cyan-500 h-2.5 rounded-full transition-all duration-500"
        style={{ width: `${(taskProgress.current / taskProgress.total) * 100}%` }}
      />
    </div>
    <div className="text-xs text-gray-400 space-y-1">
      <p>⏳ 任务正在后台处理中</p>
      <p>💡 您可以关闭页面，任务会继续在后台运行</p>
      {taskId && <p className="font-mono text-gray-500">任务ID: {taskId}</p>}
    </div>
  </div>
)}
```

## 后台任务处理

### 处理流程
1. 创建任务记录（status: pending）
2. 立即返回任务 ID
3. 后台开始处理：
   - 更新状态为 processing
   - 逐个处理游戏
   - 更新进度信息
   - 保存结果
4. 完成后更新状态为 completed/failed

### 错误处理
- 单个游戏失败不影响其他游戏
- 记录详细错误信息
- 最终统计成功/失败数量

## 测试步骤

### 1. 正常流程测试
```json
{
  "games": [
    {
      "slug": "test-game-1",
      "title": "Test Game 1",
      "keywords": ["test keyword 1"]
    },
    {
      "slug": "test-game-2",
      "title": "Test Game 2",
      "keywords": ["test keyword 2"]
    }
  ]
}
```

**预期结果：**
- 立即返回任务 ID
- 进度条从 0/2 到 2/2
- 显示"正在处理: Test Game 1 (1/2)"
- 完成后显示成功统计

### 2. 错误处理测试
提交包含无效数据的游戏：
```json
{
  "games": [
    {
      "slug": "",
      "title": "",
      "keywords": ["test"]
    }
  ]
}
```

**预期结果：**
- 任务状态变为 failed
- 显示错误信息

### 3. 页面刷新测试
1. 提交任务
2. 等待进度显示
3. 刷新页面
4. 任务应该继续在后台运行
5. 可以通过任务 ID 查询状态

## 优势对比

### 旧版本（同步）
- ❌ 45 分钟超时限制
- ❌ 必须保持页面打开
- ❌ 超时后不知道是否成功
- ❌ 错误信息不明确

### 新版本（异步）
- ✅ 无超时限制
- ✅ 可以关闭页面
- ✅ 实时进度反馈
- ✅ 明确的状态和错误信息
- ✅ 任务持久化存储

## 未来改进

### 可选功能
1. **任务历史记录**
   - 显示最近的任务列表
   - 可以查看历史任务详情

2. **任务取消**
   - 添加取消按钮
   - 停止正在处理的任务

3. **通知功能**
   - 任务完成后发送通知
   - 浏览器通知或邮件通知

4. **批量任务管理**
   - 查看所有正在运行的任务
   - 批量删除旧任务

5. **性能优化**
   - 并发处理多个游戏
   - 限制并发数量避免资源耗尽

## 故障排查

### 问题：任务一直处于 pending 状态
**原因：** 后台处理函数未启动
**解决：** 检查服务器日志，确认 `processTaskInBackground` 被调用

### 问题：进度不更新
**原因：** 轮询间隔太长或网络问题
**解决：** 检查浏览器控制台，确认 API 请求正常

### 问题：任务失败但没有错误信息
**原因：** 错误未被正确捕获
**解决：** 查看服务器日志，检查详细错误堆栈

## 相关文件

### 后端
- `src/lib/services/batch-task-processor.ts` - 任务处理器
- `src/app/api/batch/create-async/route.ts` - 创建任务 API
- `src/app/api/batch/task-status/[id]/route.ts` - 查询状态 API
- `scripts/create-batch-tasks-table.sql` - 数据库表创建脚本

### 前端
- `src/components/admin/batch/BatchCreate.tsx` - 批量创建组件
- `src/lib/supabase/types.ts` - 类型定义

### 数据库
- `batch_tasks` 表 - 任务状态存储
