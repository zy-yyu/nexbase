import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth/session";
import { RolePermissionForm } from "../role-permission-form";

export const metadata: Metadata = {
  title: "配置角色权限",
};

async function EditRolePermissions({ id }: { id: string }) {
  const session = await requirePermission("system");
  const tenantId = session.tenant.id;

  const role = await prisma.role.findFirst({
    where: { id, tenantId },
    include: { permissions: { include: { permission: { select: { code: true } } } } },
  });
  if (!role) notFound();

  const permissions = await prisma.permission.findMany({
    orderBy: [{ sort: "asc" }, { code: "asc" }],
    select: { code: true, name: true },
  });

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">配置角色权限</h1>
        <p className="mt-1 text-sm text-muted">
          {role.name}（{role.code}）
        </p>
      </div>
      <RolePermissionForm
        roleId={role.id}
        roleName={role.name}
        permissions={permissions}
        selected={role.permissions.map((entry) => entry.permission.code)}
      />
    </div>
  );
}

export default async function EditRolePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense fallback={<div className="text-sm text-muted">加载中…</div>}>
      <EditRolePermissions id={id} />
    </Suspense>
  );
}
