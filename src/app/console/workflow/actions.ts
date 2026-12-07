"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth/session";
import { completeTask } from "@/lib/workflow/engine";
import { recordAudit } from "@/lib/audit";

export type DecisionResult = { ok: boolean; error?: string };

export async function decideTaskAction(input: {
  taskId: string;
  action: "approve" | "reject";
  comment?: string;
}): Promise<DecisionResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: "登录已失效，请重新登录" };
  if (!session.permissions.includes("workflow")) return { ok: false, error: "没有审批权限" };

  const result = await completeTask({
    tenantId: session.tenant.id,
    taskId: input.taskId,
    actorId: session.user.id,
    action: input.action,
    comment: input.comment?.trim() || undefined,
  });

  if (!result.ok) return { ok: false, error: result.error };

  await recordAudit({
    tenantId: session.tenant.id,
    userId: session.user.id,
    action: input.action === "approve" ? "WORKFLOW_APPROVE" : "WORKFLOW_REJECT",
    resource: "workflow_instance",
    resourceId: result.data.instanceId,
    detail: { taskId: input.taskId, comment: input.comment ?? null },
  });

  revalidatePath("/console/workflow");
  revalidatePath(`/console/workflow/${result.data.instanceId}`);
  return { ok: true };
}
