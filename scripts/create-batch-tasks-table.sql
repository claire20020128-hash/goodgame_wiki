-- 批量任务表
CREATE TABLE IF NOT EXISTS batch_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  status TEXT NOT NULL CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  type TEXT NOT NULL, -- 'batch_create'
  input_data JSONB NOT NULL, -- 输入的游戏数据
  progress JSONB, -- { current: 1, total: 10, message: '正在处理...' }
  result JSONB, -- 最终结果
  error TEXT, -- 错误信息
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- 创建索引以提高查询性能
CREATE INDEX IF NOT EXISTS idx_batch_tasks_status ON batch_tasks(status);
CREATE INDEX IF NOT EXISTS idx_batch_tasks_created_at ON batch_tasks(created_at DESC);

-- 添加更新时间触发器
CREATE OR REPLACE FUNCTION update_batch_tasks_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  IF NEW.status IN ('completed', 'failed') AND OLD.status NOT IN ('completed', 'failed') THEN
    NEW.completed_at = NOW();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER batch_tasks_updated_at
  BEFORE UPDATE ON batch_tasks
  FOR EACH ROW
  EXECUTE FUNCTION update_batch_tasks_updated_at();
