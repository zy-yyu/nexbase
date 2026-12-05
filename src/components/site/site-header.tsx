import { site } from "@/lib/site";
import { SiteLogo } from "./site-logo";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <SiteLogo />
        <nav className="hidden items-center gap-8 text-sm text-muted md:flex">
          {site.nav.map((item) => (
            <a key={item.label} href={item.href} className="transition-colors hover:text-foreground">
              {item.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <a href="#" className="hidden text-sm text-muted transition-colors hover:text-foreground sm:block">
            登录
          </a>
          <a
            href="#architecture"
            className="rounded-full bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-strong"
          >
            进入控制台
          </a>
        </div>
      </div>
    </header>
  );
}
