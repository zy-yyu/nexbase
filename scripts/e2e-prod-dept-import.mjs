import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://101.37.32.204";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });

await page.goto(base + "/login", { waitUntil: "domcontentloaded", timeout: 30000 });
await page.fill("#email", "admin@demo.edu");
await page.fill("#password", "Admin@123");
await page.click("button:has-text('登录')");
await page.waitForURL("**/console", { timeout: 30000 });

await page.goto(base + "/console/system/departments/import", { waitUntil: "domcontentloaded" });
await page.waitForSelector("textarea", { timeout: 20000 });

const suffix = String(Date.now()).slice(-4);
const parent = "verify-parent-" + suffix;
const child = "verify-child-" + suffix;

await page.fill("textarea", [
  "验证学院," + parent,
  "验证系," + child + "," + parent + ",10",
  "坏行,1bad",
].join("\n"));

await page.click("button:has-text('开始导入')");
await page.waitForSelector("text=导入结果", { timeout: 25000 });
await page.waitForTimeout(900);

const body = (await page.locator("main").first().innerText()).replace(/\s+/g, " ");
console.log("1) 统计：" + ((body.match(/成功 \d+ 个 · 跳过 \d+ 个 · 失败 \d+ 个/) ?? ["（无）"])[0]));
console.log("2) 非法编码被拦：" + (body.includes("编码需以小写字母开头") ? "是" : "否"));
console.log("3) 批次标识：" + parent + " / " + child);

await browser.close();
