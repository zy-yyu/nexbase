import type { Metadata } from "next";
import { Suspense } from "react";
import { requirePermission } from "@/lib/auth/session";
import { ListSkeleton } from "@/components/console/ui";
import { WorkflowEditor } from "../workflow-editor";
import { loadEditorContext } from "../context";

export const metadata: Metadata = {
  title: "新建流程",
};

async function NewWorkflow() {
  const session = await requirePermission("system");
  const context = await loadEditorContext(session.tenant.id);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">新建流程</h1>
        <p className="mt-1 text-sm text-muted">
          开始节点自动创建；审批节点需要指定处理人角色；连线决定流转顺序。
        </p>
      </div>
      <WorkflowEditor roles={context.roles} fieldOptions={context.fieldOptions} />
    </div>
  );
}

export default function NewWorkflowPage() {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <NewWorkflow />
    </Suspense>
  );
}
