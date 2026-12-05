"use server";

import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth/session";
import { formSchemaSchema, validateValues } from "@/lib/form/schema";
import { startInstance } from "@/lib/workflow/engine";

export type StartServiceResult =
  | { ok: true; data: { instanceId: string } }
  | { ok: false; errors: Record<string, string> };

export async function startServiceAction(
  serviceCode: string,
  values: Record<string, unknown>,
): Promise<StartServiceResult> {
  const session = await getSession();
  if (!session) return { ok: false, errors: { _form: "登录已失效，请重新登录" } };
  if (!session.permissions.includes("hall")) {
    return { ok: false, errors: { _form: "没有办事大厅的权限" } };
  }

  const service = await prisma.serviceItem.findUnique({
    where: { tenantId_code: { tenantId: session.tenant.id, code: serviceCode } },
  });
  if (!service || service.status !== "ACTIVE") {
    return { ok: false, errors: { _form: "事项不存在或已下线" } };
  }

  const form = await prisma.formDefinition.findUnique({
    where: { tenantId_code: { tenantId: session.tenant.id, code: service.formCode } },
  });
  if (!form) return { ok: false, errors: { _form: "事项绑定的表单缺失" } };

  const parsed = formSchemaSchema.safeParse(form.schema);
  if (!parsed.success) return { ok: false, errors: { _form: "表单定义无效，请联系管理员" } };

  const validation = validateValues(parsed.data, values);
  if (!validation.ok) return { ok: false, errors: validation.errors };

  const started = await startInstance({
    tenantId: session.tenant.id,
    definitionCode: service.workflowCode,
    initiatorId: session.user.id,
    formCode: service.formCode,
    formData: validation.data,
  });

  if (!started.ok) return { ok: false, errors: { _form: started.error } };

  return { ok: true, data: { instanceId: started.data.instanceId } };
}
