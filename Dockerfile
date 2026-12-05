# syntax=docker/dockerfile:1

FROM node:24-slim AS base
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
ENV NEXT_TELEMETRY_DISABLED=1
ENV COREPACK_HOME=/corepack
RUN corepack enable && corepack prepare pnpm@10.32.1 --activate
WORKDIR /app

# ---------- 构建 ----------
FROM base AS builder
# 构建期只需要一个占位连接串，不会真正连库
ENV DATABASE_URL="postgresql://build:build@127.0.0.1:5432/build"
RUN pnpm config set registry https://registry.npmmirror.com

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm exec prisma generate
RUN pnpm build

# ---------- 运行 ----------
FROM base AS runner
ENV NODE_ENV=production
WORKDIR /app

COPY --from=builder /app ./

EXPOSE 3000
CMD ["pnpm", "start", "--port", "3000"]
