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
await page.waitForTimeout(800);
await page.locator('a[href^="/console/workflow/"]').first().click();
await page.waitForTimeout(1200);

const hrefs = await page.locator('a[href^="/api/files/"]').evaluateAll((els) =>
  els.map((e) => ({ href: e.getAttribute("href"), text: e.textContent?.trim(), parent: e.parentElement?.tagName }))
);
console.log(JSON.stringify(hrefs, null, 1));
await browser.close();
