import { supabase } from '@/lib/supabase/client'

// 文件验证配置
const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

// WebP 转换配置
const WEBP_QUALITY = 0.85 // 85% 质量
const MAX_IMAGE_WIDTH = 1920 // 最大宽度
const MAX_IMAGE_HEIGHT = 1080 // 最大高度

/**
 * 验证图片文件
 */
export function validateImageFile(file: File): { valid: boolean; error?: string } {
  // 检查文件大小
  if (file.size > MAX_FILE_SIZE) {
    return {
      valid: false,
      error: `文件大小超过限制（最大 ${MAX_FILE_SIZE / 1024 / 1024}MB）`
    }
  }

  // 检查文件类型
  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    return {
      valid: false,
      error: '不支持的文件类型（仅支持 JPG、PNG、WebP、GIF）'
    }
  }

  return { valid: true }
}

/**
 * 将图片转换为 WebP 格式
 */
export async function convertToWebP(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const reader = new FileReader()

    reader.onload = (e) => {
      img.src = e.target?.result as string
    }

    reader.onerror = () => {
      reject(new Error('读取文件失败'))
    }

    img.onload = () => {
      try {
        // 创建 canvas
        const canvas = document.createElement('canvas')
        const ctx = canvas.getContext('2d')

        if (!ctx) {
          reject(new Error('无法创建 Canvas 上下文'))
          return
        }

        // 计算缩放后的尺寸（保持宽高比）
        let width = img.width
        let height = img.height

        if (width > MAX_IMAGE_WIDTH || height > MAX_IMAGE_HEIGHT) {
          const ratio = Math.min(MAX_IMAGE_WIDTH / width, MAX_IMAGE_HEIGHT / height)
          width = Math.floor(width * ratio)
          height = Math.floor(height * ratio)
        }

        // 设置 canvas 尺寸
        canvas.width = width
        canvas.height = height

        // 绘制图片
        ctx.drawImage(img, 0, 0, width, height)

        // 转换为 WebP
        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve(blob)
            } else {
              reject(new Error('转换为 WebP 失败'))
            }
          },
          'image/webp',
          WEBP_QUALITY
        )
      } catch (error) {
        reject(error)
      }
    }

    img.onerror = () => {
      reject(new Error('加载图片失败'))
    }

    reader.readAsDataURL(file)
  })
}

/**
 * 生成存储路径
 */
export function generateStoragePath(gameSlug: string, originalFileName: string): string {
  const timestamp = Date.now()
  const sanitizedSlug = gameSlug.replace(/[^a-zA-Z0-9-_]/g, '-')

  // 所有文件都使用 .webp 扩展名
  const fileName = `${timestamp}-${sanitizeFileName(originalFileName)}.webp`

  return `${sanitizedSlug}/${fileName}`
}

/**
 * 清理文件名（移除特殊字符）
 */
function sanitizeFileName(fileName: string): string {
  // 移除扩展名
  const nameWithoutExt = fileName.replace(/\.[^/.]+$/, '')

  // 只保留字母、数字、连字符和下划线
  return nameWithoutExt.replace(/[^a-zA-Z0-9-_]/g, '-').substring(0, 50)
}

/**
 * 上传游戏图片到 Supabase Storage（自动转换为 WebP）
 */
export async function uploadGameImage(
  file: File,
  gameSlug: string
): Promise<{ url: string; path: string } | { error: string }> {
  try {
    // 1. 验证文件
    const validation = validateImageFile(file)
    if (!validation.valid) {
      return { error: validation.error! }
    }

    // 2. 转换为 WebP
    let fileToUpload: Blob
    try {
      fileToUpload = await convertToWebP(file)
    } catch (error) {
      return { error: `图片转换失败: ${error instanceof Error ? error.message : '未知错误'}` }
    }

    // 3. 生成存储路径
    const path = generateStoragePath(gameSlug, file.name)

    // 4. 上传到 Supabase Storage
    const { data, error } = await supabase.storage
      .from('game-images')
      .upload(path, fileToUpload, {
        cacheControl: '3600',
        upsert: false,
        contentType: 'image/webp'
      })

    if (error) {
      return { error: `上传失败: ${error.message}` }
    }

    // 5. 获取公开 URL
    const { data: urlData } = supabase.storage
      .from('game-images')
      .getPublicUrl(data.path)

    return {
      url: urlData.publicUrl,
      path: data.path
    }
  } catch (error) {
    return { error: `上传过程出错: ${error instanceof Error ? error.message : '未知错误'}` }
  }
}

/**
 * 删除 Storage 中的图片
 */
export async function deleteGameImage(path: string): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase.storage
      .from('game-images')
      .remove([path])

    if (error) {
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : '删除失败'
    }
  }
}

/**
 * 从 URL 提取 Storage 路径
 */
export function extractStoragePath(url: string): string | null {
  try {
    const urlObj = new URL(url)
    const pathMatch = urlObj.pathname.match(/\/storage\/v1\/object\/public\/game-images\/(.+)/)
    return pathMatch ? pathMatch[1] : null
  } catch {
    return null
  }
}
