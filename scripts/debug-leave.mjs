import { chromium } from "playwright-core";
const base = "http://127.0.0.1:3113";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });

await page.goto(base + "/login", { waitUntil: "domcontentloaded" });
await page.fill("#email", "student@demo.edu");
await page.fill("#password", "Student@123");
await page.click("button:has-text('登录')");
await page.waitForURL("**/console", { timeout: 30000 });

await page.goto(base + "/console/hall/leave", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(800);
const fields = await page.locator("input, select, textarea").evaluateAll((els) =>
  els.map((e) => ({ id: e.id, name: e.getAttribute("name"), type: e.getAttribute("type"), required: e.hasAttribute("required") }))
);
console.log("=== 表单字段 ===");
console.log(JSON.stringify(fields, null, 1));

await page.fill("#reason", "撤回测试");
await page.fill("#startDate", "2026-12-25");
await page.fill("#endDate", "2026-12-26");
await page.fill("#contact", "13800001111");
await page.locator("label:has-text('事假') input").first().check();
await page.click("button:has-text('提交')");
await page.waitForTimeout(3000);
console.log("=== 提交后 URL ===", page.url());
const text = await page.locator("main").innerText();
console.log("=== 页面提示 ===");
console.log(text.slice(0, 400));
await browser.close();
