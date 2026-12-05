import { chromium } from "playwright-core";

const base = "http://101.37.32.204";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

await page.goto(base + "/", { waitUntil: "domcontentloaded", timeout: 30000 });
console.log("1) 官网标题:", await page.title());

await page.goto(base + "/login", { waitUntil: "domcontentloaded", timeout: 30000 });
await page.fill("#email", "student@demo.edu");
await page.fill("#password", "Student@123");
await page.click("button[type=submit]");
await page.waitForURL("**/console", { timeout: 30000 });
console.log("2) 登录成功，地址:", page.url());

await page.goto(base + "/console/hall", { waitUntil: "domcontentloaded", timeout: 30000 });
await page.waitForSelector("text=学生请假", { timeout: 20000 });
console.log("3) 办事大厅事项:", (await page.locator("a.group h3").allInnerTexts()).join(" | "));

await page.goto(base + "/console/assistant", { waitUntil: "domcontentloaded", timeout: 30000 });
await page.click("button:has-text('办在读证明要多久')");
await page.waitForSelector("text=三个工作日", { timeout: 30000 });
console.log("4) 智能助手线上可用: 是");

await page.screenshot({ path: "_shots/prod-home.png", fullPage: false });
await page.goto(base + "/", { waitUntil: "domcontentloaded" });
await page.screenshot({ path: "_shots/prod-landing.png", fullPage: false });
await browser.close();
