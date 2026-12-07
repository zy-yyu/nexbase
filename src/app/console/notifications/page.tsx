import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { prisma } from "@/lib/db";
import { requireSession } from "@/lib/auth/session";
import { markAllReadAction } from "./actions";

export const metadata: Metadata = {
  title: "消息",
};

const TYPE_LABEL: Record<string, string> = {
  TASK_ASSIGNED: "待办",
  INSTANCE_FINISHED: "办结",
  INSTANCE_REJECTED: "驳回",
};

async function NotificationList() {
  const session = await requireSession();

  const items = await prisma.notification.findMany({
    where: { tenantId: session.tenant.id, userId: session.user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  const unread = items.filter((item) => !item.readAt).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">消息</h1>
          <p className="mt-1 text-sm text-muted">
            {items.length === 0 ? "还没有消息" : `共 ${items.length} 条，${unread} 条未读`}
          </p>
        </div>
        {unread > 0 ? (
          <form action={markAllReadAction}>
            <button
              type="submit"
              className="rounded-lg border border-line px-4 py-2 text-sm text-muted transition-colors hover:bg-surface hover:text-foreground"
            >
              全部标记已读
            </button>
          </form>
        ) : null}
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line p-10 text-center text-sm text-muted">
          有新的待办或流程办结时，消息会出现在这里。
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map((item) => (
            <li
              key={item.id}
              className={`rounded-xl border p-4 transition-colors ${
                item.readAt ? "border-line bg-background" : "border-brand/30 bg-brand-soft/40"
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-surface px-2 py-0.5 text-[10px] text-muted">
                      {TYPE_LABEL[item.type] ?? item.type}
                    </span>
                    <span className="truncate text-sm font-medium">{item.title}</span>
                  </div>
                  {item.body ? <p className="mt-1 text-sm text-muted">{item.body}</p> : null}
                </div>
                <time className="shrink-0 text-xs text-muted">
                  {new Date(item.createdAt).toLocaleString("zh-CN", { hour12: false })}
                </time>
              </div>
              {item.link ? (
                <Link href={item.link} className="mt-2 inline-block text-xs text-brand hover:underline">
                  查看详情 →
                </Link>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function NotificationsPage() {
  return (
    <Suspense fallback={<div className="text-sm text-muted">加载中…</div>}>
      <NotificationList />
    </Suspense>
  );
}
