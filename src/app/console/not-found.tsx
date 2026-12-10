import Link from "next/link";

/**
 * 控制台内的 404：留在框架里（侧边栏 + 顶栏还在），
 * 而不是把整页替换成根级 404 让用户失去导航。
 */
export default function ConsoleNotFound() {
  return (
    <div className="mx-auto max-w-lg space-y-3 rounded-xl border border-line bg-background p-8 text-center">
      <p className="text-sm font-medium text-brand">404</p>
      <h1 className="text-xl font-semibold tracking-tight">找不到这个页面</h1>
      <p className="text-sm leading-6 text-muted">
        链接可能已失效，或你没有访问权限。可以从左侧菜单重新进入，也可以直接回工作台。
      </p>
      <div className="flex items-center justify-center gap-3 pt-2">
        <Link
          href="/console"
          className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-strong"
        >
          回工作台
        </Link>
        <Link
          href="/console/hall"
          className="rounded-lg border border-line px-4 py-2 text-sm text-muted transition-colors hover:bg-surface hover:text-foreground"
        >
          去办事大厅
        </Link>
      </div>
    </div>
  );
}
