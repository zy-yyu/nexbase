import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://127.0.0.1:3182";
const browser = await chromium.launch({ channel: "msedge", headless: true });

async function login(email, password) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(base + "/login", { waitUntil: "domcontentloaded" });
  await page.fill("#email", email);
  await page.fill("#password", password);
  await page.click("button:has-text('登录')");
  await page.waitForURL("**/console", { timeout: 30000 });
  return { ctx, page };
}

// 1) 学生越权访问系统管理
{
  const { ctx, page } = await login("student@demo.edu", "Student@123");
  await page.goto(base + "/console/system", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(900);
  const text = (await page.locator("body").innerText()).replace(/\s+/g, " ").slice(0, 160);
  console.log("1) 学生访问 /console/system 看到：", text || "（空白页）", "｜地址：", new URL(page.url()).pathname);
  await ctx.close();
}

// 2) 被撤销的会话
{
  const a = await login("teacher@demo.edu", "Teacher@123");
  const b = await login("teacher@demo.edu", "Teacher@123");

  await a.page.goto(base + "/console/settings/security", { waitUntil: "domcontentloaded" });
  await a.page.waitForTimeout(700);
  await a.page.locator('button:has-text("退出其他所有设备")').click();
  await a.page.waitForTimeout(1500);

  await b.page.goto(base + "/console?t=" + Date.now(), { waitUntil: "domcontentloaded" });
  await b.page.waitForTimeout(2500);
  const text = (await b.page.locator("body").innerText()).replace(/\s+/g, " ").slice(0, 160);
  console.log("2) 被撤销会话访问 /console 看到：", text || "（空白页）", "｜地址：", new URL(b.page.url()).pathname);

  await a.ctx.close();
  await b.ctx.close();
}

await browser.close();
