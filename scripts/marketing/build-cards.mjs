#!/usr/bin/env node
/**
 * Renders the Video Studio's typographic cards (end card + overlay pills) with
 * headless Chrome so they use the real brand fonts and logo mark.
 *
 * Output: assets/ad/cards/*.png
 */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "assets/ad/cards");
mkdirSync(OUT, { recursive: true });

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].filter(Boolean);
const chromePath = CHROME_CANDIDATES.find((p) => existsSync(p));
if (!chromePath) {
  console.error("No Chrome/Edge binary found. Set CHROME_PATH.");
  process.exit(1);
}

const fontsDir = pathToFileURL(path.join(ROOT, "assets/ad/fonts") + "/").href;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function fontFaces() {
  return `
  @font-face { font-family: "Fraunces"; src: url("${fontsDir}Fraunces-Medium.ttf"); font-weight: 500; font-style: normal; }
  @font-face { font-family: "Fraunces"; src: url("${fontsDir}Fraunces-SemiBold.ttf"); font-weight: 600; font-style: normal; }
  @font-face { font-family: "Fraunces"; src: url("${fontsDir}Fraunces-Italic.ttf"); font-weight: 500; font-style: italic; }
  @font-face { font-family: "Manrope"; src: url("${fontsDir}Manrope-Regular.ttf"); font-weight: 400; }
  @font-face { font-family: "Manrope"; src: url("${fontsDir}Manrope-Medium.ttf"); font-weight: 500; }
  @font-face { font-family: "Manrope"; src: url("${fontsDir}Manrope-SemiBold.ttf"); font-weight: 600; }
  @font-face { font-family: "Manrope"; src: url("${fontsDir}Manrope-Bold.ttf"); font-weight: 700; }
  `;
}

const sparkle = (size, id) => `
  <svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M12 3.2 13.9 9l5.8 1.8-5.8 1.8L12 18.4l-1.9-5.8L4.3 10.8 10.1 9 12 3.2Z" fill="url(#${id})"/>
    <path d="M18.6 15.4l.6 1.9 1.9.6-1.9.6-.6 1.9-.6-1.9-1.9-.6 1.9-.6.6-1.9Z" fill="url(#${id})"/>
    <defs><linearGradient id="${id}" x1="4" y1="3" x2="21" y2="21">
      <stop stop-color="#e3cb92"/><stop offset="0.5" stop-color="#c3a05b"/><stop offset="1" stop-color="#9d7a38"/>
    </linearGradient></defs>
  </svg>`;

const END_CARD = `<!doctype html><html><head><meta charset="utf-8"><style>
${fontFaces()}
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body { width: 1920px; height: 1080px; overflow: hidden; }
body {
  background:
    radial-gradient(900px 620px at 18% 8%, rgba(195,160,91,0.20), transparent 62%),
    radial-gradient(1100px 760px at 86% 96%, rgba(178,138,69,0.16), transparent 64%),
    radial-gradient(700px 500px at 78% 10%, rgba(243,228,215,0.07), transparent 60%),
    #17130e;
  font-family: "Manrope", sans-serif;
  color: #f7f1e6;
  display: flex; align-items: center; justify-content: center;
}
.frame { position: absolute; inset: 34px; border: 1px solid rgba(227,203,146,0.26); border-radius: 6px; }
.frame::before, .frame::after { content: ""; position: absolute; width: 46px; height: 46px; border: 2px solid rgba(227,203,146,0.65); }
.frame::before { left: -1px; top: -1px; border-right: none; border-bottom: none; }
.frame::after { right: -1px; bottom: -1px; border-left: none; border-top: none; }
.inner { position: relative; display: flex; flex-direction: column; align-items: center; text-align: center; padding: 0 120px; margin-top: -12px; }
.brand { display: inline-flex; align-items: center; gap: 16px; }
.badge { width: 58px; height: 58px; border-radius: 999px; background: rgba(247,241,230,0.08); box-shadow: inset 0 0 0 1px rgba(247,241,230,0.22); display: grid; place-items: center; }
.wordmark { font-family: "Fraunces"; font-weight: 600; font-size: 46px; letter-spacing: -0.5px; color: #f7f1e6; }
.eyebrow { margin-top: 52px; font-size: 19px; font-weight: 600; letter-spacing: 7px; color: #c9a863; text-transform: uppercase; }
.headline { margin-top: 34px; font-family: "Fraunces"; font-weight: 500; font-size: 74px; line-height: 1.14; letter-spacing: -0.6px; color: #f9f4ea; }
.headline em { font-style: italic; color: #dfc180; font-weight: 500; }
.cta { margin-top: 54px; display: inline-flex; align-items: center; gap: 16px; padding: 26px 58px 26px 62px; border-radius: 999px; background: linear-gradient(135deg, #e2c98f 0%, #c3a05b 52%, #a9853f 100%); color: #1c160c; font-size: 31px; font-weight: 700; letter-spacing: 0.2px; box-shadow: 0 22px 50px -18px rgba(195,160,91,0.55), inset 0 1px 0 rgba(255,255,255,0.45); }
.url { margin-top: 38px; font-size: 31px; font-weight: 600; letter-spacing: 2px; color: #f3ead9; }
.packages { margin-top: 40px; display: flex; align-items: center; gap: 22px; font-size: 19px; font-weight: 600; letter-spacing: 4.5px; text-transform: uppercase; color: rgba(243,234,217,0.55); }
.packages i { width: 7px; height: 7px; border-radius: 999px; background: #c3a05b; display: inline-block; font-style: normal; }
</style></head><body>
<div class="frame"></div>
<div class="inner">
  <div class="brand"><span class="badge">${sparkle(28, "g1")}</span><span class="wordmark">Celebora</span></div>
  <div class="eyebrow">Your Celebration Website</div>
  <div class="headline">Your special moments deserve a beautiful place.<br><em>Your memories deserve to live on.</em></div>
  <div class="cta">Create Your Celebration Website Today
    <svg width="30" height="30" viewBox="0 0 24 24" fill="none"><path d="M4 12h15m0 0-6-6m6 6-6 6" stroke="#1c160c" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
  </div>
  <div class="url">https://celebora.com.ng</div>
  <div class="packages"><span>Classic</span><i></i><span>Premium</span><i></i><span>Luxury</span></div>
</div>
</body></html>`;

function pill({ icon, text }) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
${fontFaces()}
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body { width: 1024px; height: 140px; background: transparent; overflow: hidden; }
body { display: flex; align-items: center; justify-content: center; font-family: "Manrope", sans-serif; }
.pill { display: inline-flex; align-items: center; gap: 18px; padding: 22px 42px 22px 36px; border-radius: 999px; background: rgba(23,19,14,0.86); border: 1px solid rgba(227,203,146,0.42); box-shadow: 0 18px 40px -14px rgba(0,0,0,0.55); color: #f7f1e6; font-size: 31px; font-weight: 600; letter-spacing: 0.2px; white-space: nowrap; }
.pill svg { flex: none; }
</style></head><body><div class="pill">${icon}<span>${text}</span></div></body></html>`;
}

const ICON_LINK = `<svg width="30" height="30" viewBox="0 0 24 24" fill="none"><path d="M10.2 13.8a4.2 4.2 0 0 0 5.9 0l3-3a4.2 4.2 0 0 0-5.9-5.9l-1.4 1.4m2 3.9a4.2 4.2 0 0 0-5.9 0l-3 3a4.2 4.2 0 0 0 5.9 5.9l1.4-1.4" stroke="#dfc180" stroke-width="2" stroke-linecap="round"/></svg>`;
const ICON_CHECK = `<svg width="30" height="30" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9.4" stroke="#dfc180" stroke-width="2"/><path d="m8 12.3 2.7 2.7L16.2 9.5" stroke="#dfc180" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const ICON_SPARK = `<svg width="28" height="28" viewBox="0 0 24 24" fill="none"><path d="M12 3.2 13.9 9l5.8 1.8-5.8 1.8L12 18.4l-1.9-5.8L4.3 10.8 10.1 9 12 3.2Z" fill="#dfc180"/></svg>`;
const ICON_SHARE = `<svg width="30" height="30" viewBox="0 0 24 24" fill="none"><path d="M20 12v6.2A1.8 1.8 0 0 1 18.2 20H5.8A1.8 1.8 0 0 1 4 18.2V5.8A1.8 1.8 0 0 1 5.8 4H12m4-1 5 5-8.5 8.5-3.2.7.7-3.2L18 4Z" stroke="#dfc180" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const CARDS = [
  { name: "endcard", width: 1920, height: 1080, html: END_CARD, transparent: false },
  { name: "pill-link", width: 1024, height: 140, html: pill({ icon: ICON_LINK, text: "celebora.com.ng" }), transparent: true },
  { name: "pill-edit", width: 1024, height: 140, html: pill({ icon: ICON_CHECK, text: "Edit everything before you publish" }), transparent: true },
  { name: "pill-share", width: 1024, height: 140, html: pill({ icon: ICON_SHARE, text: "One link. Everyone joins in." }), transparent: true },
  { name: "pill-guest", width: 1024, height: 140, html: pill({ icon: ICON_SPARK, text: "RSVP · Gallery · Event details" }), transparent: true },
];

const port = 9700 + Math.floor(Math.random() * 60);
const profile = mkdtempSync(path.join(tmpdir(), "celebora-cards-"));
const chrome = spawn(
  chromePath,
  [
    "--headless=new",
    "--allow-file-access-from-files",
    "--disable-web-security",
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`,
    "--no-first-run",
    "--no-default-browser-check",
    "--hide-scrollbars",
    "--force-device-scale-factor=1",
    "about:blank",
  ],
  { stdio: "ignore" },
);

try {
  let wsUrl = null;
  for (let i = 0; i < 80 && !wsUrl; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/version`);
      const json = await res.json();
      wsUrl = json.webSocketDebuggerUrl || null;
    } catch {}
    if (!wsUrl) await sleep(250);
  }
  if (!wsUrl) throw new Error("Chrome DevTools endpoint did not come up");
  const ws = new WebSocket(wsUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve, { once: true });
    ws.addEventListener("error", reject, { once: true });
  });
  let nextId = 1;
  const pending = new Map();
  ws.addEventListener("message", (event) => {
    const msg = JSON.parse(typeof event.data === "string" ? event.data : Buffer.from(event.data).toString("utf8"));
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    }
  });
  const send = (method, params = {}, sessionId) => {
    const id = nextId;
    nextId += 1;
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
    });
  };

  for (const card of CARDS) {
    const htmlFile = path.join(tmpdir(), `celebora-card-${card.name}.html`);
    writeFileSync(htmlFile, card.html, "utf8");
    const { targetId } = await send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    await send("Page.enable", {}, sessionId);
    await send("Runtime.enable", {}, sessionId);
    await send("Emulation.setDeviceMetricsOverride", { width: card.width, height: card.height, deviceScaleFactor: 1, mobile: false }, sessionId);
    if (card.transparent) {
      await send("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } }, sessionId);
    }
    await send("Page.navigate", { url: pathToFileURL(htmlFile).href }, sessionId);
    await sleep(900);
    await send(
      "Runtime.evaluate",
      { expression: `document.fonts.ready.then(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(true)))))`, awaitPromise: true },
      sessionId,
    );
    await sleep(300);
    const res = await send(
      "Page.captureScreenshot",
      {
        format: "png",
        captureBeyondViewport: false,
        clip: { x: 0, y: 0, width: card.width, height: card.height, scale: 1 },
      },
      sessionId,
    );
    const out = path.join(OUT, `${card.name}.png`);
    writeFileSync(out, Buffer.from(res.data, "base64"));
    console.log(`wrote ${path.relative(ROOT, out)}`);
    await send("Target.closeTarget", { targetId });
  }
  ws.close();
} finally {
  try {
    chrome.kill();
  } catch {}
  await sleep(300);
  try {
    rmSync(profile, { recursive: true, force: true });
  } catch {}
}
