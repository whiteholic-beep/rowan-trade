// Record the Rowan Trade on HSK demo walkthrough (silent, 1280x720, ~78s).
// Loads the LIVE GitHub Pages site in full Chromium via the local CONNECT
// forwarder (127.0.0.1:18081) — same winning setup as browse-x.mjs.
// No wallet is connected and nothing is signed: wallet-gated steps show
// their honest "connect your wallet" state. Section captions are plain
// white text injected as a small fixed label (bottom-left).
import { createRequire } from "node:module";
import fs from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require("/home/hatch/workspace/makefun/node_modules/playwright");

const FULL_CHROME = "/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";
const REAL_UA =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";
const VIDEO_DIR = "/tmp/rt-video";
const SITE = "https://whiteholic-beep.github.io/rowan-trade/";
fs.mkdirSync(VIDEO_DIR, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch({
  headless: true,
  executablePath: FULL_CHROME,
  proxy: { server: "http://127.0.0.1:18081", bypass: "localhost,127.0.0.1" },
});
const context = await browser.newContext({
  viewport: { width: 1280, height: 720 },
  userAgent: REAL_UA,
  ignoreHTTPSErrors: true,
  recordVideo: { dir: VIDEO_DIR, size: { width: 1280, height: 720 } },
});
const page = await context.newPage();
page.on("pageerror", (e) => console.log("[pageerror]", String(e)));

const resp = await page.goto(SITE, { timeout: 60000, waitUntil: "domcontentloaded" });
console.log("status:", resp.status());

// Caption label: plain white text, bottom-left, translucent dark chip.
await page.evaluate(() => {
  const d = document.createElement("div");
  d.id = "demo-caption";
  d.style.cssText =
    "position:fixed;left:16px;bottom:14px;z-index:9999;max-width:900px;" +
    "color:#ffffff;font-family:'IBM Plex Mono',monospace;font-size:14px;line-height:1.4;" +
    "background:rgba(0,0,0,0.62);padding:7px 12px;border-radius:4px;" +
    "border-left:3px solid #2fd67a;pointer-events:none;";
  d.textContent = "Rowan Trade on HSK";
  document.body.appendChild(d);
});
const caption = (t) =>
  page.evaluate((txt) => { document.getElementById("demo-caption").textContent = txt; }, t);

const scrollToSection = (idx) =>
  page.evaluate((i) => {
    document.querySelectorAll("main section")[i]?.scrollIntoView({ behavior: "instant", block: "start" });
    window.scrollBy(0, -6);
  }, idx);

// Wait for the live price (up to 60s). Record regardless — honest state either way.
let live = false;
try {
  await page.waitForFunction(
    () => document.querySelector("#board .big") && document.querySelector("#board .big").textContent.trim().startsWith("$"),
    null, { timeout: 60000 }
  );
  live = true;
} catch {
  console.log("WARNING: live price did not load — recording real state anyway");
}
console.log("live price loaded:", live);
console.log("price:", (await page.textContent("#board .big").catch(() => "?"))?.trim());
console.log("briefing head:", (await page.textContent("#briefing"))?.replace(/\s+/g, " ").slice(0, 160));

// --- Walkthrough (target ~78s) ---
await page.evaluate(() => window.scrollTo(0, 0));
await caption("Rowan Trade on HSK — AI agent paper trading on HSKSwap testnet");
await sleep(5000); // 0-5s hero + banner
await scrollToSection(0);
await caption("Live price — WHSK/USDT, straight from the HSKSwap pool");
await sleep(7000); // 5-12s price board

await scrollToSection(1);
await caption("Daily briefing — written from live numbers only, never guessed");
await sleep(10000); // 12-22s briefing

await scrollToSection(3);
await caption("Paper trade — stop-loss −20%, take-profit +50%, max 25% per position");
await sleep(5000); // 22-27s trade panel + rules
await page.click("#openBtn");
await caption("Opening a position needs a wallet — the site says so, nothing is faked");
await sleep(6000); // 27-33s honest wallet-gated state
console.log("tradeState:", (await page.textContent("#tradeState"))?.replace(/\s+/g, " ").slice(0, 160));

await scrollToSection(2);
await caption("Positions & live P&L — connect a wallet to see yours");
await sleep(8000); // 33-41s positions board (honest not-connected state)

await scrollToSection(4);
await caption("Ask Rowan — answers come from live data only");
await sleep(3000); // 41-44s ask section
await page.click("#askInput");
await page.type("#askInput", "WHSK", { delay: 220 }); // 44-45s typing
await sleep(800);
await page.click("#askBtn");
await sleep(3500); // answer fetches fresh live price
console.log("askOut:", (await page.textContent("#askOut"))?.replace(/\s+/g, " ").slice(0, 300));
await page.evaluate(() => window.scrollBy(0, 120));
await sleep(6000); // 45-55s answer on screen

await scrollToSection(5);
await caption("Daily check-in — on-chain streak, free except gas");
await sleep(8000); // 55-63s check-in card (honest not-connected state)
console.log("checkin:", (await page.textContent("#checkinState"))?.replace(/\s+/g, " ").slice(0, 120));

await page.evaluate(() => window.scrollTo(0, 0));
await caption("Rowan Trade on HSK — HSK Chain Horizon Seoul · Track 1: AI Agent Trading");
await sleep(6000); // 63-69s closing back at top (recording continues to ~78s incl. load)

// Keep total ~78s: pad if the load was fast.
await sleep(4000);

await context.close();
await browser.close();
const files = fs.readdirSync(VIDEO_DIR).filter((f) => f.endsWith(".webm"));
console.log("recorded:", files.map((f) => `${VIDEO_DIR}/${f}`));
console.log("done");
