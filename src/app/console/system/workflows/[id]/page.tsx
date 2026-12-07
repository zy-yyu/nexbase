import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth/session";
import { ListSkeleton } from "@/components/console/ui";
import { WorkflowEditor } from "../workflow-editor";
import { fromWorkflowSchema } from "../builder";
import { loadEditorContext } from "../context";

export const metadata: Metadata = {
  title: "编辑流程",
};

async function EditWorkflow({ id }: { id: string }) {
  const session = await requirePermission("system");
  const tenantId = session.tenant.id;

  const flow = await prisma.workflowDefinition.findFirst({ where: { id, tenantId } });
  if (!flow) notFound();

  const context = await loadEditorContext(tenantId);
  const draft = fromWorkflowSchema(flow.schema as { nodes?: []; edges?: [] });

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">编辑流程</h1>
        <p className="mt-1 text-sm text-muted">
          {flow.name}（{flow.code}）· 当前 v{flow.version}
        </p>
      </div>
      <WorkflowEditor
        roles={context.roles}
        fieldOptions={context.fieldOptions}
        initial={{
          id: flow.id,
          code: flow.code,
          name: flow.name,
          description: flow.description ?? "",
          status: flow.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
          nodes: draft.nodes,
          edges: draft.edges,
        }}
      />
    </div>
  );
}

export default async function EditWorkflowPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense fallback={<ListSkeleton />}>
      <EditWorkflow id={id} />
    </Suspense>
  );
}
