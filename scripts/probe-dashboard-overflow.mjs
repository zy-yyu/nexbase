import { chromium, devices } from "playwright-core";

const base = process.argv[2] ?? "http://127.0.0.1:3185";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const context = await browser.newContext({ ...devices["iPhone 13"] });
const page = await context.newPage();

await page.goto(base + "/login", { waitUntil: "domcontentloaded" });
await page.fill("#email", "admin@demo.edu");
await page.fill("#password", "Admin@123");
await page.click("button:has-text('登录')");
await page.waitForURL("**/console", { timeout: 30000 });
await page.waitForTimeout(1200);

const info = await page.evaluate(() => {
  const vw = document.documentElement.clientWidth;
  const result = [];
  for (const el of Array.from(document.querySelectorAll("*"))) {
    const rect = el.getBoundingClientRect();
    // 只看「本身超出视口」且不是整页容器的元素
    if (rect.right > vw + 1 && rect.width <= vw + 200) {
      result.push({
        tag: el.tagName.toLowerCase(),
        cls: String(el.className).slice(0, 100),
        width: Math.round(rect.width),
        left: Math.round(rect.left),
        right: Math.round(rect.right),
        text: (el.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 30),
      });
    }
  }
  return { vw, docWidth: document.documentElement.scrollWidth, result: result.slice(0, 10) };
});

console.log("视口：", info.vw, "文档：", info.docWidth);
for (const item of info.result) {
  console.log(`  <${item.tag}> w=${item.width} left=${item.left} right=${item.right} class="${item.cls}" "${item.text}"`);
}

await browser.close();
