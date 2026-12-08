import { chromium } from "playwright-core";
const base = "http://101.37.32.204";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

await page.goto(base + "/login", { waitUntil: "domcontentloaded", timeout: 30000 });
await page.fill("#email", "admin@demo.edu");
await page.fill("#password", "Admin@123");
await page.click("button:has-text('登录')");
await page.waitForURL("**/console", { timeout: 30000 });

const pages = [
  ["/console", "工作台"],
  ["/console/hall", "办事大厅"],
  ["/console/workflow", "流程管理"],
  ["/console/workflow/all", "全部申请"],
  ["/console/system", "系统管理"],
  ["/console/system/users", "用户管理"],
  ["/console/system/audit", "审计日志"],
  ["/console/system/departments", "部门管理"],
  ["/console/system/workflows", "流程设计"],
];

for (const [path, label] of pages) {
  const res = await page.goto(base + path, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.waitForTimeout(400);
  const text = await page.locator("body").innerText();
  const ok = res.status() === 200 && text.includes(label);
  console.log((ok ? "✓ " : "✗ ") + path + " — " + res.status() + (ok ? "" : " | " + text.replace(/\s+/g, " ").slice(0, 60)));
}

await browser.close();
