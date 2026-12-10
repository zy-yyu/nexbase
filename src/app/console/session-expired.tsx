"use client";

import { useEffect, useRef } from "react";
import { logoutAction } from "@/lib/auth/actions";

/**
 * 会话失效时的兜底页。
 *
 * 为什么不是 redirect()：控制台外壳在 Suspense 里流式输出，
 * 等发现会话无效时响应头已经发出，服务端再也发不出 302，
 * 用户只会看到一片空白（实测撤销会话后就是这样）。
 *
 * 为什么不能直接跳 /login：代理看到 cookie 还在，会把 /login 又转回 /console，
 * 形成死循环——人再也登不回来。所以必须先走「退出登录」把 cookie 清掉。
 */
export function SessionExpired() {
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      formRef.current?.requestSubmit();
    }, 1200);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface p-6">
      <div className="w-full max-w-sm rounded-xl border border-line bg-background p-6 text-center">
        <h1 className="text-base font-semibold">登录已失效</h1>
        <p className="mt-2 text-sm text-muted">
          你的登录状态已过期，或已在其他设备上被注销。正在返回登录页…
        </p>
        <form ref={formRef} action={logoutAction} className="mt-4">
          <button
            type="submit"
            className="inline-block rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-strong"
          >
            重新登录
          </button>
        </form>
      </div>
    </div>
  );
}
