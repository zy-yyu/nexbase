import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth/session";
import { ServiceItemForm } from "../service-item-form";

export const metadata: Metadata = {
  title: "编辑事项",
};

async function EditServiceItem({ id }: { id: string }) {
  const session = await requirePermission("system");
  const tenantId = session.tenant.id;

  const item = await prisma.serviceItem.findFirst({ where: { id, tenantId } });
  if (!item) notFound();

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

  const categories = [...new Set(existing.map((entry) => entry.category).filter(Boolean))] as string[];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">编辑事项</h1>
        <p className="mt-1 text-sm text-muted">
          {item.name}（{item.code}）
        </p>
      </div>
      <ServiceItemForm
        forms={forms}
        workflows={workflows}
        categories={categories}
        initial={{
          id: item.id,
          code: item.code,
          name: item.name,
          category: item.category ?? "",
          description: item.description ?? "",
          formCode: item.formCode,
          workflowCode: item.workflowCode,
          sort: item.sort,
          status: item.status,
        }}
      />
    </div>
  );
}

export default async function EditServiceItemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense fallback={<div className="text-sm text-muted">加载中…</div>}>
      <EditServiceItem id={id} />
    </Suspense>
  );
}
