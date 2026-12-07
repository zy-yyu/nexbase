#!/usr/bin/env bash
set -euo pipefail
cd /opt/nexbase/app

echo "=== $(date '+%H:%M:%S') 构建前检查 ==="
FREE_MB=$(free -m | awk '/^Mem:/ {print $7}')
SWAP_FREE_MB=$(free -m | awk '/^Swap:/ {print $4}')
DISK_FREE_GB=$(df -BG --output=avail / | tail -1 | tr -dc '0-9')

echo "可用内存 ${FREE_MB}MB · 可用 swap ${SWAP_FREE_MB}MB · 磁盘剩余 ${DISK_FREE_GB}GB"

if [ "${DISK_FREE_GB}" -lt 5 ]; then
  echo "磁盘剩余不足 5GB，先清理再构建"
  exit 1
fi

if [ "${FREE_MB}" -lt 400 ]; then
  echo "可用内存低于 400MB，拒绝构建（避免把服务器拖死）"
  exit 1
fi

echo "=== 清理旧镜像，回收磁盘 ==="
docker image prune -f >/dev/null 2>&1 || true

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
