import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://127.0.0.1:3180";
const browser = await chromium.launch({ channel: "msedge", headless: true });

const a = await browser.newContext();
const p1 = await a.newPage();
await p1.goto(base + "/login", { waitUntil: "domcontentloaded" });
await p1.fill("#email", "teacher@demo.edu");
await p1.fill("#password", "Teacher@123");
await p1.click("button:has-text('登录')");
await p1.waitForURL("**/console", { timeout: 30000 });

const b = await browser.newContext();
const p2 = await b.newPage();
await p2.goto(base + "/login", { waitUntil: "domcontentloaded" });
await p2.fill("#email", "teacher@demo.edu");
await p2.fill("#password", "Teacher@123");
await p2.click("button:has-text('登录')");
await p2.waitForURL("**/console", { timeout: 30000 });

// 记住 b 的 cookie，直接发裸请求
const cookies = await b.cookies();
const cookieHeader = cookies.map((c) => c.name + "=" + c.value).join("; ");

// a 撤销其他设备
await p1.goto(base + "/console/settings/security", { waitUntil: "domcontentloaded" });
await p1.waitForTimeout(700);
await p1.locator('button:has-text("退出其他所有设备")').click();
await p1.waitForTimeout(1500);

const raw = await fetch(base + "/console?t=" + Date.now(), {
  headers: { cookie: cookieHeader, "cache-control": "no-cache" },
  redirect: "manual",
});
const body = await raw.text();
console.log("1) 裸请求 /console 状态：", raw.status);
console.log("2) 是否重定向：", raw.headers.get("location") ?? "无");
console.log("3) 响应体含登录表单：", body.includes("登录") && body.includes("email"));
console.log("4) 响应体含教师姓名：", body.includes("张老师"));
console.log("5) 响应体长度：", body.length);

await browser.close();
