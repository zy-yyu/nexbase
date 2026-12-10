import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { prisma } from "@/lib/db";
import { requireSession } from "@/lib/auth/session";
import { CancelButton } from "./cancel-button";
import { Pagination } from "@/components/console/ui";

export const metadata: Metadata = {
  title: "我的申请",
};

const STATUS_LABEL: Record<string, string> = {
  RUNNING: "审批中",
  APPROVED: "已办结",
  REJECTED: "已驳回",
  CANCELED: "已撤销",
};

const PAGE_SIZE = 20;

async function MyApplications({ page }: { page: number }) {
  const session = await requireSession();
  const where = { tenantId: session.tenant.id, initiatorId: session.user.id };

  const [total, instances] = await Promise.all([
    prisma.workflowInstance.count({ where }),
    prisma.workflowInstance.findMany({
      where,
      include: { definition: true },
      orderBy: { startedAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);

  const services = await prisma.serviceItem.findMany({
    where: { tenantId: session.tenant.id },
    select: { workflowCode: true, name: true },
  });
  const nameOf = (workflowCode: string) =>
    services.find((service) => service.workflowCode === workflowCode)?.name ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">我的申请</h1>
          <p className="mt-1 text-sm text-muted">这里只显示你发起的流程（共 {total} 条）。</p>
        </div>
        <Link
          href="/console/hall"
          className="rounded-lg border border-line px-4 py-2 text-sm text-muted transition-colors hover:bg-surface hover:text-foreground"
        >
          去办事大厅
        </Link>
      </div>

      {instances.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line p-10 text-center text-sm text-muted">
          还没有提交过申请。
        </div>
      ) : (
        <div className="divide-y divide-line overflow-x-auto rounded-xl border border-line bg-background">
          {instances.map((instance) => (
            <div
              key={instance.id}
              className="flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-surface"
            >
              <Link href={`/console/workflow/${instance.id}`} className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">
                  {nameOf(instance.definition.code) ?? instance.definition.name}
                </p>
                <p className="mt-0.5 font-mono text-xs text-muted">
                  {new Intl.DateTimeFormat("zh-CN", {
                    dateStyle: "short",
                    timeStyle: "short",
                    timeZone: "Asia/Shanghai",
                  }).format(instance.startedAt)}
                </p>
              </Link>
              <span
                className={`shrink-0 rounded-full px-2.5 py-1 text-xs ${
                  instance.status === "APPROVED"
                    ? "bg-emerald-50 text-emerald-600"
                    : instance.status === "REJECTED"
                      ? "bg-red-50 text-red-600"
                      : "bg-brand-soft text-brand"
                }`}
              >
                {STATUS_LABEL[instance.status] ?? instance.status}
              </span>
              {instance.status === "RUNNING" ? <CancelButton instanceId={instance.id} /> : null}
            </div>
          ))}
        </div>
      )}

      {total > PAGE_SIZE ? (
        <Pagination
          page={page}
          pageSize={PAGE_SIZE}
          total={total}
          basePath="/console/hall/mine"
        />
      ) : null}
    </div>
  );
}

export default async function MyApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const params = await searchParams;
  const page = Math.max(1, Number(params.page ?? "1") || 1);

  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-line/40" />}>
      <MyApplications page={page} />
    </Suspense>
  );
}
