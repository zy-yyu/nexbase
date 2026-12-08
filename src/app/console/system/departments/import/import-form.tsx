"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { importDepartmentsAction, type ImportSummary } from "../actions";

const EXAMPLE = `# 部门名称,编码,上级编码,排序
信息工程学院,xxgc
计算机科学系,cs,xxgc,10
软件工程系,se,xxgc,20
教务处,jwc,,5`;

export function DepartmentImportForm() {
  const router = useRouter();
  const [text, setText] = useState(EXAMPLE);
  const [result, setResult] = useState<ImportSummary | null>(null);
  const [pending, startTransition] = useTransition();

  function submit() {
    setResult(null);
    startTransition(async () => {
      const summary = await importDepartmentsAction(text);
      setResult(summary);
      if (summary.ok && summary.created.length > 0) router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      <section className="rounded-xl border border-line bg-background p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">粘贴部门列表</h2>
          <button
            type="button"
            onClick={() => setText(EXAMPLE)}
            className="text-xs text-muted hover:text-foreground"
          >
            填入示例
          </button>
        </div>

        <p className="mt-1 text-xs leading-6 text-muted">
          每行一个部门：<span className="font-mono">名称,编码[,上级编码][,排序]</span>。
          支持中英文逗号与制表符，<span className="font-mono">#</span> 开头的行会被忽略。
          上级可以来自这次导入，也可以已经存在于系统中。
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
            href="/console/system/departments"
            className="rounded-lg border border-line px-5 py-2.5 text-sm text-muted transition-colors hover:bg-surface hover:text-foreground"
          >
            返回部门列表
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
              成功 {result.created.length} 个 · 跳过 {result.skipped.length} 个 · 失败{" "}
              {result.failed.length} 个
            </p>
          )}

          {result.created.length > 0 ? (
            <div className="mt-3">
              <p className="text-xs font-medium text-emerald-600">已创建</p>
              <p className="mt-1 text-xs text-muted">
                {result.created.map((row) => `${row.name}（${row.code}）`).join("、")}
              </p>
            </div>
          ) : null}

          {result.skipped.length > 0 ? (
            <div className="mt-3">
              <p className="text-xs font-medium text-muted">已跳过</p>
              <ul className="mt-1 space-y-0.5 text-xs text-muted">
                {result.skipped.map((row) => (
                  <li key={row.code}>
                    <span className="font-mono">{row.code}</span> — {row.reason}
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
                    第 {row.line} 行 · <span className="font-mono">{row.code || "—"}</span> — {row.message}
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
