import { site } from "@/lib/site";
import { SiteLogo } from "./site-logo";

const icp = process.env.NEXT_PUBLIC_ICP;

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
          <a
            href="https://github.com/zy-yyu/nexbase/blob/main/LICENSE"
            target="_blank"
            rel="noreferrer"
            className="hover:text-foreground"
          >
            开源许可
          </a>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-6 py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <span>© {site.copyrightYear} 云枢 NexBase · 通用智能应用底座</span>
          {icp ? (
            <a
              href="https://beian.miit.gov.cn"
              target="_blank"
              rel="noreferrer"
              className="hover:text-foreground"
            >
              {icp}
            </a>
          ) : null}
        </div>
      </div>
    </footer>
  );
}
