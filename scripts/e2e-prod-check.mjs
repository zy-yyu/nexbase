import { chromium } from "playwright-core";
const base = process.argv[2] ?? "http://101.37.32.204";
const browser = await chromium.launch({ channel: "msedge", headless: true });

async function login(email, password) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 950 } });
  await page.goto(base + "/login", { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.fill("#email", email);
  await page.fill("#password", password);
  await page.click("button:has-text('登录')");
  await page.waitForURL("**/console", { timeout: 30000 });
  return page;
}

const admin = await login("admin@demo.edu", "Admin@123");
await admin.goto(base + "/console/system", { waitUntil: "domcontentloaded" });
await admin.waitForSelector("text=部门管理", { timeout: 20000 });
console.log("1) 系统管理出现「部门管理」入口");

await admin.goto(base + "/console/system/departments", { waitUntil: "domcontentloaded" });
await admin.waitForSelector("text=部门管理", { timeout: 20000 });
const rows = await admin.locator("tbody tr").count();
const names = (await admin.locator("tbody tr td:first-child").allInnerTexts()).map((t) => t.trim());
console.log("2) 部门列表：" + rows + " 个 —— " + names.join(" / "));

const student = await login("student@demo.edu", "Student@123");
await student.goto(base + "/console/hall/mine", { waitUntil: "domcontentloaded" });
await student.waitForTimeout(900);
const cancelButtons = await student.locator("button:has-text('撤回')").count();
const cancelledTags = (await student.locator("main").innerText()).match(/已撤销/g)?.length ?? 0;
console.log("3) 我的申请：可撤回按钮 " + cancelButtons + " 个，已撤销记录 " + cancelledTags + " 条");

await browser.close();
