import { chromium, devices } from "playwright-core";

const url = process.argv[2] ?? "http://127.0.0.1:3100";
const browser = await chromium.launch({ channel: "msedge", headless: true });

const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const dpage = await desktop.newPage();
await dpage.goto(url, { waitUntil: "networkidle" });
await dpage.screenshot({ path: "_shots/desktop-full.png", fullPage: true });
console.log("desktop height:", await dpage.evaluate(() => document.documentElement.scrollHeight));
console.log("desktop overflow:", await dpage.evaluate(() => document.documentElement.scrollWidth));

const mobile = await browser.newContext({ ...devices["iPhone 13"] });
const mpage = await mobile.newPage();
await mpage.goto(url, { waitUntil: "networkidle" });
await mpage.screenshot({ path: "_shots/mobile-full.png", fullPage: true });
console.log("mobile overflow:", await mpage.evaluate(() => document.documentElement.scrollWidth));
console.log("mobile inner:", await mpage.evaluate(() => window.innerWidth));

await browser.close();
