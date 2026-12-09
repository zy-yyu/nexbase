import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://101.37.32.204";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

// 忘记密码页面
await page.goto(base + "/forgot-password", { waitUntil: "domcontentloaded", timeout: 30000 });
console.log("1) 忘记密码页可访问：", (await page.locator("#email").count()) > 0);

await page.fill("#email", "admin@demo.edu");
await page.click("button:has-text('发送重置链接')");
await page.waitForTimeout(3000);
const forgotText = await page.locator("main").innerText();
console.log("2) 返回通用提示（不泄露账号是否存在）：", forgotText.includes("如果该邮箱已注册"));

// 登录后看账号安全页
await page.goto(base + "/login", { waitUntil: "domcontentloaded" });
await page.fill("#email", "admin@demo.edu");
await page.fill("#password", "Admin@123");
await page.click("button:has-text('登录')");
await page.waitForURL("**/console", { timeout: 30000 });

await page.goto(base + "/console/settings/security", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(1200);
const secText = await page.locator("main").first().innerText();
console.log("3) 账号安全页可见：", secText.includes("修改密码") && secText.includes("登录设备"));
console.log("4) 设备记录了 UA：", /Edge|Chrome|Firefox|Safari/.test(secText));
console.log("5) 记录了 IP：", /\d+\.\d+\.\d+\.\d+/.test(secText));

// 导航里能看到入口
const navText = await page.locator("nav").first().innerText();
console.log("6) 左侧菜单有「账号安全」：", navText.includes("账号安全"));

await browser.close();
