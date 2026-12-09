import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://101.37.32.204";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

await page.goto(base + "/login", { waitUntil: "domcontentloaded", timeout: 30000 });
await page.fill("#email", "admin@demo.edu");
await page.fill("#password", "Admin@123");
await page.click("button:has-text('登录')");
await page.waitForURL("**/console", { timeout: 30000 });

await page.goto(base + "/console/form/new", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(900);
const text = (await page.locator("main").first().innerText()).replace(/\s+/g, " ");
console.log("1) 设计器有「金额」：", text.includes("金额"));
console.log("2) 设计器有「日期区间」：", text.includes("日期区间"));

// 点一下金额按钮，确认能加字段
const amountBtn = page.locator('button:has-text("金额")').first();
if ((await amountBtn.count()) > 0) {
  await amountBtn.click();
  await page.waitForTimeout(500);
  const preview = (await page.locator("main").first().innerText()).replace(/\s+/g, " ");
  console.log("3) 点击后字段出现在预览：", preview.includes("金额"));
}

await browser.close();
