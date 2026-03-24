#!/bin/bash

set -e  # 遇到错误立即退出

echo "🚀 开始 Docker 重新部署..."

# 1. 进入项目目录
PROJECT_DIR="${PROJECT_DIR:-/app/project}"
cd "$PROJECT_DIR"

# 2. 拉取最新代码（可选，如果需要）
# git pull origin main

# 3. 停止现有容器
echo "⏹️  停止现有容器..."
docker-compose down

# 4. 重新构建镜像
echo "🔨 重新构建 Docker 镜像..."
docker-compose build --no-cache

# 5. 启动新容器
echo "▶️  启动新容器..."
docker-compose up -d

# 6. 等待容器启动
echo "⏳ 等待容器启动..."
sleep 10

# 7. 检查健康状态
echo "🏥 检查健康状态..."
for i in {1..30}; do
  if curl -f http://localhost:3000/api/health > /dev/null 2>&1; then
    echo "✅ 部署成功！"
    exit 0
  fi
  echo "等待健康检查... ($i/30)"
  sleep 2
done

echo "❌ 健康检查失败"
exit 1
