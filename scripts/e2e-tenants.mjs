import { chromium } from "playwright-core";

const channel = process.env.E2E_CHANNEL ?? "msedge";

const base = process.argv[2] ?? "http://127.0.0.1:3174";
const browser = await chromium.launch({ channel, headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 1100 } });

await page.goto(base + "/login", { waitUntil: "domcontentloaded", timeout: 30000 });
await page.fill("#email", "admin@demo.edu");
await page.fill("#password", "Admin@123");
await page.click("button:has-text('登录')");
await page.waitForURL("**/console", { timeout: 30000 });

// 1) 菜单里有租户管理
const nav = (await page.locator("aside").innerText()).replace(/\s+/g, " ");
console.log("1) 侧边栏有租户管理：", nav.includes("租户管理"), "｜菜单：", nav.slice(0, 100));

await page.goto(base + "/console/platform/tenants", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(800);
const listText = (await page.locator("main").first().innerText()).replace(/\s+/g, " ");
console.log("2) 列出已有租户：", listText.includes("demo") && listText.includes("新建租户"), "｜片段：", listText.slice(0, 90));

// 2) 建一个新租户
const suffix = String(Date.now()).slice(-4);
const code = "e2e" + suffix;
await page.fill('input[name="code"]', code);
await page.fill('input[name="name"]', "端到端测试学院");
await page.fill('input[name="adminEmail"]', `admin@${code}.edu`);
await page.fill('input[name="adminName"]', "测试管理员");
await page.click('button:has-text("创建租户")');
await page.waitForTimeout(2500);

const afterCreate = (await page.locator("main").first().innerText()).replace(/\s+/g, " ");
// 初始密码含 + = ? 这类符号，不能用窄字符集截取
const pwd = (afterCreate.match(/初始密码：\s*(\S+)/) ?? [])[1] ?? "";
console.log("3) 创建成功并显示初始密码：", Boolean(pwd), pwd ? "(已获取)" : "");
console.log("4) 列表出现新租户：", afterCreate.includes(code));

// 3) 用新管理员登录
const ctx = await browser.newContext();
const fresh = await ctx.newPage();
await fresh.goto(base + "/login", { waitUntil: "domcontentloaded" });
await fresh.fill("#email", `admin@${code}.edu`);
await fresh.fill("#password", pwd);
await fresh.click("button:has-text('登录')");
await fresh.waitForTimeout(2500);
const loggedIn = fresh.url().includes("/console");
console.log("5) 新租户管理员能登录：", loggedIn);
if (loggedIn) {
  const dash = (await fresh.locator("main").first().innerText()).replace(/\s+/g, " ");
  console.log("6) 看得到自己的租户名：", dash.includes("端到端测试学院") || dash.includes(code));
}

console.log("CODE=" + code);
await browser.close();
