import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth/session";
import { ItemRowActions } from "./item-row-actions";

export const metadata: Metadata = {
  title: "事项管理",
};

async function ServiceItemList() {
  const session = await requirePermission("system");
  const tenantId = session.tenant.id;

  const [items, forms, workflows] = await Promise.all([
    prisma.serviceItem.findMany({
      where: { tenantId },
      orderBy: [{ sort: "asc" }, { createdAt: "asc" }],
    }),
    prisma.formDefinition.findMany({ where: { tenantId }, select: { code: true, name: true } }),
    prisma.workflowDefinition.findMany({ where: { tenantId }, select: { code: true, name: true } }),
  ]);

  const formName = new Map(forms.map((f) => [f.code, f.name]));
  const workflowName = new Map(workflows.map((w) => [w.code, w.name]));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">事项管理</h1>
          <p className="mt-1 text-sm text-muted">事项 = 表单 + 流程。配置后立即出现在办事大厅。</p>
        </div>
        <Link
          href="/console/system/service-items/new"
          className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-strong"
        >
          新建事项
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line p-10 text-center text-sm text-muted">
          还没有事项。点右上角「新建事项」开始配置。
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-line">
          <table className="w-full text-sm">
            <thead className="bg-surface text-left text-xs text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">事项</th>
                <th className="px-4 py-3 font-medium">分类</th>
                <th className="px-4 py-3 font-medium">表单</th>
                <th className="px-4 py-3 font-medium">流程</th>
                <th className="px-4 py-3 font-medium">排序</th>
                <th className="px-4 py-3 font-medium">状态</th>
                <th className="px-4 py-3 font-medium">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {items.map((item) => (
                <tr key={item.id} className="transition-colors hover:bg-surface/60">
                  <td className="px-4 py-3">
                    <Link
                      href={`/console/system/service-items/${item.id}`}
                      className="font-medium transition-colors hover:text-brand"
                    >
                      {item.name}
                    </Link>
                    <div className="text-xs text-muted">{item.code}</div>
                  </td>
                  <td className="px-4 py-3 text-muted">{item.category ?? "—"}</td>
                  <td className="px-4 py-3 text-muted">
                    {formName.get(item.formCode) ?? item.formCode}
                  </td>
                  <td className="px-4 py-3 text-muted">
                    {workflowName.get(item.workflowCode) ?? item.workflowCode}
                  </td>
                  <td className="px-4 py-3 text-muted">{item.sort}</td>
                  <td className="px-4 py-3">
                    {item.status === "ACTIVE" ? (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs text-emerald-600">启用</span>
                    ) : (
                      <span className="rounded-full bg-line/60 px-2 py-0.5 text-xs text-muted">停用</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <ItemRowActions id={item.id} status={item.status} />
                      <Link
                        href={`/console/system/service-items/${item.id}`}
                        className="text-xs text-brand hover:underline"
                      >
                        编辑
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function ServiceItemsPage() {
  return (
    <Suspense fallback={<div className="text-sm text-muted">加载中…</div>}>
      <ServiceItemList />
    </Suspense>
  );
}
