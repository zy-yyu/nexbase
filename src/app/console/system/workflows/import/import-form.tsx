"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { importWorkflowAction, type WorkflowImportResult } from "../actions";

export function WorkflowImportForm() {
  const router = useRouter();
  const [text, setText] = useState("");
  const [result, setResult] = useState<WorkflowImportResult | null>(null);
  const [pending, startTransition] = useTransition();

  function submit() {
    setResult(null);
    startTransition(async () => {
      const summary = await importWorkflowAction(text);
      setResult(summary);
      if (summary.ok) router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      <section className="rounded-xl border border-line bg-background p-6">
        <h2 className="text-sm font-semibold">粘贴流程 JSON</h2>
        <p className="mt-1 text-xs leading-6 text-muted">
          在流程列表里点「导出」会得到这样的文件。导入后以草稿状态创建，编码冲突会自动加后缀。
        </p>

        <textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          rows={14}
          spellCheck={false}
          placeholder={'{\n  "code": "leave-approval",\n  "name": "请假审批",\n  "schema": { "nodes": [...], "edges": [...] }\n}'}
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
            href="/console/system/workflows"
            className="rounded-lg border border-line px-5 py-2.5 text-sm text-muted transition-colors hover:bg-surface hover:text-foreground"
          >
            返回流程列表
          </Link>
        </div>
      </section>

      {result ? (
        <section className="rounded-xl border border-line bg-background p-6">
          <h2 className="text-sm font-semibold">导入结果</h2>
          {result.ok && result.code ? (
            <div className="mt-2 text-sm">
              <p className="text-emerald-600">
                已创建草稿：{result.name}（<span className="font-mono">{result.code}</span>）
              </p>
              {result.renamed ? (
                <p className="mt-1 text-xs text-amber-600">原编码已存在，已自动改为上面的新编码</p>
              ) : null}
              <Link href="/console/system/workflows" className="mt-3 inline-block text-xs text-brand hover:underline">
                去看流程列表 →
              </Link>
            </div>
          ) : (
            <p className="mt-2 text-sm text-red-600">{result.error ?? "导入失败"}</p>
          )}
        </section>
      ) : null}
    </div>
  );
}
