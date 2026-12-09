import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth/session";

/** 导出表单定义为 JSON（不含提交数据），便于在环境间搬运或作为模板复用 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  const session = await getSession();
  if (!session) return new Response("未登录", { status: 401 });
  if (!session.permissions.includes("form")) {
    return new Response("没有表单管理权限", { status: 403 });
  }

  const { code } = await params;

  const form = await prisma.formDefinition.findUnique({
    where: { tenantId_code: { tenantId: session.tenant.id, code } },
  });

  if (!form) return new Response("表单不存在", { status: 404 });

  const payload = {
    code: form.code,
    name: form.name,
    description: form.description ?? "",
    version: form.version,
    schema: form.schema,
    exportedAt: new Date().toISOString(),
  };

  return new Response(JSON.stringify(payload, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="form-${form.code}.json"`,
    },
  });
}
