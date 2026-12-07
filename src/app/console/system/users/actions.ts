"use server";

import { hash } from "bcryptjs";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth/session";
import { userInputSchema, validatePassword } from "@/lib/user/schema";
import { recordAudit } from "@/lib/audit";

export type UserResult = { ok: true } | { ok: false; error: string };

async function assertSystemAdmin() {
  const session = await getSession();
  if (!session) return { session: null, error: "登录已失效，请重新登录" as const };
  if (!session.permissions.includes("system")) {
    return { session: null, error: "没有系统管理权限" as const };
  }
  return { session, error: null };
}

async function resolveRoleIds(tenantId: string, roleCodes: string[]): Promise<string[]> {
  const roles = await prisma.role.findMany({
    where: { tenantId, code: { in: roleCodes } },
    select: { id: true, code: true },
  });
  if (roles.length !== roleCodes.length) {
    const found = new Set(roles.map((role) => role.code));
    const missing = roleCodes.filter((code) => !found.has(code));
    throw new Error(`角色不存在：${missing.join("、")}`);
  }
  return roles.map((role) => role.id);
}

/** 新建（id 为空）或编辑用户 */
export async function saveUserAction(input: unknown, id?: string): Promise<UserResult> {
  const guard = await assertSystemAdmin();
  if (!guard.session) return { ok: false, error: guard.error };

  const parsed = userInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "参数不合法" };
  }
  const data = parsed.data;
  const tenantId = guard.session.tenant.id;

  const passwordError = validatePassword(data.password, !id);
  if (passwordError) return { ok: false, error: passwordError };

  let roleIds: string[];
  try {
    roleIds = await resolveRoleIds(tenantId, data.roleCodes);
  } catch (error) {
    return { ok: false, error: (error as Error).message };
  }

  if (id) {
    const existing = await prisma.user.findFirst({ where: { id, tenantId } });
    if (!existing) return { ok: false, error: "用户不存在" };

    const conflict = await prisma.user.findFirst({
      where: { tenantId, email: data.email, id: { not: id } },
      select: { id: true },
    });
    if (conflict) return { ok: false, error: "该邮箱已被其他账号使用" };

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id },
        data: {
          name: data.name,
          email: data.email,
          phone: data.phone || null,
          departmentId: data.departmentId || null,
          status: data.status,
          ...(data.password ? { passwordHash: await hash(data.password, 10) } : {}),
        },
      });
      await tx.userRole.deleteMany({ where: { userId: id } });
      await tx.userRole.createMany({ data: roleIds.map((roleId) => ({ userId: id, roleId })) });

      // 改密码或停用后，强制旧会话失效
      if (data.password || data.status === "DISABLED") {
        await tx.session.updateMany({
          where: { userId: id, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }
    });
  } else {
    const existing = await prisma.user.findFirst({
      where: { tenantId, email: data.email },
      select: { id: true },
    });
    if (existing) return { ok: false, error: "该邮箱已存在" };

    const passwordHash = await hash(data.password as string, 10);

    await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          tenantId,
          name: data.name,
          email: data.email,
          phone: data.phone || null,
          departmentId: data.departmentId || null,
          status: data.status,
          passwordHash,
        },
      });
      await tx.userRole.createMany({ data: roleIds.map((roleId) => ({ userId: created.id, roleId })) });
    });
  }

  await recordAudit({
    tenantId,
    userId: guard.session.user.id,
    action: id ? "USER_UPDATE" : "USER_CREATE",
    resource: "user",
    resourceId: data.email,
    detail: { name: data.name, roleCodes: data.roleCodes, status: data.status },
  });

  revalidatePath("/console/system/users");
  return { ok: true };
}

/** 启用或停用账号；停用会立即撤销该用户的全部会话 */
export async function toggleUserStatusAction(id: string): Promise<UserResult> {
  const guard = await assertSystemAdmin();
  if (!guard.session) return { ok: false, error: guard.error };

  const user = await prisma.user.findFirst({
    where: { id, tenantId: guard.session.tenant.id },
    select: { id: true, status: true },
  });
  if (!user) return { ok: false, error: "用户不存在" };

  const next = user.status === "ACTIVE" ? "DISABLED" : "ACTIVE";

  await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id: user.id }, data: { status: next } });
    if (next === "DISABLED") {
      await tx.session.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } });
    }
  });

  await recordAudit({
    tenantId: guard.session.tenant.id,
    userId: guard.session.user.id,
    action: "USER_TOGGLE",
    resource: "user",
    resourceId: id,
    detail: { status: next },
  });

  revalidatePath("/console/system/users");
  return { ok: true };
}
