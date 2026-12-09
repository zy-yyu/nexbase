import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";

const base = process.argv[2] ?? "http://127.0.0.1:3134";
const outDir = "docs/assets/manual";
await mkdir(outDir, { recursive: true });

const browser = await chromium.launch({ channel: "msedge", headless: true });

async function login(email, password) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 820 } });
  await page.goto(base + "/login", { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.fill("#email", email);
  await page.fill("#password", password);
  await page.click("button:has-text('登录')");
  await page.waitForURL("**/console", { timeout: 30000 });
  return page;
}

// 造一条新的会签申请（快照会记录为会签）
const student = await login("student@demo.edu", "Student@123");
await student.goto(base + "/console/hall/leave", { waitUntil: "domcontentloaded" });
await student.waitForSelector("#reason", { timeout: 20000 });
await student.fill("#reason", "会签审批示例：参加省赛集训");
await student.fill("#startDate", "2026-12-28");
await student.fill("#endDate", "2026-12-30");
await student.fill("#contact", "13800001111");
await student.locator("label:has-text('事假') input").first().check();
await student.click("button:has-text('提交')");
await student.waitForURL("**/console/hall/mine", { timeout: 30000 });
console.log("已提交会签申请");

// 审批人通过一人
const teacher = await login("teacher@demo.edu", "Teacher@123");
await teacher.goto(base + "/console/workflow", { waitUntil: "domcontentloaded" });
await teacher.waitForTimeout(900);
await teacher.screenshot({ path: `${outDir}/06-tasks.png` });
console.log("saved 06-tasks");

teacher.once("dialog", (d) => d.accept());
await teacher.locator("button:has-text('同意')").first().click();
await teacher.waitForTimeout(2000);

// 学生看详情：应显示「会签」与进度
await student.goto(base + "/console/hall/mine", { waitUntil: "domcontentloaded" });
await student.waitForTimeout(800);
await student.locator('a[href^="/console/workflow/"]').first().click();
await student.waitForTimeout(1500);
await student.locator("main").screenshot({ path: `${outDir}/07-instance-detail.png` });

const text = await student.locator("main").innerText();
console.log("详情页含会签标记：", text.includes("会签"));
console.log("进度行：", (text.match(/\d+\/\d+ 已通过/) ?? ["（无）"])[0]);

await browser.close();
