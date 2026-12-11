import { chromium } from "playwright-core";
const base = "http://127.0.0.1:3244";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });

await page.goto(base + "/login", { waitUntil: "domcontentloaded" });
await page.fill("#email", "admin@demo.edu");
await page.fill("#password", "Admin@123");
await page.click("button:has-text('登录')");
await page.waitForURL("**/console", { timeout: 30000 });

// 1) 从系统管理进入知识库
await page.goto(base + "/console/system", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(500);
const hub = await page.locator("#main-content").innerText();
console.log("1) 系统管理有知识库入口:", hub.includes("知识库"));

await page.goto(base + "/console/system/knowledge", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(500);

// 2) 录入一篇
const title = "实验室设备借用须知";
const body =
  "实验室设备借用需提前两天在系统提交申请，经实验室主任审批后到管理员处领取。" +
  "借用期限最长七天，逾期未还需在系统里续借，续借只能一次。";
await page.fill('input[name="title"]', title);
await page.fill('input[name="category"]', "实验室");
await page.fill('textarea[name="content"]', body);
await page.click('button:has-text("入库")');
await page.waitForTimeout(2500);
const afterSave = (await page.locator("#main-content").innerText()).replace(/\s+/g, " ");
console.log("2) 入库成功提示:", /已入库/.test(afterSave), "｜切片:", (afterSave.match(/切成 (\d+) 段/) ?? [])[1] ?? "?");

// 3) 列表出现
console.log("3) 列表出现文档:", afterSave.includes(title));

// 4) 助手能引用
await page.goto(base + "/console/assistant", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(500);
const box = page.locator('input[name="question"], textarea[name="question"], #question').first();
if (await box.count()) {
  await box.fill("实验室设备借用要提前多久申请？");
  await box.press("Enter");
  await page.waitForTimeout(4000);
  const answer = (await page.locator("#main-content").innerText()).replace(/\s+/g, " ");
  console.log("4) 回答提到两天:", /两天|2 天/.test(answer), "｜引用了该文档:", answer.includes(title));
} else {
  console.log("4) 未找到提问输入框");
}

await browser.close();
