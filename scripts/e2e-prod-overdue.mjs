import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://101.37.32.204";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

await page.goto(base + "/login", { waitUntil: "domcontentloaded", timeout: 30000 });
await page.fill("#email", "teacher@demo.edu");
await page.fill("#password", "Teacher@123");
await page.click("button:has-text('登录')");
await page.waitForURL("**/console", { timeout: 30000 });

await page.goto(base + "/console/workflow", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(1000);
const text = (await page.locator("main").first().innerText()).replace(/\s+/g, " ");
console.log("1) 出现「已等待」：", text.includes("已等待"));
console.log("2) 出现「已催办」：", text.includes("已催办"));
console.log("3) 片段：", (text.match(/已等待 \d+ 小时[^\s]*/) ?? ["（无）"])[0]);

await browser.close();
