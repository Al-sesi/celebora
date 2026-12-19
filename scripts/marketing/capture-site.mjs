#!/usr/bin/env node
/**
 * Captures the live Celebora site for the admin Video Studio advertisement.
 * Uses headless Chrome over the DevTools protocol so no extra packages are needed.
 *
 * Usage: node scripts/marketing/capture-site.mjs [baseUrl]
 * Output: assets/ad/captures/*.jpg|png
 */
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const BASE = (process.argv[2] || "https://celebora.com.ng").replace(/\/+$/, "");
const OUT = path.resolve("assets/ad/captures");
mkdirSync(OUT, { recursive: true });

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].filter(Boolean);

const chromePath = CHROME_CANDIDATES.find((p) => existsSync(p));
if (!chromePath) {
  console.error("No Chrome/Edge binary found. Set CHROME_PATH.");
  process.exit(1);
}

const PORT = 9333 + Math.floor(Math.random() * 400);
const profile = mkdtempSync(path.join(tmpdir(), "celebora-capture-"));

const chrome = spawn(
  chromePath,
  [
    "--headless=new",
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${profile}`,
    "--no-first-run",
    "--no-default-browser-check",
    "--hide-scrollbars",
    "--disable-extensions",
    "--force-device-scale-factor=1",
    "--window-size=1920,1080",
    "about:blank",
  ],
  { stdio: "ignore" },
);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getBrowserWs() {
  for (let i = 0; i < 60; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      const json = await res.json();
      if (json.webSocketDebuggerUrl) return json.webSocketDebuggerUrl;
    } catch {}
    await sleep(250);
  }
  throw new Error("Chrome DevTools endpoint did not come up");
}

const wsUrl = await getBrowserWs();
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
    if (msg.error) reject(new Error(`${msg.error.message} (${msg.error.code})`));
    else resolve(msg.result);
  }
});

function send(method, params = {}, sessionId) {
  const id = nextId;
  nextId += 1;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
  });
}

async function openSession() {
  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  await send("Page.enable", {}, sessionId);
  await send("Runtime.enable", {}, sessionId);
  return { targetId, sessionId };
}

async function evaluate(sessionId, expression) {
  const res = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }, sessionId);
  if (res.exceptionDetails) throw new Error(res.exceptionDetails.text || "evaluate failed");
  return res.result?.value;
}

async function captureShots(shots) {
  const { targetId, sessionId } = await openSession();
  try {
    for (const shot of shots) {
      const width = shot.width || 1920;
      const height = shot.height || 1080;
      await send(
        "Emulation.setDeviceMetricsOverride",
        { width, height, deviceScaleFactor: shot.scale || 1, mobile: Boolean(shot.mobile) },
        sessionId,
      );
      if (shot.mobile) {
        await send(
          "Emulation.setUserAgentOverride",
          {
            userAgent:
              "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
          },
          sessionId,
        );
      }
      await send("Page.navigate", { url: shot.url }, sessionId);
      await sleep(shot.waitMs ?? 800);
      // Scroll through the page so lazy images load, then return to the top.
      await evaluate(
        sessionId,
        `(async () => {
          const step = Math.max(400, window.innerHeight * 0.8);
          const max = Math.min(document.documentElement.scrollHeight, ${shot.maxHeight ?? 9000});
          for (let y = 0; y < max; y += step) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); }
          window.scrollTo(0, 0);
          await new Promise(r => setTimeout(r, 500));
          return document.documentElement.scrollHeight;
        })()`,
      );
      await sleep(shot.settleMs ?? 700);

      if (shot.selector) {
        const rect = await evaluate(
          sessionId,
          `(() => { const el = document.querySelector(${JSON.stringify(shot.selector)}); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.x + window.scrollX, y: r.y + window.scrollY, width: r.width, height: r.height }; })()`,
        );
        if (!rect) {
          console.warn(`  ! selector not found for ${shot.name}: ${shot.selector}`);
          continue;
        }
        const pad = shot.pad ?? 0;
        const res = await send(
          "Page.captureScreenshot",
          {
            format: shot.format || "png",
            captureBeyondViewport: true,
            clip: {
              x: Math.max(0, rect.x - pad),
              y: Math.max(0, rect.y - pad),
              width: rect.width + pad * 2,
              height: rect.height + pad * 2,
              scale: shot.captureScale || 2,
            },
          },
          sessionId,
        );
        const ext = (shot.format || "png") === "jpeg" ? "jpg" : "png";
        const file = path.join(OUT, `${shot.name}.${ext}`);
        writeFileSync(file, Buffer.from(res.data, "base64"));
        console.log(`captured ${shot.name}.${ext} (element ${Math.round(rect.width)}x${Math.round(rect.height)})`);
        continue;
      }

      const metrics = await send("Page.getLayoutMetrics", {}, sessionId);
      const content = metrics.cssContentSize || metrics.contentSize;
      const fullHeight = shot.fullPage ? Math.min(Math.ceil(content.height), shot.maxHeight ?? 4800) : height;
      const res = await send(
        "Page.captureScreenshot",
        {
          format: shot.format || "jpeg",
          quality: shot.quality ?? 82,
          captureBeyondViewport: true,
          clip: { x: 0, y: shot.scrollY ?? 0, width, height: fullHeight, scale: 1 },
        },
        sessionId,
      );
      const ext = (shot.format || "jpeg") === "jpeg" ? "jpg" : "png";
      const file = path.join(OUT, `${shot.name}.${ext}`);
      writeFileSync(file, Buffer.from(res.data, "base64"));
      console.log(`captured ${shot.name}.${ext} (${width}x${Math.round(fullHeight)})`);
    }
  } finally {
    await send("Target.closeTarget", { targetId }).catch(() => {});
  }
}

const jobs = [
  {
    url: `${BASE}/`,
    shots: [
      { name: "home-hero", width: 1920, height: 1080, waitMs: 1600, settleMs: 1100 },
      { name: "home-tall", width: 1920, height: 1080, fullPage: true, maxHeight: 5200, waitMs: 1600, settleMs: 1100 },
      { name: "logo-dark", selector: 'header a[aria-label$="home"]', waitMs: 1600, pad: 14, format: "png" },
    ],
  },
  {
    url: `${BASE}/templates`,
    shots: [{ name: "templates-tall", width: 1920, height: 1080, fullPage: true, maxHeight: 4400, waitMs: 1800, settleMs: 1100 }],
  },
  {
    url: `${BASE}/template-preview/aurelia`,
    shots: [
      { name: "preview-aurelia", width: 1920, height: 1080, fullPage: true, maxHeight: 5600, waitMs: 1800, settleMs: 1300 },
      { name: "preview-aurelia-mobile", width: 430, height: 932, mobile: true, scale: 2, fullPage: true, maxHeight: 3000, waitMs: 1800, settleMs: 1300 },
    ],
  },
  {
    url: `${BASE}/template-preview/sovereign`,
    shots: [{ name: "preview-sovereign", width: 1920, height: 1080, fullPage: true, maxHeight: 5600, waitMs: 1800, settleMs: 1300 }],
  },
  {
    url: `${BASE}/template-preview/fete`,
    shots: [{ name: "preview-fete", width: 1920, height: 1080, fullPage: true, maxHeight: 5200, waitMs: 1800, settleMs: 1300 }],
  },
  {
    url: `${BASE}/template-preview/scholar`,
    shots: [{ name: "preview-scholar", width: 1920, height: 1080, fullPage: true, maxHeight: 5200, waitMs: 1800, settleMs: 1300 }],
  },
  {
    url: `${BASE}/pricing`,
    shots: [{ name: "pricing-tall", width: 1920, height: 1080, fullPage: true, maxHeight: 4600, waitMs: 1800, settleMs: 1200 }],
  },
  {
    url: `${BASE}/`,
    shots: [
      {
        name: "logo-light",
        selector: 'footer a[aria-label$="home"]',
        waitMs: 1200,
        pad: 16,
        format: "png",
        scrollY: 0,
      },
    ],
  },
];

try {
  for (const job of jobs) {
    console.log(`visit ${job.url}`);
    await captureShots(job.shots.map((s) => ({ url: job.url, ...s })));
  }
} finally {
  try {
    ws.close();
  } catch {}
  chrome.kill();
  await sleep(400);
  try {
    rmSync(profile, { recursive: true, force: true });
  } catch {}
}
