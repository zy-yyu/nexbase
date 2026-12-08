import { chromium } from "playwright-core";
const base = "http://101.37.32.204";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });

await page.goto(base + "/login", { waitUntil: "domcontentloaded", timeout: 30000 });
await page.fill("#email", "admin@demo.edu");
await page.fill("#password", "Admin@123");
await page.click("button:has-text('登录')");
await page.waitForURL("**/console", { timeout: 30000 });

await page.goto(base + "/console/system/workflows/new", { waitUntil: "domcontentloaded" });
await page.waitForSelector("#name", { timeout: 20000 });

const modeLabels = await page.locator('select[aria-label="审批模式"] option').allInnerTexts();
console.log("1) 设计器审批模式选项：" + modeLabels.join(" / "));

const addBtn = await page.locator("button:has-text('添加处理人')").count();
console.log("2) 多处理人「添加处理人」按钮：" + (addBtn > 0 ? "存在" : "缺失"));

// 切成会签，应该出现"至少两个处理人"的校验提示（提交时）
await page.fill("#name", "会签演示流程");
await page.fill("#code", "demo-countersign-" + String(Date.now()).slice(-4));
await page.selectOption('select[aria-label="审批模式"]', "all");
const assigneeSelects = await page.locator('select[id^="assignee-"]').count();
console.log("3) 会签模式下处理人选择框数量：" + assigneeSelects);

// 只选一个处理人，验证"会签至少两人"的校验
await page.selectOption('select[id^="assignee-"]', { index: 1 });

await page.click("button:has-text('创建流程')");
let hasError = false;
for (let i = 0; i < 20; i += 1) {
  const text = await page.locator("body").innerText();
  if (text.includes("至少需要两个处理人")) {
    hasError = true;
    break;
  }
  await page.waitForTimeout(500);
}
console.log("4) 单个处理人开会签时是否被拦：" + (hasError ? "是（正确）" : "否（异常）"));

await browser.close();
