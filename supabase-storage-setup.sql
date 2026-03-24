-- ============================================
-- Supabase Storage 配置脚本
-- 用于批量创建表单的图片上传功能
-- ============================================

-- 1. 创建 game-images bucket（如果不存在）
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'game-images',
  'game-images',
  true,
  5242880,  -- 5MB
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO NOTHING;

-- 2. 配置 RLS 策略

-- 允许所有人上传图片
CREATE POLICY IF NOT EXISTS "Allow public uploads"
ON storage.objects
FOR INSERT
TO public
WITH CHECK (bucket_id = 'game-images');

-- 允许所有人读取图片
CREATE POLICY IF NOT EXISTS "Allow public reads"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'game-images');

-- 允许认证用户删除文件
CREATE POLICY IF NOT EXISTS "Allow authenticated deletes"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'game-images');

-- 3. 验证配置
-- 运行以下查询检查 bucket 是否创建成功
SELECT * FROM storage.buckets WHERE id = 'game-images';

-- 4. 验证 RLS 策略
-- 运行以下查询检查策略是否创建成功
SELECT * FROM pg_policies WHERE tablename = 'objects' AND policyname LIKE '%game-images%';
