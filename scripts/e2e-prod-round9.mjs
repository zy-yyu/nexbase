import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://101.37.32.204";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });

await page.goto(base + "/login", { waitUntil: "domcontentloaded", timeout: 30000 });
await page.fill("#email", "admin@demo.edu");
await page.fill("#password", "Admin@123");
await page.click("button:has-text('登录')");
await page.waitForURL("**/console", { timeout: 30000 });

// 1) 流程图
await page.goto(base + "/console/system/workflows", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(700);
const hrefs = await page.locator('a[href^="/console/system/workflows/"]').evaluateAll((nodes) =>
  nodes.map((node) => node.getAttribute("href")),
);
const target = hrefs.find((href) => href && !href.includes("/new") && !href.includes("/import"));
await page.goto(base + target, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(1000);
const svg = page.locator('svg[aria-label="流程图"]');
console.log("1) 流程图画出来：", (await svg.count()) > 0, "节点数：", (await svg.locator("rect").count()));

// 2) 申请数据导出
const csvRes = await page.request.get(base + "/api/export/instances?days=90");
const csv = await csvRes.text();
const header = csv.replace(/^\ufeff/, "").split("\r\n")[0];
console.log("2) 申请导出：", csvRes.status(), "表头列数：", header.split(",").length);

// 3) 联动显示（新表单能力）在设计器里可配置
await page.goto(base + "/console/form/new", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(900);
const designer = (await page.locator("main").first().innerText()).replace(/\s+/g, " ");
console.log("3) 设计器可配联动显示：", designer.includes("联动显示"));

await browser.close();
