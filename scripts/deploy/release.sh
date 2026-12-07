#!/usr/bin/env bash
set -euo pipefail
cd /opt/nexbase/app

echo "=== $(date '+%H:%M:%S') 部署前检查 ==="
FREE_MB=$(free -m | awk '/^Mem:/ {print $7}')
DISK_FREE_GB=$(df -BG --output=avail / | tail -1 | tr -dc '0-9')
echo "可用内存 ${FREE_MB}MB · 磁盘剩余 ${DISK_FREE_GB}GB"

if [ "${DISK_FREE_GB}" -lt 3 ]; then
  echo "磁盘剩余不足 3GB，先清理再部署"
  exit 1
fi

echo "=== 拉取镜像（服务器不再编译）==="
if docker compose pull app; then
  echo "已拉取最新镜像"
else
  echo "拉取失败，回退为本地构建"
  if [ "${FREE_MB}" -lt 400 ]; then
    echo "内存不足，拒绝本地构建"
    exit 1
  fi
  docker compose build
fi

echo "=== 应用数据库迁移 ==="
docker compose run --rm app pnpm exec prisma migrate deploy

echo "=== 灌入种子数据（幂等，不会覆盖已有配置）==="
docker compose run --rm app pnpm exec prisma db seed || echo "种子已存在，跳过"

echo "=== 启动服务 ==="
docker compose up -d

echo "=== 清理旧镜像 ==="
docker image prune -f >/dev/null 2>&1 || true

sleep 5
docker compose ps
