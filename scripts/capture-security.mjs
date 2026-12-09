import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://127.0.0.1:3138";
const browser = await chromium.launch({ channel: "msedge", headless: true });

async function loginOn(context, email, password) {
  const page = await context.newPage();
  await page.goto(base + "/login", { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.fill("#email", email);
  await page.fill("#password", password);
  await page.click("button:has-text('登录')");
  await page.waitForURL("**/console", { timeout: 30000 });
  return page;
}

// 造两台设备：一个普通上下文，一个改过 UA 的上下文（模拟另一台机器）
const desktop = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const laptop = await browser.newContext({
  viewport: { width: 1280, height: 900 },
  userAgent:
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
});

await loginOn(laptop, "admin@demo.edu", "Admin@123");
const page = await loginOn(desktop, "admin@demo.edu", "Admin@123");

await page.goto(base + "/console/settings/security", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(900);
await page.locator("main").first().screenshot({ path: "docs/assets/manual/12-security.png" });

const text = await page.locator("main").first().innerText();
console.log("设备行数：", (text.match(/登录于/g) ?? []).length);
console.log("含设备名：", text.includes("Edge") || text.includes("Chrome"));
console.log("saved 12-security");

await browser.close();
