import { chromium, devices } from "playwright-core";

const base = process.argv[2] ?? "http://127.0.0.1:3185";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const context = await browser.newContext({ ...devices["iPhone 13"] });
const page = await context.newPage();

await page.goto(base + "/login", { waitUntil: "domcontentloaded" });
await page.fill("#email", "admin@demo.edu");
await page.fill("#password", "Admin@123");
await page.click("button:has-text('登录')");
await page.waitForURL("**/console", { timeout: 30000 });

for (const path of ["/console", "/console?again=1"]) {
  await page.goto(base + path, { waitUntil: "domcontentloaded" });
  for (const delay of [300, 800, 1500, 2500, 4000]) {
    await page.waitForTimeout(delay === 300 ? 300 : delay - (delay === 800 ? 300 : delay === 1500 ? 800 : delay === 2500 ? 1500 : 2500));
    const width = await page.evaluate(() => ({
      doc: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
    }));
    console.log(`${path} @${delay}ms  文档 ${width.doc} / 视口 ${width.client}  溢出 ${width.doc - width.client}`);
  }
}

await browser.close();
