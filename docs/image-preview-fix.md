# 图片预览功能修复说明

## 问题描述

### 问题 1: Next.js Image 配置错误
当用户输入未配置的外部图片 URL（如 `https://example.com/image.jpg`）时，Next.js Image 组件会报错：

```
Invalid src prop (https://example.com/image.jpg) on `next/image`,
hostname "example.com" is not configured under images in your `next.config.js`
```

### 问题 2: DOM 操作错误
在 `onError` 处理函数中直接操作 DOM 导致 React 错误：

```
Failed to execute 'removeChild' on 'Node':
The node to be removed is not a child of this node.
```

## 解决方案

### 1. 智能图片组件选择

添加了 `isConfiguredDomain()` 函数来判断 URL 是否是已配置的域名：

```typescript
const isConfiguredDomain = (url: string): boolean => {
  try {
    const urlObj = new URL(url)
    const configuredDomains = [
      'source.unsplash.com',
      'images.unsplash.com',
      'ext.same-assets.com',
      'ugc.same-assets.com',
      'tr.rbxcdn.com',
      'euqhubyjanqfvohxrrjl.supabase.co',
    ]

    // 检查是否是配置的域名
    if (configuredDomains.includes(urlObj.hostname)) {
      return true
    }

    // 检查是否匹配通配符模式（*.supabase.co）
    if (urlObj.hostname.endsWith('.supabase.co')) {
      return true
    }

    return false
  } catch {
    return false
  }
}
```

### 2. 条件渲染

根据域名配置情况选择使用 Next.js Image 或普通 img 标签：

```tsx
{isConfiguredDomain(game.image_url) ? (
  <Image
    src={game.image_url}
    alt="预览"
    fill
    sizes="(max-width: 768px) 100vw, 600px"
    quality={75}
    className="object-contain"
    onError={() => {
      setImageLoadErrors(prev => new Set(prev).add(index))
    }}
  />
) : (
  <img
    src={game.image_url}
    alt="预览"
    className="w-full h-full object-contain"
    onError={() => {
      setImageLoadErrors(prev => new Set(prev).add(index))
    }}
  />
)}
```

### 3. React 状态管理错误

添加 `imageLoadErrors` 状态来跟踪图片加载失败：

```typescript
const [imageLoadErrors, setImageLoadErrors] = useState<Set<number>>(new Set())
```

显示错误信息：

```tsx
{imageLoadErrors.has(index) ? (
  <div className="flex items-center justify-center h-full text-red-400 text-sm">
    图片加载失败
  </div>
) : (
  // 图片组件
)}
```

### 4. 自动清除错误状态

在以下情况下清除错误状态：

**修改 image_url 时**:
```typescript
const handleFieldChange = (gameIndex: number, field: keyof EditableGameWithKeywordStatus, value: string | number | string[]) => {
  // ...
  if (field === 'image_url') {
    setImageLoadErrors(prev => {
      const next = new Set(prev)
      next.delete(gameIndex)
      return next
    })
  }
}
```

**上传成功时**:
```typescript
// 上传成功后
setImageLoadErrors(prev => {
  const next = new Set(prev)
  next.delete(gameIndex)
  return next
})
```

## 功能特性

### ✅ 支持的图片源

1. **Supabase Storage** (推荐)
   - 使用 Next.js Image 优化
   - 自动 WebP 转换
   - 响应式图片

2. **配置的外部域名**
   - Unsplash
   - same-assets.com
   - Roblox CDN
   - 使用 Next.js Image 优化

3. **未配置的外部域名**
   - 使用普通 `<img>` 标签
   - 仍然可以正常显示
   - 无优化功能

### ✅ 错误处理

1. **图片加载失败**
   - 显示友好的错误提示
   - 不会导致页面崩溃

2. **无效 URL**
   - 自动降级到普通 img 标签
   - 或显示错误信息

3. **网络错误**
   - 显示"图片加载失败"
   - 可以重新输入 URL 重试

## 用户体验

### 对于 Supabase Storage 图片
- ✅ 最佳性能（Next.js 优化）
- ✅ 自动 WebP 转换
- ✅ 响应式加载
- ✅ 懒加载

### 对于配置的外部域名
- ✅ Next.js 优化
- ✅ 响应式加载
- ✅ 懒加载

### 对于未配置的外部域名
- ✅ 仍然可以显示
- ⚠️ 无优化功能
- ⚠️ 无响应式加载

## 最佳实践

### 推荐使用顺序

1. **首选**: 上传到 Supabase Storage
   - 最佳性能
   - 完全控制
   - 自动 WebP 转换

2. **次选**: 使用配置的外部域名
   - 有 Next.js 优化
   - 需要在 `next.config.js` 中配置

3. **备选**: 使用未配置的外部域名
   - 可以显示但无优化
   - 适合临时测试

### 添加新的外部域名

如果经常使用某个外部图片源，建议添加到配置：

1. 更新 `next.config.js`:
```javascript
domains: [
  // ...
  "new-domain.com",
]
```

2. 更新 `isConfiguredDomain()` 函数:
```typescript
const configuredDomains = [
  // ...
  'new-domain.com',
]
```

3. 重启开发服务器

## 测试验证

### 测试用例 1: Supabase Storage 图片
1. 上传图片到 Supabase Storage
2. 验证使用 Next.js Image 组件
3. 验证图片正常显示

### 测试用例 2: 配置的外部域名
1. 输入 Unsplash URL
2. 验证使用 Next.js Image 组件
3. 验证图片正常显示

### 测试用例 3: 未配置的外部域名
1. 输入 `https://example.com/image.jpg`
2. 验证使用普通 img 标签
3. 验证不会报错

### 测试用例 4: 无效 URL
1. 输入无效的图片 URL
2. 验证显示"图片加载失败"
3. 验证不会导致页面崩溃

### 测试用例 5: 修改 URL
1. 输入一个 URL（加载失败）
2. 修改为另一个 URL
3. 验证错误状态被清除
4. 验证新图片正常加载

## 技术细节

### 为什么需要两种图片组件？

**Next.js Image 组件**:
- ✅ 自动优化
- ✅ 响应式
- ✅ 懒加载
- ✅ 防止布局偏移
- ❌ 需要配置域名

**普通 img 标签**:
- ✅ 支持任意域名
- ✅ 无需配置
- ❌ 无优化功能
- ❌ 无响应式

### 为什么使用状态管理错误？

在 React 中，直接操作 DOM 会导致：
- React 虚拟 DOM 与实际 DOM 不同步
- 可能导致 "node to be removed is not a child" 错误
- 违反 React 的声明式编程原则

使用状态管理：
- ✅ 符合 React 最佳实践
- ✅ 可预测的行为
- ✅ 易于调试
- ✅ 不会导致 DOM 错误

## 总结

### ✅ 修复完成

1. **智能组件选择**: 根据域名自动选择最佳组件
2. **错误处理**: 使用 React 状态管理错误
3. **用户体验**: 所有图片都能正常显示
4. **性能优化**: 配置的域名享受 Next.js 优化

### 🎯 功能状态

- ✅ Supabase Storage 图片完美支持
- ✅ 配置的外部域名完美支持
- ✅ 未配置的外部域名基本支持
- ✅ 错误处理完善
- ✅ 用户体验良好

### 📝 后续优化（可选）

1. 添加图片加载进度指示器
2. 支持图片缓存
3. 添加图片预加载
4. 支持图片占位符

---

**所有图片预览功能现在都能正常工作！** ✅
