import { chromium } from "playwright-core";
const base = "http://101.37.32.204";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });

await page.goto(base + "/login", { waitUntil: "domcontentloaded", timeout: 30000 });
await page.fill("#email", "admin@demo.edu");
await page.fill("#password", "Admin@123");
await page.click("button:has-text('登录')");
await page.waitForURL("**/console", { timeout: 30000 });

await page.goto(base + "/console/system/users", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(600);
console.log("1) 用户列表有「批量导入」入口：" + ((await page.locator("a:has-text('批量导入')").count()) > 0 ? "是" : "否"));

const userImport = await page.goto(base + "/console/system/users/import", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(400);
console.log("2) 用户导入页 " + userImport.status() + "，文本域：" + ((await page.locator("textarea").count()) > 0 ? "有" : "无"));

await page.goto(base + "/console/system/workflows", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(600);
const exportCount = await page.locator('a:has-text("导出")').count();
console.log("3) 流程列表导出链接：" + exportCount + " 条");

const href = await page.locator('a:has-text("导出")').first().getAttribute("href");
const res = await page.request.get(base + href);
const json = await res.json();
console.log("4) 导出接口 " + res.status() + "，节点数 " + (json.schema?.nodes?.length ?? 0));

const wfImport = await page.goto(base + "/console/system/workflows/import", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(400);
console.log("5) 流程导入页 " + wfImport.status());

await browser.close();
