import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://127.0.0.1:3131";
const out = process.argv[3] ?? "F:/Project/_shots/dashboard.png";

const browser = await chromium.launch({ channel: "msedge", headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1200 }, deviceScaleFactor: 1.5 });

await page.goto(base + "/login", { waitUntil: "domcontentloaded", timeout: 30000 });
await page.fill("#email", "admin@demo.edu");
await page.fill("#password", "Admin@123");
await page.click("button:has-text('登录')");
await page.waitForURL("**/console", { timeout: 30000 });
await page.waitForTimeout(2000);

await page.screenshot({ path: out, fullPage: true });
console.log("saved", out);

await browser.close();
