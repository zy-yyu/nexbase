import { site } from "@/lib/site";
import { SiteLogo } from "./site-logo";

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-10 md:flex-row md:items-center md:justify-between">
        <div className="space-y-2">
          <SiteLogo />
          <p className="max-w-sm text-sm leading-6 text-muted">{site.description}</p>
        </div>
        <div className="flex flex-wrap gap-x-8 gap-y-2 text-sm text-muted">
          <a href="#capabilities" className="hover:text-foreground">能力矩阵</a>
          <a href="#scenarios" className="hover:text-foreground">场景模块</a>
          <a href="#architecture" className="hover:text-foreground">技术架构</a>
          <a href="#" className="hover:text-foreground">开源许可</a>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto max-w-6xl px-6 py-5 text-xs text-muted">
          © {site.copyrightYear} 云枢 NexBase · 通用智能应用底座
        </div>
      </div>
    </footer>
  );
}
