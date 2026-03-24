# Content Pipeline 快速参考

## 快速启动

### 1. 配置环境变量
```bash
# .env.local
CONTENT_PIPELINE_URL=http://localhost:8000
CONTENT_PIPELINE_TIMEOUT=300000
CONTENT_PIPELINE_ENABLED=true
CONTENT_PIPELINE_MAX_RESULTS=2
```

### 2. 启动服务
```bash
# 终端 1: 启动 Content Pipeline
cd /path/to/content-pipeline
python -m uvicorn main:app --reload

# 终端 2: 启动 Next.js
npm run dev
```

### 3. 测试
```bash
# 运行测试脚本
node test-content-pipeline.js
```

## 使用方式

### 启用内容搜索（默认）
```bash
CONTENT_PIPELINE_ENABLED=true
```

**行为:**
- 自动搜索 YouTube 和 Web 内容
- 搜索失败或无结果时报错，禁止生成文章
- 基于真实内容生成文章

### 禁用内容搜索
```bash
CONTENT_PIPELINE_ENABLED=false
```

**行为:**
- 跳过内容搜索
- 使用原有逻辑生成文章

## API 调用示例

```bash
curl -X POST http://localhost:3000/api/batch/create-direct \
  -H "Content-Type: application/json" \
  -d '{
    "games": [{
      "slug": "test-game",
      "title": "Test Game",
      "description": "A test game",
      "keywords": ["beginner-guide", "tips", "strategies"]
    }]
  }'
```

## 环境变量说明

| 变量 | 默认值 | 说明 |
|------|--------|------|
| `CONTENT_PIPELINE_URL` | `http://localhost:8000` | Content Pipeline API 端点 |
| `CONTENT_PIPELINE_TIMEOUT` | `300000` | 超时时间（毫秒） |
| `CONTENT_PIPELINE_ENABLED` | `true` | 是否启用内容搜索 |
| `CONTENT_PIPELINE_MAX_RESULTS` | `2` | 每个关键词最多结果数 |

## 常见问题

### Q: Content Pipeline 连接失败
**A:** 检查服务是否运行，URL 是否正确

### Q: 任务超时
**A:** 增加 `CONTENT_PIPELINE_TIMEOUT` 或减少 `CONTENT_PIPELINE_MAX_RESULTS`

### Q: 搜索无结果
**A:** 检查关键词是否正确，或尝试更通用的关键词

### Q: Token 超限
**A:** 减少 `CONTENT_PIPELINE_MAX_RESULTS` 值

## 文件位置

- **类型定义**: `src/lib/supabase/types.ts`
- **客户端**: `src/lib/services/content-pipeline-client.ts`
- **Prompt Builder**: `src/lib/prompts/article-prompt-builder.ts`
- **文章生成**: `src/lib/services/article-generator.ts`
- **API 路由**: `src/app/api/batch/create-direct/route.ts`
- **完整文档**: `CONTENT_PIPELINE_INTEGRATION.md`
- **实施总结**: `IMPLEMENTATION_SUMMARY.md`
- **测试脚本**: `test-content-pipeline.js`

## 日志关键词

- `📡 启用内容搜索增强` - 开始搜索
- `✅ 内容搜索完成` - 搜索成功
- `❌ 未找到任何相关内容` - 搜索无结果
- `❌ Content Pipeline 调用失败` - 搜索失败
- `📚 使用 X 个源内容增强` - 使用内容生成
- `ℹ️ Content Pipeline 已禁用` - 功能已禁用

## 支持

- 查看完整文档: `CONTENT_PIPELINE_INTEGRATION.md`
- 查看实施总结: `IMPLEMENTATION_SUMMARY.md`
- 运行测试脚本: `node test-content-pipeline.js`
