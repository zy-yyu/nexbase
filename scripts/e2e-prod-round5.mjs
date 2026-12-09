import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://101.37.32.204";
const browser = await chromium.launch({ channel: "msedge", headless: true });

async function loginAs(email, password) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  await page.goto(base + "/login", { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.fill("#email", email);
  await page.fill("#password", password);
  await page.click("button:has-text('登录')");
  await page.waitForURL("**/console", { timeout: 30000 });
  return page;
}

const admin = await loginAs("admin@demo.edu", "Admin@123");

// 1) 消息中心
await admin.goto(base + "/console/notifications", { waitUntil: "domcontentloaded" });
await admin.waitForTimeout(800);
const notes = (await admin.locator("main").first().innerText()).replace(/\s+/g, " ");
console.log("1) 消息中心筛选按钮：", ["全部", "未读", "待办", "办结", "驳回"].every((k) => notes.includes(k)));

// 2) CSV 导出
const csvRes = await admin.request.get(base + "/api/export/users");
const csv = await csvRes.text();
console.log("2) 用户 CSV：", csvRes.status(), "带 BOM：", csv.charCodeAt(0) === 0xfeff);

// 3) 批量选择框
await admin.goto(base + "/console/system/users", { waitUntil: "domcontentloaded" });
await admin.waitForSelector('input[name="ids"]', { timeout: 20000 });
console.log("3) 用户列表有批量选择框：", (await admin.locator('input[name="ids"]').count()) > 0);

// 4) 附件类型限制：设计器里能配
await admin.goto(base + "/console/form/new", { waitUntil: "domcontentloaded" });
await admin.waitForTimeout(800);
const designer = (await admin.locator("main").first().innerText()).replace(/\s+/g, " ");
console.log("4) 设计器含人员选择/金额/日期区间：",
  designer.includes("人员选择") && designer.includes("金额") && designer.includes("日期区间"));

await browser.close();
