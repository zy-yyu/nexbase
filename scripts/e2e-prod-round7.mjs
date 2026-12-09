import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://101.37.32.204";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

await page.goto(base + "/login", { waitUntil: "domcontentloaded", timeout: 30000 });
await page.fill("#email", "student@demo.edu");
await page.fill("#password", "Student@123");
await page.click("button:has-text('登录')");
await page.waitForURL("**/console", { timeout: 30000 });

// 搜索
await page.goto(base + "/console/search?q=请假", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(900);
const search = (await page.locator("main").first().innerText()).replace(/\s+/g, " ");
console.log("1) 搜索页有结果：", /共 \d+ 条结果/.test(search));

// 打印视图
await page.goto(base + "/console/hall/mine", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(700);
await page.locator('a[href^="/console/workflow/"]').first().click();
await page.waitForTimeout(1000);
const printLink = page.locator('a[href$="/print"]').first();
console.log("2) 详情页有打印入口：", (await printLink.count()) > 0);

await printLink.click();
await page.waitForTimeout(1200);
const print = (await page.locator("body").innerText()).replace(/\s+/g, " ");
console.log("3) 打印页含申请单与审批记录：", print.includes("申请单") && print.includes("审批记录"));

await browser.close();
