-- 创建 games 表
CREATE TABLE IF NOT EXISTS games (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  image_url TEXT,
  website_url TEXT,
  discord_url TEXT,
  rating INTEGER DEFAULT 5,
  category TEXT,
  keywords TEXT[],
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 创建 games 表索引
CREATE INDEX IF NOT EXISTS idx_games_slug ON games(slug);
CREATE INDEX IF NOT EXISTS idx_games_created_at ON games(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_games_category ON games(category);

-- 创建 articles 表
CREATE TABLE IF NOT EXISTS articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id UUID REFERENCES games(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  content TEXT NOT NULL,
  category TEXT,
  priority INTEGER DEFAULT 0,
  keywords TEXT[],
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(game_id, slug)
);

-- 创建 articles 表索引
CREATE INDEX IF NOT EXISTS idx_articles_game_id ON articles(game_id);
CREATE INDEX IF NOT EXISTS idx_articles_slug ON articles(slug);
CREATE INDEX IF NOT EXISTS idx_articles_created_at ON articles(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_articles_category ON articles(category);
CREATE INDEX IF NOT EXISTS idx_articles_priority ON articles(priority);

-- 创建全文搜索索引（可选）
CREATE INDEX IF NOT EXISTS idx_articles_search ON articles
USING gin(to_tsvector('english', title || ' ' || COALESCE(description, '') || ' ' || content));

-- 启用 Row Level Security
ALTER TABLE games ENABLE ROW LEVEL SECURITY;
ALTER TABLE articles ENABLE ROW LEVEL SECURITY;

-- 创建公开访问策略（允许所有人读取）
CREATE POLICY IF NOT EXISTS "Allow public read access on games"
ON games FOR SELECT USING (true);

CREATE POLICY IF NOT EXISTS "Allow public read access on articles"
ON articles FOR SELECT USING (true);

-- 创建写入策略（允许所有人写入，生产环境需要改为身份验证）
CREATE POLICY IF NOT EXISTS "Allow public insert on games"
ON games FOR INSERT WITH CHECK (true);

CREATE POLICY IF NOT EXISTS "Allow public update on games"
ON games FOR UPDATE USING (true);

CREATE POLICY IF NOT EXISTS "Allow public delete on games"
ON games FOR DELETE USING (true);

CREATE POLICY IF NOT EXISTS "Allow public insert on articles"
ON articles FOR INSERT WITH CHECK (true);

CREATE POLICY IF NOT EXISTS "Allow public update on articles"
ON articles FOR UPDATE USING (true);

CREATE POLICY IF NOT EXISTS "Allow public delete on articles"
ON articles FOR DELETE USING (true);

-- 创建更新 updated_at 的触发器函数
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 为 games 表创建触发器
DROP TRIGGER IF EXISTS update_games_updated_at ON games;
CREATE TRIGGER update_games_updated_at
BEFORE UPDATE ON games
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- 为 articles 表创建触发器
DROP TRIGGER IF EXISTS update_articles_updated_at ON articles;
CREATE TRIGGER update_articles_updated_at
BEFORE UPDATE ON articles
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();
