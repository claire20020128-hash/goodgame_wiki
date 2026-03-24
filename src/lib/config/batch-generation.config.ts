/**
 * 批量文章生成配置
 * 参考 Heartopia 项目的并发实现
 * 配置从环境变量读取，支持运行时调整
 */

/**
 * 获取批量生成配置
 * 从环境变量读取，如果未设置则使用默认值
 */
export function getBatchGenerationConfig() {
  return {
    /**
     * 游戏级别并发数：同时处理的游戏数量
     * 默认 10 个并发
     */
    gameConcurrency: parseInt(process.env.BATCH_GENERATION_GAME_CONCURRENCY || '10', 10),

    /**
     * 文章级别并发数：同时生成的文章数量
     * 默认 20 个并发
     */
    concurrency: parseInt(process.env.BATCH_GENERATION_CONCURRENCY || '20', 10),

    /**
     * 批次间延迟（毫秒）
     * @deprecated 已废弃：现在使用 p-limit 实现真正并发，无需批次延迟
     */
    batchDelay: parseInt(process.env.BATCH_GENERATION_BATCH_DELAY || '0', 10),

    /**
     * 重试次数
     * 单个文章生成失败时的重试次数
     */
    maxRetries: parseInt(process.env.BATCH_GENERATION_MAX_RETRIES || '3', 10),

    /**
     * 重试延迟（毫秒）
     * 指数退避的基础延迟
     */
    retryDelay: parseInt(process.env.BATCH_GENERATION_RETRY_DELAY || '1000', 10),

    /**
     * 是否启用详细日志
     */
    verboseLogging: process.env.BATCH_GENERATION_VERBOSE_LOGGING !== 'false',

    /**
     * 超时时间（毫秒）
     * 单个文章生成的超时时间
     */
    timeout: parseInt(process.env.BATCH_GENERATION_TIMEOUT || '60000', 10),
  }
}

export type BatchGenerationConfig = ReturnType<typeof getBatchGenerationConfig>
