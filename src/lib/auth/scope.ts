import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import type { SessionUser } from "./session";

export type ScopeLevel = "SELF" | "DEPARTMENT" | "DEPARTMENT_AND_CHILDREN" | "ALL";

const RANK: Record<ScopeLevel, number> = {
  SELF: 0,
  DEPARTMENT: 1,
  DEPARTMENT_AND_CHILDREN: 2,
  ALL: 3,
};

export const SCOPE_LABEL: Record<ScopeLevel, string> = {
  SELF: "仅本人",
  DEPARTMENT: "本部门",
  DEPARTMENT_AND_CHILDREN: "本部门及下级",
  ALL: "全部",
};

/** 一个用户可能有多个角色，取其中最大的数据范围 */
export function resolveScopeLevel(roles: { dataScope: string }[]): ScopeLevel {
  let level: ScopeLevel = "SELF";
  for (const role of roles) {
    const candidate = role.dataScope as ScopeLevel;
    if (!(candidate in RANK)) continue;
    if (RANK[candidate] > RANK[level]) level = candidate;
  }
  return level;
}

/** 取部门及其全部下级部门的 id 集合 */
export async function getDepartmentSubtreeIds(
  tenantId: string,
  rootId: string | null,
): Promise<string[]> {
  if (!rootId) return [];

  const all = await prisma.department.findMany({
    where: { tenantId },
    select: { id: true, parentId: true },
  });

  const childrenOf = new Map<string, string[]>();
  for (const department of all) {
    if (!department.parentId) continue;
    const list = childrenOf.get(department.parentId) ?? [];
    list.push(department.id);
    childrenOf.set(department.parentId, list);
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

/**
 * 按数据范围生成流程实例的查询条件。
 * 没有部门信息时退化为"仅本人"，避免因数据缺失而扩大可见范围。
 */
export async function instanceScopeWhere(session: SessionUser): Promise<Prisma.WorkflowInstanceWhereInput> {
  const level = resolveScopeLevel(session.roles);
  const tenantId = session.tenant.id;

  if (level === "ALL") return { tenantId };

  if (level === "SELF" || !session.user.departmentId) {
    return { tenantId, initiatorId: session.user.id };
  }

  const departmentIds =
    level === "DEPARTMENT"
      ? [session.user.departmentId]
      : await getDepartmentSubtreeIds(tenantId, session.user.departmentId);

  return {
    tenantId,
    initiator: { departmentId: { in: departmentIds } },
  };
}

/** 给界面用的一句话描述当前生效范围 */
export function describeScope(session: SessionUser): string {
  const level = resolveScopeLevel(session.roles);
  if (level === "SELF") return SCOPE_LABEL.SELF;
  if (level === "ALL") return SCOPE_LABEL.ALL;
  return session.user.departmentId ? SCOPE_LABEL[level] : `${SCOPE_LABEL[level]}（未分配部门，按本人处理）`;
}
