#!/usr/bin/env bash
set -euo pipefail
cd /opt/nexbase/app

echo "=== 构建镜像 ==="
docker compose build

echo "=== 应用数据库迁移 ==="
docker compose run --rm app pnpm exec prisma migrate deploy

echo "=== 灌入种子数据 ==="
docker compose run --rm app pnpm exec prisma db seed || echo "种子已存在，跳过"

echo "=== 启动服务 ==="
docker compose up -d

sleep 5
docker compose ps
