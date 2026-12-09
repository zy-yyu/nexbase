import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://101.37.32.204";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

await page.goto(base + "/login", { waitUntil: "domcontentloaded", timeout: 30000 });
await page.fill("#email", "student@demo.edu");
await page.fill("#password", "Student@123");
await page.click("button:has-text('登录')");
await page.waitForURL("**/console", { timeout: 30000 });

await page.goto(base + "/console/assistant", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(800);
await page.getByPlaceholder("例如：办在读证明要多久？").fill("我的申请到哪了");
await page.click('button:has-text("提问")');
await page.waitForTimeout(2500);
const text = (await page.locator("main article").first().innerText()).replace(/\s+/g, " ");
console.log("1) 进度回答：", text.includes("你最近的申请") || text.includes("还没有提交过申请"));
console.log("2) 状态词：", /审批中|已通过|已驳回|已撤销/.test(text));

await browser.close();
