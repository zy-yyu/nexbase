import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth/session";
import { UserRowActions } from "./user-row-actions";

export const metadata: Metadata = {
  title: "用户管理",
};

const inputClass =
  "rounded-lg border border-line bg-background px-3 py-2 text-sm outline-none transition-colors focus:border-brand/60";

async function UserList({ q, status }: { q?: string; status?: string }) {
  const session = await requirePermission("system");
  const tenantId = session.tenant.id;

  const users = await prisma.user.findMany({
    where: {
      tenantId,
      ...(q
        ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }] }
        : {}),
      ...(status === "ACTIVE" || status === "DISABLED" ? { status } : {}),
    },
    orderBy: [{ createdAt: "asc" }],
    include: { department: { select: { name: true } }, roles: { include: { role: { select: { name: true, code: true } } } } },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">用户管理</h1>
          <p className="mt-1 text-sm text-muted">当前租户共 {users.length} 个账号（按筛选条件）。</p>
        </div>
        <Link
          href="/console/system/users/new"
          className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-strong"
        >
          新建账号
        </Link>
      </div>

      <form className="flex flex-wrap items-center gap-3" action="/console/system/users">
        <input name="q" defaultValue={q ?? ""} placeholder="搜索姓名或邮箱" className={`${inputClass} w-56`} />
        <select name="status" defaultValue={status ?? ""} className={inputClass}>
          <option value="">全部状态</option>
          <option value="ACTIVE">启用</option>
          <option value="DISABLED">停用</option>
        </select>
        <button type="submit" className="rounded-lg border border-line px-4 py-2 text-sm text-muted transition-colors hover:bg-surface hover:text-foreground">
          筛选
        </button>
      </form>

      {users.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line p-10 text-center text-sm text-muted">
          没有符合条件的账号。
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-line">
          <table className="w-full text-sm">
            <thead className="bg-surface text-left text-xs text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">账号</th>
                <th className="px-4 py-3 font-medium">部门</th>
                <th className="px-4 py-3 font-medium">角色</th>
                <th className="px-4 py-3 font-medium">状态</th>
                <th className="px-4 py-3 font-medium">最后登录</th>
                <th className="px-4 py-3 font-medium">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {users.map((user) => (
                <tr key={user.id} className="transition-colors hover:bg-surface/60">
                  <td className="px-4 py-3">
                    <Link href={`/console/system/users/${user.id}`} className="font-medium transition-colors hover:text-brand">
                      {user.name}
                    </Link>
                    <div className="text-xs text-muted">{user.email}</div>
                  </td>
                  <td className="px-4 py-3 text-muted">{user.department?.name ?? "—"}</td>
                  <td className="px-4 py-3 text-muted">
                    {user.roles.length ? user.roles.map((entry) => entry.role.name).join("、") : "—"}
                  </td>
                  <td className="px-4 py-3">
                    {user.status === "ACTIVE" ? (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs text-emerald-600">启用</span>
                    ) : (
                      <span className="rounded-full bg-line/60 px-2 py-0.5 text-xs text-muted">停用</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted">
                    {user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString("zh-CN", { hour12: false }) : "从未登录"}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <UserRowActions id={user.id} status={user.status === "ACTIVE" ? "ACTIVE" : "DISABLED"} />
                      <Link href={`/console/system/users/${user.id}`} className="text-xs text-brand hover:underline">
                        编辑
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  const { q, status } = await searchParams;
  return (
    <Suspense fallback={<div className="text-sm text-muted">加载中…</div>}>
      <UserList q={q} status={status} />
    </Suspense>
  );
}
