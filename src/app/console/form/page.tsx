import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "表单管理",
};

async function FormList() {
  const session = await requirePermission("form");

  const forms = await prisma.formDefinition.findMany({
    where: { tenantId: session.tenant.id },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">表单管理</h1>
          <p className="mt-1 text-sm text-muted">
            表单由 JSON Schema 描述，渲染器按 Schema 生成界面与校验。改字段不需要改前端代码。
          </p>
        </div>
        <Link
          href="/console/form/new"
          className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-strong"
        >
          新建表单
        </Link>
      </div>

      {forms.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line p-10 text-center text-sm text-muted">
          还没有表单定义。
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {forms.map((form) => (
            <Link
              key={form.id}
              href={`/console/form/${form.code}`}
              className="group flex flex-col rounded-xl border border-line bg-background p-5 transition-colors hover:border-brand/40"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold group-hover:text-brand">{form.name}</h2>
                <span className="rounded-full bg-surface px-2 py-0.5 font-mono text-[10px] text-muted">
                  v{form.version}
                </span>
              </div>
              <p className="mt-1 font-mono text-xs text-muted">{form.code}</p>
              {form.description ? (
                <p className="mt-3 flex-1 text-sm leading-6 text-muted">{form.description}</p>
              ) : null}
              <span className="mt-4 text-xs text-brand">查看并填写 →</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ConsoleFormPage() {
  return (
    <Suspense fallback={<div className="h-40 animate-pulse rounded-xl bg-line/40" />}>
      <FormList />
    </Suspense>
  );
}
