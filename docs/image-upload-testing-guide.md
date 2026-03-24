# 图片上传功能 - 快速测试指南

## 前置条件

### 1. 配置 Supabase Storage

在 Supabase Dashboard 执行配置：

```bash
# 访问 Supabase SQL Editor
https://euqhubyjanqfvohxrrjl.supabase.co/project/_/sql

# 执行 supabase-storage-setup.sql 中的 SQL
```

或者手动配置：

1. 进入 Storage 页面
2. 创建新 bucket: `game-images`
3. 设置为 Public
4. 文件大小限制: 5MB
5. 允许的 MIME 类型: image/jpeg, image/png, image/webp, image/gif

### 2. 启动开发服务器

```bash
npm run dev
```

访问: http://localhost:3000/admin/batch

## 测试步骤

### 测试 1: 基础上传功能

1. 在 JSON 输入框中输入测试数据：

```json
{
  "games": [
    {
      "slug": "test-game-upload",
      "title": "测试游戏上传",
      "description": "测试图片上传功能",
      "keywords": ["test", "upload"]
    }
  ]
}
```

2. 点击"解析 JSON"
3. 找到"图片上传"区域
4. 点击"选择文件"，选择一张图片（JPG/PNG，< 5MB）
5. 观察：
   - ✅ 显示"⏳ 上传并转换中..."
   - ✅ 上传成功后显示"✅ 文件名"
   - ✅ 图片 URL 自动填充
   - ✅ 显示图片预览
   - ✅ 手动输入框被禁用

### 测试 2: WebP 转换验证

1. 上传一张 JPG 或 PNG 图片
2. 上传成功后，复制图片 URL
3. 在浏览器新标签页打开 URL
4. 检查：
   - ✅ 图片可以正常访问
   - ✅ 文件扩展名为 `.webp`
   - ✅ 图片质量良好

### 测试 3: 文件验证

**测试大文件（应失败）**:
1. 尝试上传 > 5MB 的图片
2. 观察：显示错误"⚠️ 文件大小超过限制（最大 5MB）"

**测试错误格式（应失败）**:
1. 尝试上传 PDF 或其他非图片文件
2. 观察：显示错误"⚠️ 不支持的文件类型（仅支持 JPG、PNG、WebP、GIF）"

### 测试 4: 删除功能

1. 上传一张图片
2. 点击文件名旁边的 **✕** 按钮
3. 观察：
   - ✅ 文件从列表移除
   - ✅ image_url 字段清空
   - ✅ 手动输入框恢复可用
   - ✅ 预览消失

### 测试 5: 优先级逻辑

**场景 A: 先上传文件**
1. 上传一张图片
2. 尝试在手动输入框输入 URL
3. 观察：手动输入框被禁用，显示"已使用上传的图片"

**场景 B: 先输入 URL，再上传**
1. 在手动输入框输入一个 URL
2. 上传一张图片
3. 观察：使用上传的图片 URL，手动输入框被禁用

### 测试 6: 多个游戏上传

1. 解析包含多个游戏的 JSON：

```json
{
  "games": [
    {
      "slug": "game-1",
      "title": "游戏 1",
      "keywords": ["test"]
    },
    {
      "slug": "game-2",
      "title": "游戏 2",
      "keywords": ["test"]
    }
  ]
}
```

2. 为每个游戏上传不同的图片
3. 观察：每个游戏独立管理上传状态

### 测试 7: 删除游戏清理

1. 上传图片后，点击"删除游戏"按钮
2. 在 Supabase Dashboard 中检查 Storage
3. 观察：文件已从 Storage 中删除

### 测试 8: 完整提交流程

1. 上传图片
2. 填写其他必填字段
3. 点击"直接提交"
4. 等待提交完成
5. 访问游戏详情页
6. 观察：图片正常显示

## 验证 Storage

### 在 Supabase Dashboard 中验证

1. 进入 Storage → game-images
2. 检查文件路径格式：`{gameSlug}/{timestamp}-{filename}.webp`
3. 点击文件，验证可以公开访问
4. 下载文件，确认格式为 WebP

### 使用浏览器开发者工具

1. 打开 Network 面板
2. 上传图片
3. 观察网络请求：
   - ✅ POST 请求到 Supabase Storage
   - ✅ 响应状态 200
   - ✅ 返回公开 URL

## 常见问题

### 问题 1: 上传失败 "Failed to fetch"

**原因**: Supabase Storage 未配置或 RLS 策略错误

**解决**:
1. 检查 bucket 是否创建
2. 检查 RLS 策略是否正确
3. 在 Supabase Dashboard 中手动测试上传

### 问题 2: 图片转换失败

**原因**: 浏览器不支持 Canvas API 或图片损坏

**解决**:
1. 使用现代浏览器（Chrome、Firefox、Safari）
2. 尝试其他图片
3. 检查浏览器控制台错误

### 问题 3: 图片无法访问

**原因**: Bucket 未设置为 public

**解决**:
1. 在 Supabase Dashboard 中将 bucket 设置为 public
2. 检查 RLS 策略中的 SELECT 权限

## 性能测试

### 测试不同尺寸的图片

1. 上传小图片（< 100KB）
2. 上传中等图片（500KB - 1MB）
3. 上传大图片（2MB - 5MB）
4. 观察上传时间和转换效果

### 测试不同格式

1. 上传 JPG 图片
2. 上传 PNG 图片
3. 上传 WebP 图片
4. 上传 GIF 图片
5. 比较转换后的文件大小

## 预期结果

### 文件大小对比

- **JPG (1MB)** → WebP (~700KB) - 减少 30%
- **PNG (2MB)** → WebP (~1.2MB) - 减少 40%
- **大尺寸图片** → 自动调整到 1920x1080

### 上传时间

- 小图片 (< 100KB): < 1秒
- 中等图片 (500KB): 1-2秒
- 大图片 (2-5MB): 2-5秒

## 测试清单

- [ ] 基础上传功能正常
- [ ] WebP 转换成功
- [ ] 文件大小验证有效
- [ ] 文件类型验证有效
- [ ] 删除功能正常
- [ ] 优先级逻辑正确
- [ ] 多个游戏独立管理
- [ ] 删除游戏清理文件
- [ ] 完整提交流程成功
- [ ] Storage 文件路径正确
- [ ] 图片可以公开访问
- [ ] 图片预览正常显示

## 下一步

测试通过后：
1. 在生产环境中配置 Supabase Storage
2. 监控 Storage 使用量
3. 考虑实现定期清理脚本
4. 收集用户反馈

## 回滚方案

如果出现问题需要回滚：

```bash
# 1. 恢复 types.ts
git checkout src/lib/supabase/types.ts

# 2. 删除 storage.ts
rm src/lib/utils/storage.ts

# 3. 恢复 BatchCreate.tsx
git checkout src/components/admin/batch/BatchCreate.tsx

# 4. 重新构建
npm run build
```

## 支持

如有问题，请检查：
1. 浏览器控制台错误
2. Supabase Dashboard 日志
3. Network 面板的请求详情
4. Storage 配置和 RLS 策略
