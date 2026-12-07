import { chromium } from "playwright-core";
const base = "http://127.0.0.1:3114";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

await page.goto(base + "/login", { waitUntil: "domcontentloaded" });
await page.fill("#email", "student@demo.edu");
await page.fill("#password", "Student@123");
await page.click("button:has-text('登录')");
await page.waitForURL("**/console", { timeout: 30000 });

await page.goto(base + "/console/hall/mine", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(700);
await page.locator('a[href^="/console/workflow/"]').first().click();
await page.waitForTimeout(300);
await page.screenshot({ path: "F:/Project/_shots/transition-300ms.png", fullPage: false });
const countAt300 = await page.locator('a[href^="/api/files/"]').count();
await page.waitForTimeout(2000);
await page.screenshot({ path: "F:/Project/_shots/transition-2300ms.png", fullPage: false });
const countAt2300 = await page.locator('a[href^="/api/files/"]').count();
console.log("300ms 时链接数:", countAt300, "| 2300ms 时链接数:", countAt2300);
const visibleBlocks = await page.locator("text=申请内容").count();
console.log("「申请内容」可见块数:", visibleBlocks);
await browser.close();
