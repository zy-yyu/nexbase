import { chromium, devices } from "playwright-core";

const base = process.argv[2] ?? "http://101.37.32.204";
const browser = await chromium.launch({ channel: "msedge", headless: true });

const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
await page.goto(base + "/login", { waitUntil: "domcontentloaded", timeout: 30000 });
await page.fill("#email", "admin@demo.edu");
await page.fill("#password", "Admin@123");
await page.click("button:has-text('登录')");
await page.waitForURL("**/console", { timeout: 30000 });

const res = await page.goto(base + "/console/analytics", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(1200);
const text = (await page.locator("main").first().innerText()).replace(/\s+/g, " ");
console.log("1) 效率分析页：", res.status(), "指标卡：", ["发起量", "办结量", "通过率"].every((k) => text.includes(k)));

// 手机端表格是否可横向滚动
const mobileCtx = await browser.newContext({ ...devices["iPhone 13"] });
const mobile = await mobileCtx.newPage();
await mobile.goto(base + "/login", { waitUntil: "domcontentloaded", timeout: 30000 });
await mobile.fill("#email", "admin@demo.edu");
await mobile.fill("#password", "Admin@123");
await mobile.click("button:has-text('登录')");
await mobile.waitForURL("**/console", { timeout: 30000 });
await mobile.goto(base + "/console/system/users", { waitUntil: "domcontentloaded" });
await mobile.waitForTimeout(900);
const scrollable = await mobile.evaluate(() => {
  const table = document.querySelector("table");
  if (!table) return "no-table";
  const style = getComputedStyle(table.parentElement);
  return style.overflowX;
});
console.log("2) 手机端表格容器 overflow-x：", scrollable);

await browser.close();
