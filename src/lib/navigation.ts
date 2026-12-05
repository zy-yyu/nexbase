export type NavItem = {
  code: string;
  label: string;
  href: string;
  ready: boolean;
};

export const CONSOLE_NAV: NavItem[] = [
  { code: "console", label: "工作台", href: "/console", ready: true },
  { code: "hall", label: "办事大厅", href: "/console/hall", ready: false },
  { code: "workflow", label: "流程管理", href: "/console/workflow", ready: false },
  { code: "form", label: "表单管理", href: "/console/form", ready: false },
  { code: "system", label: "系统管理", href: "/console/system", ready: false },
];
