# 游戏 Wiki 项目 - Claude 指南

## 最近修复的 Bug

### 2026-02-06: 文章生成失败后仍然存入数据库

**问题**：
- 当 AI API 调用失败时（如 `fetch failed`），文章生成失败
- 但失败的文章仍然被保存到数据库中，内容为错误提示
- 用户看到数据库中有无效的文章

**根本原因**：
1. `article-generator.ts` 在生成失败时返回包含错误信息的文章对象
2. `create-direct` API 没有过滤失败的文章，直接全部保存

**解决方案**：
1. 在保存前检查文章内容是否包含 `⚠️ 文章生成失败` 标记
2. 过滤掉失败的文章，只保存成功生成的文章
3. 添加统计信息，告知用户成功/失败数量

**修改的文件**：
- `src/app/api/batch/create-direct/route.ts`: 添加失败文章过滤逻辑
- `src/components/admin/batch/BatchCreate.tsx`: 显示生成统计信息

**测试方法**：
```bash
# 1. 临时修改 AI API URL 为无效地址（模拟失败）
# 2. 提交批量创建
# 3. 验证：失败的文章不会保存到数据库
# 4. 前端显示：⚠️ 部分文章生成失败（X/Y）
```

---

## 重要 Bug 案例分析

### 案例：关键词重复检测的误报问题

**日期**: 2026-02-06

#### 问题描述

用户在批量创建页面提交 "Sorcerer Ascent" 游戏时，遇到错误提示："错误：没有需要生成的新关键词"。

用户困惑：
- 认为系统没有检测到关键词重复
- 不明白为什么不能提交
- 之前明明没有这个关键词

#### 根本原因分析

通过数据库查询发现：

```sql
-- 查询结果：数据库中只有这两个游戏
SELECT id, slug, title FROM games;
-- 结果：
-- 1. anime-reversal
-- 2. anime-paradox

-- Sorcerer Ascent 游戏根本不存在！
SELECT * FROM games WHERE slug = 'sorcerer-ascent';
-- 结果：空
```

**关键发现**：
1. 数据库中**没有** `sorcerer-ascent` 这个游戏
2. 因此也**不可能有**该游戏的任何文章
3. 所有关键词都应该是"新的"，不应该被标记为"已存在"

#### 代码逻辑问题

查看 `/api/batch/check-keywords/route.ts` (第 30-71 行)：

```typescript
for (const item of keywords) {
  // 1. 查找游戏ID
  const { data: game, error: gameError } = await supabaseServer
    .from('games')
    .select('id')
    .eq('slug', item.gameSlug)
    .single()

  if (gameError || !game) {
    // ❌ 问题：游戏不存在时，标记为 'game_not_found'
    results.push({
      gameSlug: item.gameSlug,
      keyword: item.keyword,
      status: 'game_not_found'  // 这个状态前端如何处理？
    })
    continue
  }

  // 2. 检查是否已有该关键词的文章
  const { data: articles } = await supabaseServer
    .from('articles')
    .select('*')
    .eq('game_id', game.id)
    .contains('keywords', [item.keyword])
    .limit(1)

  results.push({
    gameSlug: item.gameSlug,
    keyword: item.keyword,
    status: articles && articles.length > 0 ? 'exists' : 'new',
    existingArticle: articles && articles.length > 0 ? articles[0] : undefined
  })
}
```

#### 前端处理逻辑问题

查看 `BatchCreate.tsx` (第 136-148 行)：

```typescript
const updatedData = initialData.map(game => {
  const keywordsWithStatus = game.keywordsWithStatus.map(kw => {
    const result = checkResult.results.find(
      (r: KeywordCheckResult) => r.gameSlug === game.slug && r.keyword === kw.keyword
    )
    return {
      keyword: kw.keyword,
      // ❌ 问题：没有处理 'game_not_found' 状态
      status: result?.status === 'exists' ? 'exists' : 'new',
      existingArticle: result?.existingArticle
    } as KeywordWithStatus
  })
  return { ...game, keywordsWithStatus }
})
```

**逻辑漏洞**：
1. 后端返回 `status: 'game_not_found'`
2. 前端只判断 `result?.status === 'exists'`
3. 如果 `status` 是 `'game_not_found'`，条件为 `false`，所以设置为 `'new'`
4. 这个逻辑是**正确的**！

#### 真正的问题在哪里？

让我重新分析...

**可能的情况**：

1. **游戏 slug 不匹配**
   - 用户输入的 JSON 中游戏 slug 可能不是 `sorcerer-ascent`
   - 可能是其他已存在的游戏（如 `anime-paradox`）
   - 关键词确实已经存在于该游戏中

2. **关键词大小写或格式问题**
   - PostgreSQL 的 `contains` 操作符是**精确匹配**
   - 但可能存在大小写或空格差异

3. **前端显示问题**
   - 用户看到的游戏名称可能与实际 slug 不同
   - 需要查看用户实际输入的 JSON 数据

#### 需要用户提供的信息

1. **实际输入的 JSON 数据**
   ```json
   {
     "games": [
       {
         "slug": "???",  // 实际的 slug 是什么？
         "title": "Sorcerer Ascent",
         "keywords": ["???"]  // 实际的关键词是什么？
       }
     ]
   }
   ```

2. **浏览器控制台日志**
   - 打开浏览器开发者工具
   - 查看 Network 标签
   - 找到 `/api/batch/check-keywords` 请求
   - 查看请求和响应内容

3. **截图中的完整信息**
   - 游戏卡片中显示的 slug
   - 关键词列表及其状态（红色/绿色）

#### 临时解决方案

在确认问题之前，用户可以：

1. **检查游戏是否存在**
   ```typescript
   // 在批量创建页面，先查询游戏是否存在
   const { data: game } = await supabase
     .from('games')
     .select('id, slug, title')
     .eq('slug', 'sorcerer-ascent')
     .single()

   if (!game) {
     console.log('游戏不存在，需要先创建游戏')
   }
   ```

2. **先创建游戏，再创建文章**
   - 如果游戏不存在，先在游戏管理页面创建游戏
   - 然后再使用批量创建功能

3. **使用正确的游戏 slug**
   - 确认 JSON 中的 `slug` 字段与数据库中的游戏 slug 完全一致
   - 注意大小写和连字符

#### 改进建议

1. **改进错误提示**
   ```typescript
   if (gamesToSubmit.length === 0) {
     const totalKeywords = editableData.reduce(
       (sum, game) => sum + game.keywordsWithStatus.length, 0
     )
     const existingKeywords = editableData.reduce(
       (sum, game) => sum + game.keywordsWithStatus.filter(k => k.status === 'exists').length, 0
     )
     const gameNotFoundKeywords = editableData.reduce(
       (sum, game) => sum + game.keywordsWithStatus.filter(k => k.status === 'game_not_found').length, 0
     )

     const errors = []

     if (existingKeywords > 0) {
       errors.push(`${existingKeywords}/${totalKeywords} 个关键词已存在文章`)
       errors.push('💡 点击"移除所有重复关键词"按钮清理')
     }

     if (gameNotFoundKeywords > 0) {
       errors.push(`${gameNotFoundKeywords}/${totalKeywords} 个关键词的游戏不存在`)
       errors.push('💡 请先在游戏管理页面创建对应的游戏')
     }

     if (errors.length === 0) {
       errors.push('没有需要生成的新关键词')
     }

     setErrors(errors)
     setIsSubmitting(false)
     return
   }
   ```

2. **前端正确处理 game_not_found 状态**
   ```typescript
   const updatedData = initialData.map(game => {
     const keywordsWithStatus = game.keywordsWithStatus.map(kw => {
       const result = checkResult.results.find(
         (r: KeywordCheckResult) => r.gameSlug === game.slug && r.keyword === kw.keyword
       )

       let status: 'new' | 'exists' | 'game_not_found' = 'new'
       if (result) {
         if (result.status === 'exists') {
           status = 'exists'
         } else if (result.status === 'game_not_found') {
           status = 'game_not_found'
         }
       }

       return {
         keyword: kw.keyword,
         status,
         existingArticle: result?.existingArticle
       } as KeywordWithStatus
     })
     return { ...game, keywordsWithStatus }
   })
   ```

3. **UI 上区分不同状态**
   ```tsx
   {kw.status === 'exists' && (
     <span className="text-red-400">🔴 已存在</span>
   )}
   {kw.status === 'new' && (
     <span className="text-green-400">🟢 新关键词</span>
   )}
   {kw.status === 'game_not_found' && (
     <span className="text-yellow-400">⚠️ 游戏不存在</span>
   )}
   ```

#### 数据库当前状态

```
游戏列表：
1. anime-reversal (ID: 62d0383a-64d7-491f-9bf1-36d014dd6016)
2. anime-paradox (ID: 329dfdb2-1e5c-4075-8766-39e8564cd534)

文章列表：
1. Anime Reversal Tier List (关键词: ["anime reversal tier list"])
2. Anime Reversal Codes (关键词: ["anime reversal codes"])
3. Anime Paradox Wiki (关键词: ["anime paradox wiki"])
4. Anime Paradox Tier List (关键词: ["anime paradox tier list"])
5. Anime Paradox Codes (关键词: ["anime paradox codes"])
```

#### 下一步行动

1. **请用户提供实际输入的 JSON 数据**
2. **查看浏览器控制台的 API 请求/响应**
3. **确认游戏 slug 是否正确**
4. **如果游戏不存在，先创建游戏**

---

## 项目配置

### Supabase 配置
- Project ID: `euqhubyjanqfvohxrrjl`
- URL: `https://euqhubyjanqfvohxrrjl.supabase.co`

### 数据库表结构

#### games 表
- `id`: UUID (主键)
- `slug`: TEXT (唯一，用于 URL)
- `title`: TEXT (游戏标题)
- `created_at`: TIMESTAMP

#### articles 表
- `id`: UUID (主键)
- `game_id`: UUID (外键 -> games.id)
- `title`: TEXT (文章标题)
- `slug`: TEXT (唯一，用于 URL)
- `keywords`: TEXT[] (关键词数组)
- `created_at`: TIMESTAMP

### 关键词检查逻辑

```typescript
// 检查关键词是否存在
.contains('keywords', [keyword])

// 注意：这是精确匹配，大小写敏感
// 例如：
// - "Anime Paradox" ≠ "anime paradox"
// - "Anime  Paradox" ≠ "Anime Paradox" (双空格 vs 单空格)
```

## 开发规范

### 错误信息设计原则

1. **说明问题**: 清楚告诉用户发生了什么
2. **提供数据**: 显示具体的统计信息
3. **给出方案**: 告诉用户如何解决
4. **友好语气**: 使用表情符号和友好的措辞

### 状态处理

所有可能的状态都应该在前端明确处理：
- ✅ `'new'`: 新关键词
- ✅ `'exists'`: 已存在
- ⚠️ `'game_not_found'`: 游戏不存在（需要改进处理）

### 调试技巧

1. **使用 Supabase MCP 工具查询数据库**
   ```typescript
   mcp__supabase__execute_sql({
     project_id: "euqhubyjanqfvohxrrjl",
     query: "SELECT * FROM games WHERE slug = 'xxx'"
   })
   ```

2. **查看浏览器控制台**
   - Network 标签查看 API 请求/响应
   - Console 标签查看日志输出

3. **添加详细日志**
   ```typescript
   console.log('检查关键词:', { gameSlug, keyword, result })
   ```
