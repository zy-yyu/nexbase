import { chromium, devices } from "playwright-core";

const base = process.argv[2] ?? "http://101.37.32.204";
const browser = await chromium.launch({ channel: "msedge", headless: true });

async function loginAs(email, password, contextOptions = {}) {
  const context = await browser.newContext(contextOptions);
  const page = await context.newPage();
  await page.goto(base + "/login", { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.fill("#email", email);
  await page.fill("#password", password);
  await page.click("button:has-text('登录')");
  await page.waitForURL("**/console", { timeout: 30000 });
  return page;
}

const admin = await loginAs("admin@demo.edu", "Admin@123", { viewport: { width: 1280, height: 900 } });

const health = await admin.goto(base + "/console/system/health", { waitUntil: "domcontentloaded" });
await admin.waitForTimeout(800);
const healthText = (await admin.locator("main").first().innerText()).replace(/\s+/g, " ");
console.log("1) 运行状态页：", health.status(), "数据库正常：", /数据库\s*正常/.test(healthText), "定时任务：", /定时任务\s*已启用/.test(healthText));

const dict = await admin.goto(base + "/console/system/dictionaries", { waitUntil: "domcontentloaded" });
await admin.waitForTimeout(700);
const dictText = (await admin.locator("main").first().innerText()).replace(/\s+/g, " ");
console.log("2) 数据字典页：", dict.status(), "有新建表单：", dictText.includes("新建字典"));

// 移动端导航
const mobile = await loginAs("student@demo.edu", "Student@123", { ...devices["iPhone 13"] });
const burger = mobile.locator('button[aria-label="打开导航菜单"]');
await burger.waitFor({ state: "visible", timeout: 15000 });
console.log("3) 手机端有导航按钮：", await burger.isVisible());
await burger.click();
await mobile.waitForTimeout(400);
const items = await mobile.locator('nav[aria-label="主导航"] a').allInnerTexts();
console.log("4) 抽屉菜单：", items.join(" / "));

await browser.close();
