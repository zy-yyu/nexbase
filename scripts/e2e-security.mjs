import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://127.0.0.1:3136";
const resetToken = process.argv[3] ?? "";
const browser = await chromium.launch({ channel: "msedge", headless: true });

async function login(page, email, password) {
  await page.goto(base + "/login", { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.fill("#email", email);
  await page.fill("#password", password);
  await page.click("button:has-text('登录')");
  return page.waitForURL("**/console", { timeout: 20000 }).then(() => true).catch(() => false);
}

// 1. 账号安全页
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
await login(page, "teacher@demo.edu", "Teacher@123");
await page.goto(base + "/console/settings/security", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(800);

const body = await page.locator("main").first().innerText();
console.log("1) 安全页可见：", body.includes("修改密码") && body.includes("登录设备"));
console.log("2) 显示本机标识：", body.includes("本机"));

// 2. 改密码
const NEW_PASSWORD = "Teach@2026x";
await page.fill('input[autocomplete="current-password"]', "Teacher@123");
await page.fill('input[autocomplete="new-password"] >> nth=0', NEW_PASSWORD);
await page.fill('input[autocomplete="new-password"] >> nth=1', NEW_PASSWORD);
await page.click("button:has-text('修改密码')");
await page.waitForTimeout(2500);

const afterChange = await page.locator("main").first().innerText();
console.log("3) 改密成功提示：", afterChange.includes("密码已修改"));

// 3. 新密码能登录
const fresh = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const okNew = await login(fresh, "teacher@demo.edu", NEW_PASSWORD);
console.log("4) 新密码登录：", okNew ? "成功" : "失败");

// 4. 演示密码本身违反现行策略（含邮箱前缀），改回去会被拒——验证策略确实生效
await page.goto(base + "/console/settings/security", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(600);
await page.fill('input[autocomplete="current-password"]', NEW_PASSWORD);
await page.fill('input[autocomplete="new-password"] >> nth=0', "Teacher@123");
await page.fill('input[autocomplete="new-password"] >> nth=1', "Teacher@123");
await page.click("button:has-text('修改密码')");
await page.waitForTimeout(2000);
const policyText = await page.locator("main").first().innerText();
console.log("5) 弱策略被拦截：", policyText.includes("邮箱") || policyText.includes("常见") || policyText.includes("简单"));

// 5. 忘记密码页
const anon = await browser.newPage({ viewport: { width: 1280, height: 900 } });
await anon.goto(base + "/forgot-password", { waitUntil: "domcontentloaded" });
await anon.fill("#email", "teacher@demo.edu");
await anon.click("button:has-text('发送重置链接')");
await anon.waitForTimeout(2500);
const forgotText = await anon.locator("main").innerText();
console.log("6) 忘记密码返回通用提示：", forgotText.includes("如果该邮箱已注册"));

// 6. 已知令牌重置
if (resetToken) {
  await anon.goto(base + "/reset-password?token=" + resetToken, { waitUntil: "domcontentloaded" });
  await anon.waitForTimeout(600);
  const hasForm = (await anon.locator("#password").count()) > 0;
  console.log("7) 有效令牌显示设置表单：", hasForm ? "是" : "否");

  if (hasForm) {
    await anon.fill("#password", "Teach@2027y");
    await anon.fill("#confirm", "Teach@2027y");
    await anon.click("button:has-text('设置新密码')");
    await anon.waitForURL("**/login**", { timeout: 20000 }).catch(() => null);
    console.log("8) 重置后跳转登录页：", anon.url().includes("/login"));

    const check = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const okReset = await login(check, "teacher@demo.edu", "Teach@2027y");
    console.log("9) 重置后的新密码可登录：", okReset ? "成功" : "失败");

    // 令牌只能用一次
    await anon.goto(base + "/reset-password?token=" + resetToken, { waitUntil: "domcontentloaded" });
    await anon.waitForTimeout(500);
    const reuseText = await anon.locator("main").innerText();
    console.log("10) 令牌复用被拒：", reuseText.includes("已使用") || reuseText.includes("链接不可用"));
  }
}

await browser.close();
