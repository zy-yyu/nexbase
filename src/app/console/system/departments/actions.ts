"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth/session";
import { departmentInputSchema } from "@/lib/department/schema";
import { recordAudit } from "@/lib/audit";

export type DepartmentResult = { ok: true } | { ok: false; error: string };

async function guard() {
  const session = await getSession();
  if (!session) return { session: null, error: "登录已失效，请重新登录" as const };
  if (!session.permissions.includes("system")) {
    return { session: null, error: "没有系统管理权限" as const };
  }
  return { session, error: null };
}

/** 收集某部门的全部下级 id，用于阻止把部门挂到自己的子孙下面 */
async function descendantIds(tenantId: string, rootId: string): Promise<string[]> {
  const all = await prisma.department.findMany({
    where: { tenantId },
    select: { id: true, parentId: true },
  });

  const childrenOf = new Map<string, string[]>();
  for (const row of all) {
    if (!row.parentId) continue;
    const list = childrenOf.get(row.parentId) ?? [];
    list.push(row.id);
    childrenOf.set(row.parentId, list);
  }

  const result: string[] = [];
  const queue = [rootId];
  while (queue.length > 0) {
    const current = queue.shift() as string;
    if (result.includes(current)) continue;
    result.push(current);
    queue.push(...(childrenOf.get(current) ?? []));
  }
  return result;
}

export async function saveDepartmentAction(input: unknown, id?: string): Promise<DepartmentResult> {
  const check = await guard();
  if (!check.session) return { ok: false, error: check.error };

  const parsed = departmentInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "参数不合法" };
  }
  const data = parsed.data;
  const tenantId = check.session.tenant.id;

  if (id && data.parentId === id) {
    return { ok: false, error: "上级部门不能是自己" };
  }

  if (id && data.parentId) {
    const descendants = await descendantIds(tenantId, id);
    if (descendants.includes(data.parentId)) {
      return { ok: false, error: "不能把部门挂到自己的下级部门下面" };
    }
  }

  if (data.parentId) {
    const parent = await prisma.department.findFirst({
      where: { id: data.parentId, tenantId },
      select: { id: true },
    });
    if (!parent) return { ok: false, error: "上级部门不存在" };
  }

  const conflict = await prisma.department.findFirst({
    where: { tenantId, code: data.code, ...(id ? { id: { not: id } } : {}) },
    select: { id: true },
  });
  if (conflict) return { ok: false, error: "该编码已被其他部门占用" };

  if (id) {
    const existing = await prisma.department.findFirst({ where: { id, tenantId }, select: { id: true } });
    if (!existing) return { ok: false, error: "部门不存在" };

    await prisma.department.update({
      where: { id },
      data: { name: data.name, code: data.code, parentId: data.parentId ?? null, sort: data.sort },
    });
  } else {
    await prisma.department.create({
      data: {
        tenantId,
        name: data.name,
        code: data.code,
        parentId: data.parentId ?? null,
        sort: data.sort,
      },
    });
  }

  await recordAudit({
    tenantId,
    userId: check.session.user.id,
    action: "DEPARTMENT_SAVE",
    resource: "department",
    resourceId: data.code,
    detail: { name: data.name, parentId: data.parentId ?? null },
  });

  revalidatePath("/console/system/departments");
  return { ok: true };
}

export async function deleteDepartmentAction(id: string): Promise<DepartmentResult> {
  const check = await guard();
  if (!check.session) return { ok: false, error: check.error };

  const tenantId = check.session.tenant.id;
  const existing = await prisma.department.findFirst({
    where: { id, tenantId },
    include: { _count: { select: { users: true, children: true } } },
  });
  if (!existing) return { ok: false, error: "部门不存在" };

  if (existing._count.children > 0) {
    return { ok: false, error: "该部门下还有子部门，请先处理子部门" };
  }
  if (existing._count.users > 0) {
    return { ok: false, error: `还有 ${existing._count.users} 个用户属于该部门，请先调整他们的部门` };
  }

  await prisma.department.delete({ where: { id } });

  await recordAudit({
    tenantId,
    userId: check.session.user.id,
    action: "DEPARTMENT_DELETE",
    resource: "department",
    resourceId: existing.code,
    detail: { name: existing.name },
  });

  revalidatePath("/console/system/departments");
  return { ok: true };
}
