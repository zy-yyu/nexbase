"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toggleUserStatusAction } from "./actions";
import { resetUserPasswordAction } from "./password-actions";

export function UserRowActions({ id, status }: { id: string; status: "ACTIVE" | "DISABLED" }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function run(task: () => Promise<{ ok: boolean; error?: string }>) {
    startTransition(async () => {
      const result = await task();
      if (!result.ok) {
        window.alert(result.error ?? "操作失败");
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="flex items-center gap-3 text-xs">
      <button
        type="button"
        disabled={pending}
        onClick={() => run(() => toggleUserStatusAction(id))}
        className="text-muted transition-colors hover:text-foreground disabled:opacity-50"
      >
        {status === "ACTIVE" ? "停用" : "启用"}
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          const password = window.prompt("输入新密码（至少 8 位），留空取消");
          if (!password) return;
          run(() => resetUserPasswordAction(id, password));
        }}
        className="text-muted transition-colors hover:text-foreground disabled:opacity-50"
      >
        重置密码
      </button>
    </div>
  );
}
