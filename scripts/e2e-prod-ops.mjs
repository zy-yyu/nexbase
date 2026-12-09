import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://101.37.32.204";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

const health = await page.request.get(base + "/api/health");
const body = await health.json();
const headerId = health.headers()["x-request-id"];
console.log("1) 请求 ID 透传：", Boolean(headerId) && body.requestId === headerId);

await page.goto(base + "/login", { waitUntil: "domcontentloaded" });
await page.fill("#email", "admin@demo.edu");
await page.fill("#password", "Admin@123");
await page.click("button:has-text('登录')");
await page.waitForURL("**/console", { timeout: 30000 });

await page.waitForSelector('a[href="#main-content"]', { timeout: 15000 });
console.log("2) 跳过导航链接：", true);

await page.waitForSelector('nav a[aria-current="page"]', { timeout: 15000 });
console.log("3) aria-current：", (await page.locator('nav a[aria-current="page"]').count()) > 0);

await page.keyboard.press("Tab");
const focused = await page.evaluate(() => document.activeElement?.textContent?.trim() ?? "");
console.log("4) 首个 Tab 焦点：", focused.includes("跳到主要内容") ? "跳到主要内容" : focused.slice(0, 16));

await browser.close();
