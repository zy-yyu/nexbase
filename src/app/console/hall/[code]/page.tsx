import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { prisma } from "@/lib/db";
import { requireSession } from "@/lib/auth/session";
import { formSchemaSchema } from "@/lib/form/schema";
import { FormRenderer } from "@/components/form/form-renderer";
import { startServiceAction } from "../actions";

export const metadata: Metadata = {
  title: "办理事项",
};

async function ServiceForm({ code }: { code: string }) {
  const session = await requireSession();

  const service = await prisma.serviceItem.findUnique({
    where: { tenantId_code: { tenantId: session.tenant.id, code } },
  });
  if (!service || service.status !== "ACTIVE") notFound();

  const form = await prisma.formDefinition.findUnique({
    where: { tenantId_code: { tenantId: session.tenant.id, code: service.formCode } },
  });
  if (!form) notFound();

  const parsed = formSchemaSchema.safeParse(form.schema);
  if (!parsed.success) {
    return (
      <div className="rounded-xl border border-line bg-background p-6">
        <h1 className="text-sm font-semibold">事项配置有误</h1>
        <pre className="mt-3 overflow-x-auto rounded-lg bg-surface p-4 text-xs text-red-500">
          {JSON.stringify(parsed.error.issues, null, 2)}
        </pre>
      </div>
    );
  }

  const action = startServiceAction.bind(null, code);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/console/hall" className="text-sm text-muted hover:text-foreground">
          ← 返回办事大厅
        </Link>
        <span className="font-mono text-xs text-muted">{service.code}</span>
      </div>

      <div>
        <h1 className="text-xl font-semibold tracking-tight">{service.name}</h1>
        <p className="mt-1 text-sm text-muted">{service.description}</p>
      </div>

      <FormRenderer schema={parsed.data} action={action} successHref="/console/hall/mine" />
    </div>
  );
}

export default function ServicePage({ params }: { params: Promise<{ code: string }> }) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-line/40" />}>
      <ServiceWrapper params={params} />
    </Suspense>
  );
}

async function ServiceWrapper({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <ServiceForm code={code} />;
}
