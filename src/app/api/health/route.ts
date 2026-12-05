import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

/**
 * 健康检查：供运维探针与部署脚本调用。
 * 数据库不可达时返回 503，便于监控告警。
 * 注：项目启用了 Cache Components，路由因访问数据库而自动为动态，无需 dynamic 段配置。
 */
export async function GET() {
  const startedAt = Date.now();

  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({
      status: "ok",
      database: "up",
      version: process.env.npm_package_version ?? "0.1.0",
      uptimeSeconds: Math.round(process.uptime()),
      latencyMs: Date.now() - startedAt,
      timestamp: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      {
        status: "degraded",
        database: "down",
        timestamp: new Date().toISOString(),
      },
      { status: 503 },
    );
  }
}
