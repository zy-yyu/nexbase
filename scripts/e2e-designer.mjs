import { chromium } from "playwright-core";

const base = "http://127.0.0.1:3100";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });

await page.goto(base + "/login", { waitUntil: "domcontentloaded" });
await page.fill("#email", "admin@demo.edu");
await page.fill("#password", "Admin@123");
await page.click("button[type=submit]");
await page.waitForURL("**/console", { timeout: 20000 });

await page.goto(base + "/console/form/new", { waitUntil: "domcontentloaded" });
await page.waitForSelector("[data-testid=add-field-text]", { state: "visible", timeout: 20000 });

await page.getByLabel("表单名称").fill("竞赛报名表");
await page.getByLabel("表单编码").fill("contest-signup");
await page.click("[data-testid=add-field-text]");
await page.click("[data-testid=add-field-select]");

await page.click("[data-testid=field-item-0]");
await page.getByLabel("标签").fill("参赛者姓名");
await page.getByLabel("必填").check();

await page.click("[data-testid=field-item-1]");
await page.getByLabel("标签").fill("赛道");
await page.getByLabel("选项（每行一个，格式：显示名|值）").fill("软件应用|app\n人工智能|ai\n大数据|data");

const preview = await page.locator("form h2").first().innerText();
console.log("预览标题:", preview);
console.log("预览含字段:", (await page.locator("#text_1").count()) > 0, (await page.locator("#select_2").count()) > 0);
await page.screenshot({ path: "_shots/designer.png", fullPage: true });

await page.click("button:has-text('保存表单')");
await page.waitForURL("**/console/form/contest-signup", { timeout: 20000 });
await page.waitForSelector("text=编辑设计", { timeout: 20000 });
console.log("保存后直达:", page.url());

await page.goto(base + "/console/form/contest-signup/edit", { waitUntil: "domcontentloaded" });
await page.waitForSelector("[data-testid=field-item-0]", { state: "visible", timeout: 20000 });
await page.click("[data-testid=field-item-0]");
await page.getByLabel("标签").fill("参赛者姓名（全名）");
await page.click("button:has-text('保存表单')");
await page.waitForURL("**/console/form/contest-signup", { timeout: 20000 });
await page.waitForSelector("text=编辑设计", { timeout: 20000 });
const version = await page.locator("text=v").first().innerText().catch(() => "-");
console.log("二次保存后版本标记:", version);
await browser.close();
