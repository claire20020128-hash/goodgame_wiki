# Next.js Image 配置更新

## 问题

当使用外部图片 URL 时，Next.js Image 组件会报错：

```
Invalid src prop (https://example.com/image.jpg) on `next/image`,
hostname "example.com" is not configured under images in your `next.config.js`
```

## 解决方案

已在 `next.config.js` 中添加 Supabase Storage 域名配置。

### 更新内容

```javascript
images: {
  domains: [
    // ... 其他域名
    "euqhubyjanqfvohxrrjl.supabase.co",  // 添加 Supabase Storage 域名
  ],
  remotePatterns: [
    // ... 其他模式
    {
      protocol: "https",
      hostname: "euqhubyjanqfvohxrrjl.supabase.co",
      pathname: "/storage/v1/object/public/**",
    },
    {
      protocol: "https",
      hostname: "*.supabase.co",  // 支持所有 Supabase 项目
      pathname: "/storage/v1/object/public/**",
    },
  ],
}
```

### 配置说明

1. **domains**: 允许的域名列表（简单配置）
2. **remotePatterns**: 更精确的模式匹配（推荐）
   - 指定协议（https）
   - 指定主机名（支持通配符）
   - 指定路径模式

### 支持的图片源

现在支持以下图片源：
- ✅ Supabase Storage (euqhubyjanqfvohxrrjl.supabase.co)
- ✅ 所有 Supabase 项目 (*.supabase.co)
- ✅ Unsplash
- ✅ same-assets.com
- ✅ Roblox CDN

## 重启服务器

修改 `next.config.js` 后需要重启开发服务器：

```bash
# 停止当前服务器 (Ctrl+C)
# 然后重新启动
npm run dev
```

## 测试验证

### 测试 Supabase Storage 图片

1. 访问批量创建页面：
```
http://localhost:3000/admin/batch
```

2. 上传图片

3. 验证预览正常显示

### 测试外部 URL

在 image_url 字段输入外部图片链接，验证预览：
- ✅ Supabase Storage URL
- ✅ Unsplash URL
- ✅ 其他配置的域名

## 生产环境

在生产环境部署时，确保：

1. **环境变量正确**:
```env
NEXT_PUBLIC_SUPABASE_URL=https://euqhubyjanqfvohxrrjl.supabase.co
```

2. **域名配置匹配**:
   - 如果使用不同的 Supabase 项目，更新域名
   - 如果使用自定义域名，添加到配置中

3. **重新构建**:
```bash
npm run build
```

## 添加新的图片域名

如果需要支持其他外部图片源：

### 方法 1: 添加到 domains（简单）

```javascript
domains: [
  "example.com",
  "another-domain.com",
]
```

### 方法 2: 添加到 remotePatterns（推荐）

```javascript
remotePatterns: [
  {
    protocol: "https",
    hostname: "example.com",
    pathname: "/**",
  },
]
```

### 支持通配符

```javascript
{
  protocol: "https",
  hostname: "*.example.com",  // 支持所有子域名
  pathname: "/images/**",     // 只允许 /images/ 路径
}
```

## 安全考虑

### 为什么需要配置域名？

Next.js Image 组件会优化图片：
- 自动调整大小
- 格式转换（WebP）
- 懒加载
- 防止布局偏移

为了安全，需要明确允许哪些域名，防止：
- 恶意图片注入
- 服务器资源滥用
- 未授权的图片优化

### 最佳实践

1. **只添加信任的域名**
2. **使用 remotePatterns 限制路径**
3. **避免使用过于宽泛的通配符**
4. **定期审查配置**

## 故障排除

### 问题 1: 图片仍然无法显示

**解决**:
1. 确认已重启开发服务器
2. 清除浏览器缓存
3. 检查域名拼写是否正确

### 问题 2: 通配符不生效

**解决**:
- 确保使用 `remotePatterns` 而不是 `domains`
- `domains` 不支持通配符

### 问题 3: 本地图片路径错误

**解决**:
- 本地图片应放在 `public/` 目录
- 使用相对路径：`/images/photo.jpg`
- 不需要配置域名

## 相关文档

- [Next.js Image 组件](https://nextjs.org/docs/api-reference/next/image)
- [Image 配置](https://nextjs.org/docs/api-reference/next/image#configuration-options)
- [Remote Patterns](https://nextjs.org/docs/api-reference/next/image#remote-patterns)

## 更新日志

- **2026-02-06**: 添加 Supabase Storage 域名支持
  - 添加 `euqhubyjanqfvohxrrjl.supabase.co`
  - 添加通配符 `*.supabase.co`
  - 限制路径为 `/storage/v1/object/public/**`

---

**配置已更新，图片预览功能现在可以正常工作！** ✅
