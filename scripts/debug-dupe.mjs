import { chromium } from "playwright-core";
const base = "http://127.0.0.1:3114";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });

await page.goto(base + "/login", { waitUntil: "domcontentloaded" });
await page.fill("#email", "student@demo.edu");
await page.fill("#password", "Student@123");
await page.click("button:has-text('登录')");
await page.waitForURL("**/console", { timeout: 30000 });

await page.goto(base + "/console/hall/mine", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(700);
await page.locator('a[href^="/console/workflow/"]').first().click();
await page.waitForTimeout(1500);

console.log("URL:", page.url());
console.log("申请内容 出现次数:", await page.locator("text=申请内容").count());
console.log("main 元素个数:", await page.locator("main").count());
console.log("正文长度:", (await page.locator("main").first().innerText()).length);
const html = await page.content();
console.log("页面 HTML 中 /api/files/ 出现次数:", (html.match(/\/api\/files\//g) ?? []).length);
await browser.close();
