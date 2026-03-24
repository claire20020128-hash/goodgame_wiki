# Content Pipeline 集成实施总结

## 实施完成时间
2026-02-04

## 实施内容

本次实施为游戏 wiki 的文章生成功能增加了 Web 和 YouTube 内容搜索能力，通过集成 Content Pipeline 微服务实现自动内容搜索和提取。

## 修改的文件

### 1. 类型定义
**文件:** `src/lib/supabase/types.ts`

**修改内容:**
- 添加 `ExtractedContent` 接口 - 定义提取的内容结构
- 添加 `ContentPipelineResponse` 接口 - 定义 API 响应结构

### 2. Content Pipeline 客户端（新增）
**文件:** `src/lib/services/content-pipeline-client.ts`

**功能:**
- 调用 Content Pipeline `/api/v1/pipeline` API
- 批量搜索 YouTube 视频和 Web 文章
- 轮询任务状态直到完成
- 解析结果并按关键词分组
- 错误处理和超时控制

**关键方法:**
- `searchAndExtractBatch()` - 批量搜索并提取内容
- `pollTaskStatus()` - 轮询任务状态
- `parseExtractedContentByKeyword()` - 解析并分组结果

### 3. Prompt Builder
**文件:** `src/lib/prompts/article-prompt-builder.ts`

**修改内容:**
- 添加 `extractedContent` 参数到 `ArticlePromptInput` 接口
- 新增 `formatExtractedContent()` 函数 - 格式化提取的内容为 Markdown
- 修改 `buildArticlePrompt()` - 将提取的内容添加到 prompt

**功能增强:**
- 格式化内容源信息（标题、URL、类型、元数据）
- 智能截断（每个来源最多 3000 字符）
- 添加使用指南

### 4. 文章生成服务
**文件:** `src/lib/services/article-generator.ts`

**修改内容:**
- 导入 `ExtractedContent` 类型
- 修改 `generateArticleFromKeyword()` - 添加 `extractedContent` 参数
- 修改 `generateArticlesBatch()` - 添加 `extractedContentMap` 参数
- 为每个关键词查找对应的提取内容

**功能增强:**
- 支持使用提取的内容生成文章
- 显示使用的内容源数量
- 按关键词独立使用内容

### 5. 批量创建 API
**文件:** `src/app/api/batch/create-direct/route.ts`

**修改内容:**
- 导入 `ExtractedContent` 类型和 `getContentPipelineClient`
- 在文章生成前添加内容搜索逻辑
- 检查 `CONTENT_PIPELINE_ENABLED` 环境变量
- 调用 Content Pipeline 批量搜索
- 验证搜索结果（搜不到内容则报错）
- 传递提取的内容给文章生成服务

**功能增强:**
- 自动搜索 YouTube 和 Web 内容
- 按关键词分组内容
- 严格验证（搜索失败则报错，禁止生成文章）
- 可选功能（可通过环境变量禁用）

### 6. 环境变量配置
**文件:** `.env.local` 和 `.env.example`

**新增配置:**
```bash
CONTENT_PIPELINE_URL=http://localhost:8000
CONTENT_PIPELINE_TIMEOUT=300000
CONTENT_PIPELINE_ENABLED=true
CONTENT_PIPELINE_MAX_RESULTS=2
```

### 7. 文档（新增）
**文件:** `CONTENT_PIPELINE_INTEGRATION.md`

**内容:**
- 功能概述
- 环境变量配置说明
- 使用方式和示例
- 错误处理说明
- API 响应格式
- 技术实现细节
- 性能优化说明
- 测试建议
- 故障排查指南

### 8. 测试脚本（新增）
**文件:** `test-content-pipeline.js`

**功能:**
- 测试 Content Pipeline 集成
- 验证 API 响应
- 显示详细的测试结果
- 提供错误诊断提示

## 关键特性

### 1. 批量处理
- 一次 API 调用处理多个关键词
- API 返回按关键词分组的结果
- 每个关键词独立使用自己的内容

### 2. 内容增强
- 自动搜索 YouTube 视频字幕
- 自动搜索 Web 文章内容
- 基于真实内容生成更准确的文章

### 3. 严格验证
- 搜索失败时直接报错
- 搜不到内容时禁止生成文章
- 确保文章质量

### 4. 可选功能
- 通过 `CONTENT_PIPELINE_ENABLED` 控制
- `true`: 启用内容搜索（默认）
- `false`: 禁用，使用原有逻辑

### 5. Token 控制
- 限制每个关键词的结果数量（默认 2）
- 智能截断内容（每个来源最多 3000 字符）
- 避免 token 爆炸

### 6. 错误处理
- 超时控制（默认 5 分钟）
- 详细的错误日志
- 清晰的错误提示

## 数据流

```
用户输入 (游戏 + 关键词)
    ↓
/api/batch/create-direct
    ↓
检查 CONTENT_PIPELINE_ENABLED
    ↓
调用 Content Pipeline API
    ├─ 批量搜索 YouTube 和 Web
    ├─ 提取内容（字幕 + 文章）
    └─ 按关键词分组返回
    ↓
验证搜索结果
    ├─ 有内容 → 继续
    └─ 无内容 → 报错，禁止生成
    ↓
generateArticlesBatch()
    ├─ 为每个关键词查找对应内容
    └─ 传递给 generateArticleFromKeyword()
    ↓
buildArticlePrompt()
    ├─ 格式化提取的内容
    └─ 添加到 prompt
    ↓
OpenAI API 生成文章
    ↓
保存到数据库
```

## 日志输出示例

### 启用内容搜索
```
📦 处理游戏: Sorcerer Ascent (sorcerer-ascent)
✅ 游戏已创建: Sorcerer Ascent (ID: 123)

📡 启用内容搜索增强，为游戏 "Sorcerer Ascent" 批量搜索内容...
   关键词数量: 3
   关键词列表: beginner-guide, spell-combos, boss-strategies

   📡 批量搜索 3 个关键词
   📡 调用 Content Pipeline API（批量查询）
      - 查询数量: 3
      - 每个查询最多结果数: 2
      - 任务已创建: task_abc123
      ⏳ 进度: 33%
      ⏳ 进度: 66%
      ⏳ 进度: 100%
      ✅ 批量搜索完成

✅ 内容搜索完成
   - beginner-guide: 2 个内容源
   - spell-combos: 2 个内容源
   - boss-strategies: 1 个内容源
   将用于生成 3 篇文章

📦 开始批量生成 3 篇文章
   - 并发数: 3

📝 开始生成文章: beginner-guide - Sorcerer Ascent
   📚 使用 2 个源内容增强
✅ 文章生成成功: Beginner's Guide to Sorcerer Ascent (1800 tokens)
```

### 禁用内容搜索
```
📦 处理游戏: Sorcerer Ascent (sorcerer-ascent)
✅ 游戏已创建: Sorcerer Ascent (ID: 123)

ℹ️ Content Pipeline 已禁用 (CONTENT_PIPELINE_ENABLED=false)
   将使用标准流程生成文章（不使用搜索内容）

📦 开始批量生成 3 篇文章
   - 并发数: 3
```

### 搜索失败
```
📡 启用内容搜索增强，为游戏 "Sorcerer Ascent" 批量搜索内容...
   关键词数量: 3
   关键词列表: beginner-guide, spell-combos, boss-strategies

❌ 未找到任何相关内容，无法生成文章
Error: 未找到游戏 "Sorcerer Ascent" 的相关内容，无法生成文章
```

## 测试方法

### 1. 启动服务
```bash
# 启动 Next.js 开发服务器
npm run dev

# 启动 Content Pipeline 服务（另一个终端）
cd /path/to/content-pipeline
python -m uvicorn main:app --reload
```

### 2. 运行测试脚本
```bash
# 测试启用内容搜索
node test-content-pipeline.js

# 测试禁用内容搜索
CONTENT_PIPELINE_ENABLED=false node test-content-pipeline.js
```

### 3. 手动测试
```bash
curl -X POST http://localhost:3000/api/batch/create-direct \
  -H "Content-Type: application/json" \
  -d '{
    "games": [{
      "slug": "test-game",
      "title": "Test Game",
      "keywords": ["beginner-guide", "tips"]
    }]
  }'
```

## 验证清单

- [x] TypeScript 编译成功
- [x] 类型定义完整且正确
- [x] Content Pipeline 客户端实现
- [x] Prompt Builder 增强
- [x] 文章生成服务增强
- [x] API 路由集成
- [x] 环境变量配置
- [x] 文档完整
- [x] 测试脚本创建
- [x] 错误处理完善
- [x] 日志输出清晰

## 下一步

### 立即测试
1. 启动 Content Pipeline 服务
2. 启动 Next.js 开发服务器
3. 运行测试脚本验证功能

### 生产部署前
1. 确认 Content Pipeline 服务稳定运行
2. 配置生产环境变量
3. 进行端到端测试
4. 监控性能和错误率

### 未来优化
1. 添加搜索结果缓存
2. 实现更智能的内容选择
3. 支持更多内容源
4. 添加前端界面显示搜索状态
5. 实现内容质量评估

## 注意事项

1. **Content Pipeline 依赖**: 功能依赖 Content Pipeline 服务，确保服务可用
2. **Token 限制**: 注意 AI API 的 token 限制，已通过 `max_results=2` 和智能截断控制
3. **超时设置**: 默认超时 5 分钟，根据实际情况调整
4. **错误处理**: 搜索失败时会报错，禁止生成文章（根据用户要求）
5. **环境变量**: 确保所有环境变量正确配置

## 总结

本次实施成功为文章生成功能增加了自动内容搜索能力，通过集成 Content Pipeline 微服务实现了：

1. ✅ 自动搜索 YouTube 视频和 Web 文章
2. ✅ 提取真实内容（字幕 + 文章）
3. ✅ 基于真实内容生成更准确的文章
4. ✅ 批量处理（一次 API 调用）
5. ✅ 按关键词独立使用内容
6. ✅ 严格验证（搜索失败则报错）
7. ✅ 可选功能（可通过环境变量控制）
8. ✅ 完整的错误处理和日志
9. ✅ 详细的文档和测试脚本

所有代码已通过 TypeScript 编译验证，可以开始测试和部署。
