#!/bin/bash

set -e  # 遇到错误立即退出

echo "🚀 触发 Dokploy 重新部署..."

# 获取 Dokploy Webhook URL（从环境变量）
DOKPLOY_WEBHOOK_URL="${DOKPLOY_WEBHOOK_URL:-}"

if [ -z "$DOKPLOY_WEBHOOK_URL" ]; then
  echo "❌ 错误: DOKPLOY_WEBHOOK_URL 环境变量未设置"
  echo "请在 Dokploy 环境变量中设置: DOKPLOY_WEBHOOK_URL=http://43.130.44.149:3000/api/deploy/VKAdTiYkzL8IqM4D5AxYR"
  exit 1
fi

# 调用 Dokploy Webhook
echo "📡 调用 Dokploy Webhook..."
RESPONSE=$(curl -s -w "\n%{http_code}" -X POST "$DOKPLOY_WEBHOOK_URL" \
  -H "Content-Type: application/json" \
  -d '{"ref": "refs/heads/main", "source": "batch-task-completion"}')

HTTP_CODE=$(echo "$RESPONSE" | tail -n1)
BODY=$(echo "$RESPONSE" | head -n-1)

if [ "$HTTP_CODE" -eq 200 ] || [ "$HTTP_CODE" -eq 201 ]; then
  echo "✅ Dokploy 部署已触发！"
  echo "响应: $BODY"
  exit 0
else
  echo "❌ 触发失败 (HTTP $HTTP_CODE)"
  echo "响应: $BODY"
  exit 1
fi
