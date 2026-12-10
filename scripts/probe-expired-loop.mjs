import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://127.0.0.1:3183";
const browser = await chromium.launch({ channel: "msedge", headless: true });

async function login() {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(base + "/login", { waitUntil: "domcontentloaded" });
  await page.fill("#email", "teacher@demo.edu");
  await page.fill("#password", "Teacher@123");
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
await b.page.waitForTimeout(4000);

const url = new URL(b.page.url());
const body = (await b.page.locator("body").innerText()).replace(/\s+/g, " ").slice(0, 120);
const hasLoginForm = (await b.page.locator('input[id="email"]').count()) > 0;

console.log("1) 最终地址：", url.pathname);
console.log("2) 看到登录表单：", hasLoginForm);
console.log("3) 页面文本：", body || "（空）");

// 4) 能否重新登录
if (hasLoginForm) {
  await b.page.fill("#email", "teacher@demo.edu");
  await b.page.fill("#password", "Teacher@123");
  await b.page.click("button:has-text('登录')");
  await b.page.waitForTimeout(2500);
  console.log("4) 重新登录成功：", b.page.url().includes("/console"));
}

await a.ctx.close();
await b.ctx.close();
await browser.close();
