import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://101.37.32.204";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 1100 } });

await page.goto(base + "/login", { waitUntil: "domcontentloaded", timeout: 30000 });
await page.fill("#email", "admin@demo.edu");
await page.fill("#password", "Admin@123");
await page.click("button:has-text('登录')");
await page.waitForURL("**/console", { timeout: 30000 });

await page.goto(base + "/console/form/new", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(900);

// 加一个字段，属性面板才会出现
await page.click('button:has-text("单行文本")');
await page.waitForTimeout(600);

const text = (await page.locator("main").first().innerText()).replace(/\s+/g, " ");
console.log("1) 出现字段属性面板：", text.includes("联动显示（可选）"));

// 切到另一种字段类型时，运算符下拉出现在联动字段选中后
await page.click('button:has-text("金额")');
await page.waitForTimeout(500);
const after = (await page.locator("main").first().innerText()).replace(/\s+/g, " ");
console.log("2) 金额字段也有联动配置：", after.includes("联动显示"));
console.log("3) 页面有人员选择/日期区间按钮：", after.includes("人员选择") && after.includes("日期区间"));

await browser.close();
