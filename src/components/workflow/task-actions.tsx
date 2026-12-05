"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { decideTaskAction } from "@/app/console/workflow/actions";

export function TaskActions({ taskId }: { taskId: string }) {
  const router = useRouter();
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function decide(action: "approve" | "reject") {
    setError("");
    startTransition(async () => {
      const result = await decideTaskAction({ taskId, action, comment });
      if (!result.ok) {
        setError(result.error ?? "操作失败");
        return;
      }
      setComment("");
      router.refresh();
    });
  }

  return (
    <div className="mt-4 space-y-2">
      <textarea
        value={comment}
        onChange={(event) => setComment(event.target.value)}
        rows={2}
        placeholder="审批意见（可选）"
        className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none transition-colors focus:border-brand focus:ring-4 focus:ring-brand/10"
      />
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() => decide("approve")}
          className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-strong disabled:opacity-60"
        >
          同意
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => decide("reject")}
          className="rounded-lg border border-line px-4 py-2 text-sm text-muted transition-colors hover:border-red-300 hover:text-red-600 disabled:opacity-60"
        >
          驳回
        </button>
        {error ? <span className="text-xs text-red-500">{error}</span> : null}
        {pending ? <span className="text-xs text-muted">处理中…</span> : null}
      </div>
    </div>
  );
}
