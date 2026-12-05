import type { Metadata } from "next";
import { Suspense } from "react";
import { requireSession } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "工作台",
};

function Card({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-line bg-background p-5">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-2 text-lg font-semibold">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

async function Dashboard() {
  const session = await requireSession();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">工作台</h1>
        <p className="mt-1 text-sm text-muted">
          欢迎回来，{session.user.name}。下面的信息来自你当前登录的租户与角色。
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card label="当前租户" value={session.tenant.name} hint={session.tenant.code} />
        <Card
          label="角色"
          value={session.roles.map((role) => role.name).join("、") || "无"}
          hint={session.roles.map((role) => role.dataScope).join("、")}
        />
        <Card label="已授予权限" value={String(session.permissions.length)} hint="菜单与操作点" />
        <Card label="登录账号" value={session.user.email} hint={session.user.id.slice(0, 12)} />
      </div>

      <div className="rounded-xl border border-line bg-background p-6">
        <h2 className="text-sm font-semibold">权限清单</h2>
        <p className="mt-1 text-xs text-muted">这些是服务端会话解析出来的权限码，左侧菜单按它渲染。</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {session.permissions.map((code) => (
            <span
              key={code}
              className="rounded-full border border-line bg-surface px-3 py-1 font-mono text-xs text-muted"
            >
              {code}
            </span>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-dashed border-line p-6">
        <h2 className="text-sm font-semibold">下一步</h2>
        <p className="mt-1 text-sm leading-6 text-muted">
          办事大厅、流程管理与表单管理还在建设中。当前这一版已经打通了登录、会话、权限解析与菜单渲染，
          之后新增的模块会沿用同一套权限码。
        </p>
      </div>
    </div>
  );
}

export default function ConsolePage() {
  return (
    <Suspense fallback={<div className="h-40 animate-pulse rounded-xl bg-line/40" />}>
      <Dashboard />
    </Suspense>
  );
}
