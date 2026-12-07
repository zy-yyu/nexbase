import type { Metadata } from "next";
import { Suspense } from "react";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth/session";
import { UserForm } from "../user-form";

export const metadata: Metadata = {
  title: "新建账号",
};

async function NewUser() {
  const session = await requirePermission("system");
  const tenantId = session.tenant.id;

  const [roles, departments] = await Promise.all([
    prisma.role.findMany({ where: { tenantId }, orderBy: { code: "asc" }, select: { code: true, name: true } }),
    prisma.department.findMany({ where: { tenantId }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">新建账号</h1>
        <p className="mt-1 text-sm text-muted">创建后立即可以登录，无需等待激活。</p>
      </div>
      <UserForm roles={roles} departments={departments} />
    </div>
  );
}

export default function NewUserPage() {
  return (
    <Suspense fallback={<div className="text-sm text-muted">加载中…</div>}>
      <NewUser />
    </Suspense>
  );
}
