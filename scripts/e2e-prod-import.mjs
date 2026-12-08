import { chromium } from "playwright-core";
const base = "http://101.37.32.204";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });

await page.goto(base + "/login", { waitUntil: "domcontentloaded", timeout: 30000 });
await page.fill("#email", "admin@demo.edu");
await page.fill("#password", "Admin@123");
await page.click("button:has-text('登录')");
await page.waitForURL("**/console", { timeout: 30000 });

// 1. 批量导入入口
await page.goto(base + "/console/system/departments", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(600);
console.log("1) 部门列表有「批量导入」入口：" + ((await page.locator("a:has-text('批量导入')").count()) > 0 ? "是" : "否"));

// 2. 导入页
const res = await page.goto(base + "/console/system/departments/import", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(500);
const hasTextarea = (await page.locator("textarea").count()) > 0;
console.log("2) 导入页状态 " + res.status() + "，文本域存在：" + (hasTextarea ? "是" : "否"));

// 3. 只做一个「预览不导入」的校验：填非法编码提交，看是否报错
await page.fill("textarea", "测试学院,1bad");
await page.click("button:has-text('开始导入')");
await page.waitForTimeout(2500);
const body = await page.locator("main").innerText();
console.log("3) 非法编码被拦下：" + (body.includes("编码需以小写字母开头") ? "是" : "否"));

// 4. 详情页审批节点区块
await page.goto(base + "/console/workflow/all", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(800);
const links = await page.locator('a[href^="/console/workflow/"]').count();
if (links > 0) {
  await page.locator('a[href^="/console/workflow/"]').first().click();
  await page.waitForTimeout(1200);
  const detail = await page.locator("main").innerText();
  console.log("4) 详情页有「审批节点」区块：" + (detail.includes("审批节点") ? "是" : "否"));
} else {
  console.log("4) 没有可打开的实例，跳过");
}

await browser.close();
