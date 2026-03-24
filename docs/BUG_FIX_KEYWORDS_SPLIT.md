# 🐛 Bug修复: keywords.split is not a function

## 问题描述

**错误信息**:
```
Runtime TypeError: game.keywords.split is not a function
at Module.generateMetadata (src/app/[gameSlug]/page.tsx:32:45)
```

**错误代码**:
```typescript
keywords: game.keywords ? game.keywords.split(',').map((k: string) => k.trim()) : [...]
```

## 原因分析

### 数据类型不匹配

在数据库中，`keywords` 字段的类型是 **数组** (`string[]`)：

```sql
-- Supabase数据库定义
keywords text[] DEFAULT '{}'::text[]
```

但代码试图对它调用 `.split()` 方法，这是 **字符串** 的方法。

### 为什么会出现这个问题？

1. **数据库存储**: `keywords` 在PostgreSQL中是 `text[]` 类型（数组）
2. **代码假设**: 代码假设 `keywords` 是逗号分隔的字符串
3. **类型冲突**: 数组没有 `.split()` 方法

## 解决方案

### 修复后的代码

```typescript
// 修复前 ❌
keywords: game.keywords ? game.keywords.split(',').map((k: string) => k.trim()) : [...]

// 修复后 ✅
keywords: game.keywords && Array.isArray(game.keywords)
  ? game.keywords
  : [game.title, 'Roblox', 'Wiki', 'Guide']
```

### 修复说明

1. **检查是否为数组**: 使用 `Array.isArray(game.keywords)` 检查
2. **直接使用**: 如果是数组，直接使用，不需要 split
3. **降级处理**: 如果不是数组或为空，使用默认值

## 相关代码位置

### ✅ 正确的用法（表单输入 → 数组）

这些地方的 `.split()` 是正确的，因为输入是字符串：

```typescript
// src/app/admin/articles/new/page.tsx:36
keywords: formData.keywords.split(',').map((k) => k.trim()).filter(Boolean)

// src/app/admin/articles/generate/page.tsx:78
keywords: formData.keywords.split(',').map((k) => k.trim()).filter(Boolean)

// src/app/api/generate/route.ts:18
keywords: keywords ? keywords.split(',').map((k: string) => k.trim()) : []

// src/components/admin/GameForm.tsx:33
keywords: formData.keywords.split(',').map(k => k.trim()).filter(Boolean)
```

**原因**: 表单输入是字符串（如 "keyword1, keyword2, keyword3"），需要转换为数组。

### ❌ 错误的用法（数据库读取 → 已是数组）

```typescript
// src/app/[gameSlug]/page.tsx:31 (已修复)
keywords: game.keywords && Array.isArray(game.keywords)
  ? game.keywords
  : [game.title, 'Roblox', 'Wiki', 'Guide']
```

**原因**: 从数据库读取的 `game.keywords` 已经是数组，不需要 split。

## 数据流程

### 创建/更新游戏

```
用户输入 (字符串)
  ↓
"keyword1, keyword2, keyword3"
  ↓
.split(',').map(k => k.trim())
  ↓
["keyword1", "keyword2", "keyword3"]
  ↓
存储到数据库 (text[] 类型)
```

### 读取游戏

```
从数据库读取
  ↓
keywords: ["keyword1", "keyword2", "keyword3"]  (已经是数组)
  ↓
直接使用，不需要 split ✅
```

## 类型定义

### 数据库类型

```sql
CREATE TABLE games (
  id uuid PRIMARY KEY,
  slug text UNIQUE NOT NULL,
  title text NOT NULL,
  keywords text[] DEFAULT '{}'::text[],  -- 数组类型
  ...
);
```

### TypeScript类型

```typescript
interface Game {
  id: string
  slug: string
  title: string
  keywords: string[]  // 数组类型，不是字符串
  ...
}
```

## 最佳实践

### 1. 类型检查

在处理 `keywords` 时，始终检查类型：

```typescript
// 好的做法 ✅
if (Array.isArray(keywords)) {
  // 已经是数组，直接使用
  return keywords
} else if (typeof keywords === 'string') {
  // 是字符串，需要split
  return keywords.split(',').map(k => k.trim())
} else {
  // 其他情况，返回默认值
  return []
}
```

### 2. 统一处理函数

创建一个工具函数来处理 keywords：

```typescript
// src/lib/utils/keywords.ts
export function normalizeKeywords(
  keywords: string | string[] | null | undefined
): string[] {
  if (!keywords) return []
  if (Array.isArray(keywords)) return keywords
  if (typeof keywords === 'string') {
    return keywords.split(',').map(k => k.trim()).filter(Boolean)
  }
  return []
}

// 使用
keywords: normalizeKeywords(game.keywords)
```

### 3. 表单处理

表单输入始终是字符串，需要转换：

```typescript
// 表单提交
const formData = {
  keywords: "keyword1, keyword2, keyword3"  // 字符串
}

// 转换为数组后再保存
const gameData = {
  keywords: formData.keywords.split(',').map(k => k.trim()).filter(Boolean)
}
```

## 测试验证

### 测试用例

```typescript
// 测试数组输入
const game1 = { keywords: ["keyword1", "keyword2"] }
console.log(normalizeKeywords(game1.keywords))
// 输出: ["keyword1", "keyword2"]

// 测试字符串输入
const game2 = { keywords: "keyword1, keyword2" }
console.log(normalizeKeywords(game2.keywords))
// 输出: ["keyword1", "keyword2"]

// 测试空值
const game3 = { keywords: null }
console.log(normalizeKeywords(game3.keywords))
// 输出: []
```

## 总结

### 问题根源
- 数据库中 `keywords` 是数组类型
- 代码假设它是字符串类型
- 类型不匹配导致运行时错误

### 解决方法
- 检查 `keywords` 是否为数组
- 如果是数组，直接使用
- 如果是字符串，才使用 `.split()`

### 预防措施
- 使用 TypeScript 类型检查
- 创建统一的工具函数
- 在关键位置添加类型断言

---

**修复文件**: `src/app/[gameSlug]/page.tsx`
**修复时间**: 2026-02-04
**状态**: ✅ 已修复
