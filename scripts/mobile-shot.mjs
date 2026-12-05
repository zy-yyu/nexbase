import { chromium } from "playwright-core";
const browser = await chromium.launch({ channel: "msedge", headless: true });

const m = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const mp = await m.newPage();
await mp.goto("http://127.0.0.1:3100", { waitUntil: "networkidle" });
await mp.screenshot({ path: "_shots/m-top.png" });
await mp.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
await mp.waitForTimeout(600);
await mp.screenshot({ path: "_shots/m-bottom.png" });

const d = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const dp = await d.newPage();
await dp.goto("http://127.0.0.1:3100", { waitUntil: "networkidle" });
await dp.screenshot({ path: "_shots/d-top.png" });
console.log("done");
await browser.close();
