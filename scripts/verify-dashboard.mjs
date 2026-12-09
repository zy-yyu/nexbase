import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://127.0.0.1:3141";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1200 } });

await page.goto(base + "/login", { waitUntil: "domcontentloaded", timeout: 30000 });
await page.fill("#email", "admin@demo.edu");
await page.fill("#password", "Admin@123");
await page.click("button:has-text('登录')");
await page.waitForURL("**/console", { timeout: 30000 });
await page.waitForTimeout(1500);

const text = (await page.locator("main").first().innerText()).replace(/\s+/g, " ");

function pick(label) {
  const index = text.indexOf(label);
  if (index < 0) return "（未找到）";
  return text.slice(index, index + 40);
}

console.log("卡片:", pick("本月申请"));
console.log("卡片:", pick("近 14 天申请"));
console.log("状态分布片段:", text.slice(text.indexOf("状态分布"), text.indexOf("状态分布") + 60));
console.log("流程Top:", text.slice(text.indexOf("流程使用 Top 5"), text.indexOf("流程使用 Top 5") + 50));

await browser.close();
