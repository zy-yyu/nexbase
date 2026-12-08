"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { importUsersAction, type UserImportSummary } from "../actions";

const EXAMPLE = `# 姓名,邮箱,角色编码[,部门编码][,初始密码]
张三,zhangsan@demo.edu,student
李四,lisi@demo.edu,teacher;dean,cs
王五,wangwu@demo.edu,student,cs,Init@2026`;

export function UserImportForm({ roleCodes }: { roleCodes: string[] }) {
  const router = useRouter();
  const [text, setText] = useState(EXAMPLE);
  const [result, setResult] = useState<UserImportSummary | null>(null);
  const [pending, startTransition] = useTransition();

  function submit() {
    setResult(null);
    startTransition(async () => {
      const summary = await importUsersAction(text);
      setResult(summary);
      if (summary.ok && summary.created.length > 0) router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      <section className="rounded-xl border border-line bg-background p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">粘贴用户列表</h2>
          <button
            type="button"
            onClick={() => setText(EXAMPLE)}
            className="text-xs text-muted hover:text-foreground"
          >
            填入示例
          </button>
        </div>

        <p className="mt-1 text-xs leading-6 text-muted">
          每行一个用户：<span className="font-mono">姓名,邮箱,角色编码[,部门编码][,初始密码]</span>。
          多个角色用 <span className="font-mono">;</span> 分隔。不填密码会**自动生成随机密码**，导入后在下方显示一次。
        </p>

        <p className="mt-2 text-xs text-muted">
          可用角色：
          <span className="font-mono">{roleCodes.join(" / ") || "（尚无角色）"}</span>
        </p>

        <textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          rows={12}
          spellCheck={false}
          className="mt-3 w-full rounded-lg border border-line bg-surface px-3 py-2 font-mono text-xs leading-6 outline-none transition-colors focus:border-brand/60"
        />

        <div className="mt-4 flex items-center gap-3">
          <button
            type="button"
            onClick={submit}
            disabled={pending || text.trim().length === 0}
            className="rounded-lg bg-brand px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-brand-strong disabled:opacity-60"
          >
            {pending ? "导入中…" : "开始导入"}
          </button>
          <Link
            href="/console/system/users"
            className="rounded-lg border border-line px-5 py-2.5 text-sm text-muted transition-colors hover:bg-surface hover:text-foreground"
          >
            返回用户列表
          </Link>
        </div>
      </section>

      {result ? (
        <section className="rounded-xl border border-line bg-background p-6">
          <h2 className="text-sm font-semibold">导入结果</h2>

          {result.error ? (
            <p className="mt-2 text-sm text-red-600">{result.error}</p>
          ) : (
            <p className="mt-1 text-xs text-muted">
              成功 {result.created.length} 个 · 跳过 {result.skipped.length} 个 · 失败 {result.failed.length} 个
            </p>
          )}

          {result.created.some((row) => row.password) ? (
            <div className="mt-4 rounded-lg border border-amber-300 bg-amber-50 p-3">
              <p className="text-xs font-medium text-amber-800">
                以下初始密码只显示这一次，请立即转交本人并提醒登录后修改
              </p>
              <ul className="mt-2 space-y-1 font-mono text-xs text-amber-900">
                {result.created
                  .filter((row) => row.password)
                  .map((row) => (
                    <li key={row.email}>
                      {row.email} — {row.password}
                    </li>
                  ))}
              </ul>
            </div>
          ) : null}

          {result.created.length > 0 ? (
            <div className="mt-3">
              <p className="text-xs font-medium text-emerald-600">已创建</p>
              <p className="mt-1 text-xs text-muted">
                {result.created.map((row) => `${row.name}（${row.email}）`).join("、")}
              </p>
            </div>
          ) : null}

          {result.skipped.length > 0 ? (
            <div className="mt-3">
              <p className="text-xs font-medium text-muted">已跳过</p>
              <ul className="mt-1 space-y-0.5 text-xs text-muted">
                {result.skipped.map((row) => (
                  <li key={row.email}>
                    <span className="font-mono">{row.email}</span> — {row.reason}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {result.failed.length > 0 ? (
            <div className="mt-3">
              <p className="text-xs font-medium text-red-600">未通过</p>
              <ul className="mt-1 space-y-0.5 text-xs text-red-600/90">
                {result.failed.map((row, index) => (
                  <li key={`${row.line}-${index}`}>
                    第 {row.line} 行 · <span className="font-mono">{row.email || "—"}</span> — {row.message}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
