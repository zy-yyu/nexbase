import type { Metadata } from "next";
import { Suspense } from "react";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth/session";
import { ServiceItemForm } from "../service-item-form";

export const metadata: Metadata = {
  title: "新建事项",
};

async function NewServiceItem() {
  const session = await requirePermission("system");
  const tenantId = session.tenant.id;

  const [forms, workflows, existing] = await Promise.all([
    prisma.formDefinition.findMany({
      where: { tenantId },
      orderBy: { createdAt: "asc" },
      select: { code: true, name: true, status: true },
    }),
    prisma.workflowDefinition.findMany({
      where: { tenantId },
      orderBy: { createdAt: "asc" },
      select: { code: true, name: true, status: true },
    }),
    prisma.serviceItem.findMany({ where: { tenantId }, select: { category: true } }),
  ]);

  const categories = [...new Set(existing.map((item) => item.category).filter(Boolean))] as string[];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">新建事项</h1>
        <p className="mt-1 text-sm text-muted">选择一个表单和一条流程，它们会组合成大厅里的一个办理入口。</p>
      </div>
      <ServiceItemForm forms={forms} workflows={workflows} categories={categories} />
    </div>
  );
}

export default function NewServiceItemPage() {
  return (
    <Suspense fallback={<div className="text-sm text-muted">加载中…</div>}>
      <NewServiceItem />
    </Suspense>
  );
}
