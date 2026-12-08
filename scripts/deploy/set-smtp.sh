#!/usr/bin/env bash
set -euo pipefail
cd /opt/nexbase/app

ENV_FILE=.env.production
BACKUP="/opt/nexbase/nginx-backups/env.production.$(date +%Y%m%d%H%M%S)"
mkdir -p /opt/nexbase/nginx-backups
cp "$ENV_FILE" "$BACKUP"
echo "已备份环境文件：$BACKUP"

# 去掉旧的 SMTP 配置行，再追加新的
grep -v '^SMTP_' "$ENV_FILE" > "$ENV_FILE.tmp" || true
cat >> "$ENV_FILE.tmp" <<'EOF'
SMTP_HOST="smtp.qq.com"
SMTP_PORT="465"
SMTP_USER="3556125860@qq.com"
SMTP_PASS="yaoytsbatslqdbda"
SMTP_FROM="云枢 NexBase <3556125860@qq.com>"
SMTP_SECURE="1"
SMTP_STARTTLS="1"
SMTP_TIMEOUT_MS="15000"
EOF

mv "$ENV_FILE.tmp" "$ENV_FILE"
echo "=== 当前 SMTP 配置（密码已遮蔽）==="
grep '^SMTP_' "$ENV_FILE" | sed 's/SMTP_PASS=.*/SMTP_PASS=***/'

echo "=== 重启容器 ==="
docker compose up -d --force-recreate app >/dev/null 2>&1

for i in $(seq 1 40); do
  if curl -sf http://127.0.0.1:3000/api/health > /dev/null 2>&1; then
    echo "服务已就绪"
    break
  fi
  sleep 2
done

curl -s http://127.0.0.1:3000/api/health
echo
