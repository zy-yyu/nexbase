import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://101.37.32.204";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

await page.goto(base + "/login", { waitUntil: "domcontentloaded", timeout: 30000 });
await page.fill("#email", "student@demo.edu");
await page.fill("#password", "Student@123");
await page.click("button:has-text('登录')");
await page.waitForURL("**/console", { timeout: 30000 });

await page.goto(base + "/console/hall", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(700);
const hrefs = await page.locator('a[href^="/console/hall/"]').evaluateAll((nodes) =>
  nodes.map((node) => node.getAttribute("href")),
);
const target = hrefs.find((href) => href && !href.includes("/mine"));
await page.goto(base + target, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(800);
const text = (await page.locator("main").first().innerText()).replace(/\s+/g, " ");
console.log("1) 审批链预览：", text.includes("审批流程（提交后依次经过）"));
const snippet = (text.match(/审批流程（提交后依次经过）(.{0,80})/) ?? [])[1] ?? "";
console.log("2) 内容：", snippet);

await browser.close();
