import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";

const base = process.argv[2] ?? "http://127.0.0.1:3133";
const outDir = "docs/assets/manual";
await mkdir(outDir, { recursive: true });

const browser = await chromium.launch({ channel: "msedge", headless: true });

async function shoot(page, name, selector) {
  const target = selector ? page.locator(selector).first() : page;
  await page.waitForTimeout(700);
  await target.screenshot({ path: `${outDir}/${name}.png` });
  console.log("saved", name);
}

async function login(email, password, viewport = { width: 1280, height: 820 }) {
  const page = await browser.newPage({ viewport });
  await page.goto(base + "/login", { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.fill("#email", email);
  await page.fill("#password", password);
  await page.click("button:has-text('登录')");
  await page.waitForURL("**/console", { timeout: 30000 });
  return page;
}

// 01 登录页
const guest = await browser.newPage({ viewport: { width: 1280, height: 820 } });
await guest.goto(base + "/login", { waitUntil: "domcontentloaded" });
await shoot(guest, "01-login");

// 02 工作台（管理员，看板完整）
const admin = await login("admin@demo.edu", "Admin@123");
await admin.waitForTimeout(1800);
await shoot(admin, "02-dashboard", "main");

// 03 办事大厅
await admin.goto(base + "/console/hall", { waitUntil: "domcontentloaded" });
await shoot(admin, "03-hall", "main");

// 04 表单填写页
await admin.goto(base + "/console/hall/leave", { waitUntil: "domcontentloaded" });
await admin.waitForSelector("#reason", { timeout: 20000 });
await shoot(admin, "04-form-fill", "main");

// 05 我的申请
const student = await login("student@demo.edu", "Student@123");
await student.goto(base + "/console/hall/mine", { waitUntil: "domcontentloaded" });
await shoot(student, "05-my-applications", "main");

// 06 待办列表（审批人，含会签进度）
const teacher = await login("teacher@demo.edu", "Teacher@123");
await teacher.goto(base + "/console/workflow", { waitUntil: "domcontentloaded" });
await shoot(teacher, "06-tasks", "main");

// 07 申请详情（含审批节点区块）—— 找一条带会签的
await student.goto(base + "/console/hall/mine", { waitUntil: "domcontentloaded" });
await student.waitForTimeout(600);
const links = await student.locator('a[href^="/console/workflow/"]').count();
if (links > 0) {
  await student.locator('a[href^="/console/workflow/"]').first().click();
  await student.waitForTimeout(1200);
  await shoot(student, "07-instance-detail", "main");
}

// 08 表单设计器
await admin.goto(base + "/console/form/new", { waitUntil: "domcontentloaded" });
await admin.waitForTimeout(800);
await shoot(admin, "08-form-designer", "main");

// 09 流程设计器
await admin.goto(base + "/console/system/workflows/new", { waitUntil: "domcontentloaded" });
await admin.waitForTimeout(800);
await shoot(admin, "09-workflow-designer", "main");

// 10 部门批量导入
await admin.goto(base + "/console/system/departments/import", { waitUntil: "domcontentloaded" });
await admin.waitForTimeout(600);
await shoot(admin, "10-department-import", "main");

// 11 用户批量导入
await admin.goto(base + "/console/system/users/import", { waitUntil: "domcontentloaded" });
await admin.waitForTimeout(600);
await shoot(admin, "11-user-import", "main");

await browser.close();
console.log("done");
