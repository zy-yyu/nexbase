import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://101.37.32.204";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });

await page.goto(base + "/login", { waitUntil: "domcontentloaded", timeout: 30000 });
await page.fill("#email", "admin@demo.edu");
await page.fill("#password", "Admin@123");
await page.click("button:has-text('登录')");
await page.waitForURL("**/console", { timeout: 30000 });

await page.goto(base + "/console/form", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(700);
const exportLinks = await page.locator('a:has-text("导出")').count();
console.log("1) 表单导出链接：" + exportLinks + " 个");

const href = await page.locator('a:has-text("导出")').first().getAttribute("href");
const res = await page.request.get(base + href);
const payload = await res.json();
console.log("2) 导出接口 " + res.status() + " · 字段数 " + (payload.schema?.fields?.length ?? 0) + " · code=" + payload.code);

await page.goto(base + "/console/form/import", { waitUntil: "domcontentloaded" });
await page.waitForSelector("textarea", { timeout: 20000 });
await page.fill("textarea", JSON.stringify(payload));
await page.click("button:has-text('开始导入')");
await page.waitForSelector("text=导入结果", { timeout: 25000 });
await page.waitForTimeout(900);
const body = (await page.locator("main").first().innerText()).replace(/\s+/g, " ");
console.log("3) 导入结果：" + ((body.match(/已创建草稿：[^（]*（[^）]*）/) ?? ["（失败）"])[0]));
console.log("4) 冲突自动改名：" + (body.includes("已自动改为") ? "是" : "否"));

await browser.close();
