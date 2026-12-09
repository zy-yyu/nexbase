import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL as string,
});

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

/** 超过这个毫秒数的查询会打进日志；0 表示关闭 */
function slowQueryMs(): number {
  const raw = Number(process.env.PRISMA_SLOW_QUERY_MS ?? "300");
  return Number.isFinite(raw) && raw >= 0 ? raw : 300;
}

const SLOW = slowQueryMs();

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
    log: [
      { emit: "event", level: "error" },
      // 慢查询单独走事件，线上可以据此定位问题，不必开全量日志
      ...(SLOW > 0 ? [{ emit: "event" as const, level: "query" as const }] : []),
      ...(process.env.NODE_ENV === "development" ? [{ emit: "stdout" as const, level: "warn" as const }] : []),
    ],
  });

if (SLOW > 0) {
  // @ts-expect-error 事件类型由运行时决定
  prisma.$on("query", (event: { query: string; duration: number }) => {
    if (event.duration > SLOW) {
      console.warn(`[db] 慢查询 ${event.duration}ms: ${event.query.slice(0, 200)}`);
    }
  });
}

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
