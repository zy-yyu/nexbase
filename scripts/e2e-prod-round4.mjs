import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://101.37.32.204";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

await page.goto(base + "/login", { waitUntil: "domcontentloaded", timeout: 30000 });
await page.fill("#email", "admin@demo.edu");
await page.fill("#password", "Admin@123");
await page.click("button:has-text('登录')");
await page.waitForURL("**/console", { timeout: 30000 });

await page.goto(base + "/console/form/new", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(900);
const text = (await page.locator("main").first().innerText()).replace(/\s+/g, " ");
console.log("1) 设计器有「人员选择」：", text.includes("人员选择"));

// 待办页是否显示超时提示
await page.goto(base + "/console/workflow", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(800);
const tasks = (await page.locator("main").first().innerText()).replace(/\s+/g, " ");
console.log("2) 待办页出现「已等待」提示：", tasks.includes("已等待"));

await browser.close();
