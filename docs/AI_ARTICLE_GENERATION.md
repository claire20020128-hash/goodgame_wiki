# AI文章生成功能使用指南

## 概述

本项目使用OpenAI API（GPT-4o）自动生成高质量的游戏攻略文章。文章生成功能基于参考项目AnimeParadox的prompt模板，确保生成的内容符合SEO标准，结构完整，可读性强。

## 功能特点

- ✅ 使用专业的SEO优化prompt模板
- ✅ 支持批量生成文章
- ✅ 自动重试机制（3次）
- ✅ 速率限制处理
- ✅ Token使用统计
- ✅ 错误处理和降级方案
- ✅ 并发控制

## 配置步骤

### 1. 获取OpenAI API密钥

1. 访问 [OpenAI Platform](https://platform.openai.com/api-keys)
2. 登录或注册账号
3. 创建新的API密钥
4. 复制密钥（只显示一次，请妥善保管）

### 2. 配置环境变量

复制 `.env.example` 到 `.env.local`:

```bash
cp .env.example .env.local
```

编辑 `.env.local`，填入你的API密钥:

```bash
# OpenAI API 配置
OPENAI_API_KEY=sk-proj-xxxxxxxxxxxxx  # 替换为你的真实API密钥
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-4o
OPENAI_MAX_TOKENS=4000
OPENAI_TEMPERATURE=0.7
```

### 3. 安装依赖

```bash
npm install
```

### 4. 启动开发服务器

```bash
npm run dev
```

## 使用方法

### 方式1: 通过Web界面（推荐）

1. 访问 `http://localhost:3000/admin/batch`
2. 粘贴游戏数据JSON:

```json
{
  "games": [
    {
      "slug": "test-game",
      "title": "测试游戏",
      "description": "这是一个测试游戏的描述",
      "category": "RPG",
      "keywords": ["新手攻略", "角色养成", "装备系统"]
    }
  ]
}
```

3. 点击"生成文章预览"查看生成效果
4. 确认无误后点击"直接创建到数据库"

### 方式2: 通过API调用

#### 生成文章预览（不保存到数据库）

```bash
curl -X POST http://localhost:3000/api/batch/generate \
  -H "Content-Type: application/json" \
  -d '{
    "games": [
      {
        "slug": "test-game",
        "title": "测试游戏",
        "description": "游戏描述",
        "keywords": ["新手攻略"]
      }
    ]
  }'
```

#### 直接创建到数据库

```bash
curl -X POST http://localhost:3000/api/batch/create-direct \
  -H "Content-Type: application/json" \
  -d '{
    "games": [
      {
        "slug": "test-game",
        "title": "测试游戏",
        "description": "游戏描述",
        "keywords": ["新手攻略"]
      }
    ]
  }'
```

## 文章生成流程

1. **构建Prompt**: 使用 `article-prompt-builder.ts` 构建prompt
2. **调用AI**: 通过 `openai-client.ts` 调用OpenAI API
3. **重试机制**: 失败时自动重试3次，指数退避
4. **提取内容**: 从生成的Markdown中提取标题和描述
5. **返回结果**: 返回完整的文章数据

## 成本估算

- **模型**: GPT-4o
- **价格**:
  - Input: $5/1M tokens
  - Output: $15/1M tokens
- **每篇文章**: 约3000-4000 tokens
- **估算成本**: 每篇文章约 $0.05-0.08

### 示例计算

生成100篇文章:
- Input tokens: 100 × 2000 = 200,000 tokens
- Output tokens: 100 × 2000 = 200,000 tokens
- 成本: (200k × $5 + 200k × $15) / 1M = $4

## 文章质量标准

生成的文章包含以下结构（基于prompt模板）:

- ✅ SEO优化的标题和描述
- ✅ 完整的文章结构（标题、简介、主体、总结）
- ✅ Markdown格式
- ✅ 代码块和表格支持
- ✅ 内部链接优化
- ✅ 关键词密度控制

## 错误处理

### 常见错误及解决方案

#### 1. API密钥错误

```
Error: OPENAI_API_KEY environment variable is not set
```

**解决**: 检查 `.env.local` 文件是否正确配置了 `OPENAI_API_KEY`

#### 2. 速率限制

```
Error: 429 - Rate limit exceeded
```

**解决**: 系统会自动重试，等待时间会指数增长（2s, 4s, 8s）

#### 3. 网络超时

```
Error: Request timeout
```

**解决**: 检查网络连接，系统会自动重试

#### 4. Token超限

```
Warning: Response truncated due to length limit
```

**解决**: 增加 `OPENAI_MAX_TOKENS` 的值（最大8192）

## 性能优化建议

### 1. 批量处理

使用并发控制避免速率限制:

```typescript
// 在 openai-client.ts 中已实现
const results = await client.generateArticlesBatch(prompts, 3) // 3个并发
```

### 2. 缓存机制

对于相同的关键词，可以缓存生成结果:

```typescript
// TODO: 实现Redis缓存
const cacheKey = `article:${game.slug}:${keyword}`
const cached = await redis.get(cacheKey)
if (cached) return JSON.parse(cached)
```

### 3. 队列系统

对于大批量生成，建议使用队列系统:

```typescript
// TODO: 实现Bull队列
await articleQueue.add('generate', { gameInfo, keyword })
```

## 监控和日志

生成过程中会输出详细日志:

```
📝 开始生成文章: 新手攻略 - 测试游戏
🤖 调用OpenAI API (尝试 1/3)...
✅ 文章生成成功: 新手攻略完全指南 (3245 tokens)
```

## 故障排查

### 检查API连接

```bash
curl https://api.openai.com/v1/models \
  -H "Authorization: Bearer $OPENAI_API_KEY"
```

### 查看日志

开发环境下，所有日志会输出到控制台。生产环境建议配置日志服务。

### 测试单个文章生成

```bash
# 使用单个关键词测试
curl -X POST http://localhost:3000/api/batch/generate \
  -H "Content-Type: application/json" \
  -d '{
    "games": [{
      "slug": "test",
      "title": "测试",
      "keywords": ["测试关键词"]
    }]
  }'
```

## 最佳实践

1. **先小批量测试**: 使用1-2个关键词测试效果
2. **监控成本**: 定期检查OpenAI使用情况
3. **备份数据**: 生成前备份数据库
4. **错误处理**: 记录失败的关键词，稍后重试
5. **质量检查**: 生成后人工审核文章质量

## 技术架构

```
src/
├── lib/
│   ├── prompts/
│   │   ├── article-generation-prompt.txt    # Prompt模板（从AnimeParadox复制）
│   │   └── article-prompt-builder.ts        # Prompt构建函数
│   └── ai/
│       └── openai-client.ts                 # OpenAI客户端
└── app/
    └── api/
        └── batch/
            ├── generate/route.ts            # 生成预览API
            └── create-direct/route.ts       # 直接创建API
```

## 注意事项

1. **不要修改prompt模板**: `article-generation-prompt.txt` 是从参考项目复制的，只修改输入数据结构
2. **API密钥安全**: 不要将 `.env.local` 提交到Git
3. **成本控制**: 大批量生成前先估算成本
4. **质量优先**: 生成后需要人工审核

## 支持

如有问题，请查看:
- [OpenAI API文档](https://platform.openai.com/docs)
- [项目Issues](https://github.com/your-repo/issues)
