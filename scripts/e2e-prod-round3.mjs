import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://101.37.32.204";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

await page.goto(base + "/login", { waitUntil: "domcontentloaded", timeout: 30000 });
await page.fill("#email", "admin@demo.edu");
await page.fill("#password", "Admin@123");
await page.click("button:has-text('登录')");
await page.waitForURL("**/console", { timeout: 30000 });

// 1) 配置搬迁页
const cfg = await page.goto(base + "/console/system/import-config", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(800);
const text = (await page.locator("main").first().innerText()).replace(/\s+/g, " ");
console.log("1) 配置搬迁页", cfg.status(), "，导出入口：", text.includes("下载配置包"), "，导入入口：", text.includes("开始导入"));

// 2) 导出接口
const res = await page.request.get(base + "/api/export/config");
const bundle = await res.json();
console.log("2) 导出接口", res.status(), "部门", bundle.departments?.length, "角色", bundle.roles?.length,
  "表单", bundle.forms?.length, "流程", bundle.workflows?.length, "事项", bundle.serviceItems?.length);

// 3) 通知设置页
const notif = await page.goto(base + "/console/settings/notifications", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(800);
const ntext = (await page.locator("main").first().innerText()).replace(/\s+/g, " ");
console.log("3) 通知设置页", notif.status(), "，三类通知：", ["有新待办", "申请办结", "申请被驳回"].every((k) => ntext.includes(k)));

// 4) API 错误格式统一
const err = await page.request.get(base + "/api/forms/nosuch/export");
const errBody = await err.json().catch(() => null);
console.log("4) API 错误格式：", errBody?.error?.code ?? "（不是统一格式）", err.status());

await browser.close();
