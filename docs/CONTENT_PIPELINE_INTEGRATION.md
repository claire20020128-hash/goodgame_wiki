# Content Pipeline 集成文档

## 概述

本项目已集成 Content Pipeline 微服务，为文章生成功能增加了自动内容搜索能力。系统会根据游戏标题和关键词自动搜索 YouTube 视频和 Web 文章，提取真实内容后生成更准确、更详细的游戏攻略文章。

## 功能特点

1. **自动搜索** - 根据关键词自动搜索 YouTube 视频和 Web 文章
2. **内容增强** - 基于真实的视频字幕和文章内容生成更好的文章
3. **批量处理** - 一次 API 调用处理多个关键词，按关键词分组返回结果
4. **可选功能** - 可以通过环境变量启用/禁用内容搜索
5. **严格验证** - 如果搜索不到内容，将直接报错，禁止生成文章

## 环境变量配置

在 `.env.local` 中添加以下配置：

```bash
# Content Pipeline API 配置
CONTENT_PIPELINE_URL=http://localhost:8000          # API 端点
CONTENT_PIPELINE_TIMEOUT=300000                     # 超时时间（5分钟）
CONTENT_PIPELINE_ENABLED=true                       # 是否启用
CONTENT_PIPELINE_MAX_RESULTS=2                      # 每个关键词最多结果数
```

### 配置说明

- **CONTENT_PIPELINE_URL**: Content Pipeline 微服务的 API 端点
- **CONTENT_PIPELINE_TIMEOUT**: 任务超时时间（毫秒），默认 300000ms（5分钟）
- **CONTENT_PIPELINE_ENABLED**: 是否启用内容搜索功能
  - `true`: 启用（默认），搜索失败时报错，禁止生成文章
  - `false`: 禁用，使用原有逻辑生成文章（不使用搜索内容）
- **CONTENT_PIPELINE_MAX_RESULTS**: 每个关键词最多返回的内容数量，默认 2（避免 token 爆炸）

## 使用方式

### 标准用法（启用内容搜索）

```json
POST /api/batch/create-direct
{
  "games": [{
    "slug": "sorcerer-ascent",
    "title": "Sorcerer Ascent",
    "description": "A magical roguelike adventure",
    "keywords": ["beginner-guide", "spell-combos", "boss-strategies"]
  }]
}
```

**处理流程：**

1. 创建/更新游戏记录
2. 批量搜索内容（一次 API 调用）
   - 查询 1: "Sorcerer Ascent beginner-guide"
   - 查询 2: "Sorcerer Ascent spell-combos"
   - 查询 3: "Sorcerer Ascent boss-strategies"
3. API 返回按关键词分组的结果
4. 为每个关键词生成文章（只使用该关键词对应的内容）
5. 保存文章到数据库

**日志输出示例：**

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

📝 开始生成文章: spell-combos - Sorcerer Ascent
   📚 使用 2 个源内容增强
✅ 文章生成成功: Mastering Spell Combos (1600 tokens)

📝 开始生成文章: boss-strategies - Sorcerer Ascent
   📚 使用 1 个源内容增强
✅ 文章生成成功: Boss Battle Strategies (1200 tokens)

✅ 批量生成完成: 3/3 成功
```

### 禁用内容搜索

设置环境变量：

```bash
CONTENT_PIPELINE_ENABLED=false
```

**处理流程：**

1. 创建/更新游戏记录
2. 跳过内容搜索
3. 使用原有逻辑生成文章（不使用搜索内容）
4. 保存文章到数据库

**日志输出示例：**

```
📦 处理游戏: Sorcerer Ascent (sorcerer-ascent)
✅ 游戏已创建: Sorcerer Ascent (ID: 123)

ℹ️ Content Pipeline 已禁用 (CONTENT_PIPELINE_ENABLED=false)
   将使用标准流程生成文章（不使用搜索内容）

📦 开始批量生成 3 篇文章
   - 并发数: 3

📝 开始生成文章: beginner-guide - Sorcerer Ascent
✅ 文章生成成功: Beginner's Guide to Sorcerer Ascent (1200 tokens)
...
```

## 错误处理

### 搜索失败（搜不到内容）

**行为：** 直接报错，禁止生成文章

```
❌ 未找到任何相关内容，无法生成文章
Error: 未找到游戏 "Sorcerer Ascent" 的相关内容，无法生成文章
```

### Content Pipeline 不可用

**行为：** 直接报错，禁止生成文章

```
❌ Content Pipeline 调用失败，无法生成文章: Connection refused
Error: Content Pipeline 调用失败: Connection refused
```

### 任务超时

**行为：** 直接报错，禁止生成文章

```
❌ Content Pipeline 调用失败，无法生成文章: Content Pipeline 任务超时 (300000ms)
Error: Content Pipeline 调用失败: Content Pipeline 任务超时 (300000ms)
```

## API 响应格式

### Content Pipeline API

**请求：**

```json
POST /api/v1/pipeline
{
  "queries": [
    "Sorcerer Ascent beginner-guide",
    "Sorcerer Ascent spell-combos",
    "Sorcerer Ascent boss-strategies"
  ],
  "search_youtube": true,
  "search_web": true,
  "extract_youtube": true,
  "extract_web": true,
  "max_results": 2,
  "max_retries": 2
}
```

**响应（创建任务）：**

```json
{
  "task_id": "abc123",
  "status": "pending"
}
```

**轮询状态：**

```
GET /api/v1/tasks/abc123
```

**响应（完成）：**

```json
{
  "task_id": "abc123",
  "status": "completed",
  "result": {
    "beginner-guide": [
      {
        "id": "ec-001",
        "source": "youtube",
        "title": "Beginner's Guide to Sorcerer Ascent",
        "url": "https://youtube.com/watch?v=...",
        "content": "Welcome to this guide...",
        "metadata": {
          "video_id": "...",
          "channel": "GameGuides",
          "duration": "10:30"
        }
      },
      {
        "id": "ec-002",
        "source": "web",
        "title": "Sorcerer Ascent Beginner Tips",
        "url": "https://example.com/guide",
        "content": "This guide covers...",
        "metadata": {
          "domain": "example.com"
        }
      }
    ],
    "spell-combos": [
      {
        "id": "ec-003",
        "source": "youtube",
        "title": "Best Spell Combos",
        "url": "https://youtube.com/watch?v=...",
        "content": "In this video...",
        "metadata": {
          "duration": "8:45"
        }
      }
    ],
    "boss-strategies": [
      {
        "id": "ec-004",
        "source": "web",
        "title": "Boss Fight Strategies",
        "url": "https://example.com/boss",
        "content": "Here are the strategies...",
        "metadata": {}
      }
    ]
  }
}
```

## 技术实现

### 文件结构

```
src/
├── lib/
│   ├── supabase/
│   │   └── types.ts                          # 类型定义（新增 ExtractedContent 等）
│   ├── services/
│   │   ├── content-pipeline-client.ts        # Content Pipeline 客户端（新增）
│   │   └── article-generator.ts              # 文章生成服务（增强）
│   └── prompts/
│       └── article-prompt-builder.ts         # Prompt 构建器（增强）
└── app/
    └── api/
        └── batch/
            └── create-direct/
                └── route.ts                   # 批量创建 API（集成）
```

### 关键组件

#### 1. Content Pipeline 客户端

**文件：** `src/lib/services/content-pipeline-client.ts`

**功能：**
- 调用 Content Pipeline `/api/v1/pipeline` API
- 批量搜索 YouTube 和 Web 内容
- 轮询任务状态直到完成
- 解析结果并按关键词分组

**关键方法：**
```typescript
async searchAndExtractBatch(
  gameTitle: string,
  keywords: string[]
): Promise<Map<string, ExtractedContent[]>>
```

#### 2. Prompt Builder

**文件：** `src/lib/prompts/article-prompt-builder.ts`

**功能：**
- 格式化提取的内容为 Markdown
- 添加源信息（标题、URL、类型、元数据）
- 智能截断（最大 3000 字符/来源）
- 添加使用指南

**关键方法：**
```typescript
function formatExtractedContent(contents: ExtractedContent[]): string
```

#### 3. 文章生成服务

**文件：** `src/lib/services/article-generator.ts`

**功能：**
- 接收提取的内容
- 传递给 Prompt Builder
- 调用 AI 生成文章

**关键方法：**
```typescript
async function generateArticleFromKeyword(
  gameInfo: BatchGameInput,
  keyword: string,
  extractedContent?: ExtractedContent[]
): Promise<BatchArticleInput>

async function generateArticlesBatch(
  gameInfo: BatchGameInput,
  keywords: string[],
  concurrency?: number,
  extractedContentMap?: Map<string, ExtractedContent[]>
): Promise<BatchArticleInput[]>
```

#### 4. 批量创建 API

**文件：** `src/app/api/batch/create-direct/route.ts`

**功能：**
- 检查是否启用 Content Pipeline
- 批量搜索内容
- 验证搜索结果（搜不到内容则报错）
- 传递给文章生成服务

## 性能优化

### 批量处理

- **一次 API 调用**：所有关键词在一次 API 调用中处理
- **按关键词分组**：API 返回按关键词分组的结果
- **独立使用**：每个关键词只使用自己对应的内容

### Token 控制

- **限制结果数量**：`max_results=2`（每个关键词最多 2 个内容源）
- **智能截断**：每个内容源最多 3000 字符
- **避免重复**：每个关键词独立使用自己的内容

### 并发生成

- **批量并发**：多个文章同时生成
- **可配置并发数**：通过 `BATCH_GENERATION_CONCURRENCY` 配置

## 测试建议

### 测试用例 1：标准流程（启用内容搜索）

**输入：**
```json
{
  "games": [{
    "slug": "test-game",
    "title": "Test Game",
    "keywords": ["beginner-guide", "tips", "strategies"]
  }]
}
```

**预期：**
- 批量搜索 3 个关键词
- API 返回按关键词分组的结果
- 每个关键词有 1-2 个内容源
- 生成 3 篇文章，每篇只使用自己的内容源

### 测试用例 2：单个关键词

**输入：**
```json
{
  "games": [{
    "slug": "test-game",
    "title": "Test Game",
    "keywords": ["guide"]
  }]
}
```

**预期：**
- 搜索 1 个关键词
- guide: 1-2 个内容源
- 生成 1 篇文章

### 测试用例 3：禁用内容搜索

**环境变量：**
```bash
CONTENT_PIPELINE_ENABLED=false
```

**预期：**
- 跳过内容搜索
- 使用原有逻辑生成文章

### 测试用例 4：搜索失败

**场景：** Content Pipeline 不可用或搜不到内容

**预期：**
- 直接报错
- 禁止生成文章
- 返回错误信息

## 故障排查

### 问题 1：Content Pipeline 连接失败

**症状：**
```
❌ Content Pipeline 调用失败: Connection refused
```

**解决方案：**
1. 检查 Content Pipeline 服务是否运行
2. 检查 `CONTENT_PIPELINE_URL` 配置是否正确
3. 检查网络连接

### 问题 2：任务超时

**症状：**
```
❌ Content Pipeline 任务超时 (300000ms)
```

**解决方案：**
1. 增加 `CONTENT_PIPELINE_TIMEOUT` 值
2. 减少 `CONTENT_PIPELINE_MAX_RESULTS` 值
3. 检查 Content Pipeline 服务性能

### 问题 3：搜索无结果

**症状：**
```
❌ 未找到任何相关内容，无法生成文章
```

**解决方案：**
1. 检查游戏标题和关键词是否正确
2. 尝试使用更通用的关键词
3. 检查 Content Pipeline 搜索配置

### 问题 4：Token 超限

**症状：**
AI API 返回 token 超限错误

**解决方案：**
1. 减少 `CONTENT_PIPELINE_MAX_RESULTS` 值（默认 2）
2. 调整 `formatExtractedContent` 中的截断长度（默认 3000）
3. 增加 `AI_MAX_TOKENS` 值

## 未来优化

1. **搜索结果缓存** - 缓存搜索结果，避免重复搜索
2. **更智能的内容选择** - 基于相关性评分选择最佳内容
3. **支持更多内容源** - 添加更多内容源（Reddit、Discord 等）
4. **前端界面** - 显示搜索状态和进度
5. **内容质量评估** - 评估提取内容的质量和相关性

## 总结

通过集成 Content Pipeline 微服务，系统现在能够：

1. ✅ 自动搜索 YouTube 视频和 Web 文章
2. ✅ 提取真实内容（字幕 + 文章）
3. ✅ 基于真实内容生成更准确的文章
4. ✅ 批量处理多个关键词（一次 API 调用）
5. ✅ 按关键词独立使用内容（避免 token 爆炸）
6. ✅ 严格验证（搜不到内容则报错）
7. ✅ 可选功能（可通过环境变量启用/禁用）

这大大提升了文章生成的质量和准确性，为用户提供了更有价值的游戏攻略内容。
