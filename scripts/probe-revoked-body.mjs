import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://127.0.0.1:3180";
const browser = await chromium.launch({ channel: "msedge", headless: true });

async function login(password = "Teacher@123") {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(base + "/login", { waitUntil: "domcontentloaded" });
  await page.fill("#email", "teacher@demo.edu");
  await page.fill("#password", password);
  await page.click("button:has-text('登录')");
  await page.waitForURL("**/console", { timeout: 30000 });
  return { ctx, page };
}

const a = await login();
const b = await login();

await a.page.goto(base + "/console/settings/security", { waitUntil: "domcontentloaded" });
await a.page.waitForTimeout(700);
await a.page.locator('button:has-text("退出其他所有设备")').click();
await a.page.waitForTimeout(1500);

await b.page.goto(base + "/console?t=" + Date.now(), { waitUntil: "domcontentloaded" });
await b.page.waitForTimeout(800);

const text = (await b.page.locator("body").innerText()).replace(/\s+/g, " ").slice(0, 400);
console.log("页面文本：", text || "（空）");

await browser.close();
