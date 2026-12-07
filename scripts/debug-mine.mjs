import { chromium } from "playwright-core";
const base = "http://127.0.0.1:3113";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });

await page.goto(base + "/login", { waitUntil: "domcontentloaded" });
await page.fill("#email", "student@demo.edu");
await page.fill("#password", "Student@123");
await page.click("button:has-text('登录')");
await page.waitForURL("**/console", { timeout: 30000 });

await page.goto(base + "/console/hall/mine", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(1200);
const text = await page.locator("main").innerText();
console.log("=== 我的申请页面文本 ===");
console.log(text.slice(0, 600));
const buttons = await page.locator("button").allInnerTexts();
console.log("=== 按钮 ===");
console.log(buttons.join(" | "));
await browser.close();
