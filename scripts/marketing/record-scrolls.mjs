#!/usr/bin/env node
/**
 * Records smooth-scroll screen recordings of the live Celebora site at 25 fps
 * for the Video Studio advertisement. Frames are captured through headless
 * Chrome (CDP) and encoded to assets/ad/clips/<name>.mp4, then deleted.
 *
 * Usage:
 *   node scripts/marketing/record-scrolls.mjs                # all clips
 *   node scripts/marketing/record-scrolls.mjs home pricing   # selected clips
 *   node scripts/marketing/record-scrolls.mjs editor         # uses a temporary demo account
 */
import { spawn, execFileSync } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { getFfmpegPath } from "./ffmpeg-bin.mjs";

const BASE = (process.env.SITE_URL || "https://celebora.com.ng").replace(/\/+$/, "");
const CLIPS = path.resolve("assets/ad/clips");
mkdirSync(CLIPS, { recursive: true });

function loadEnv(file) {
  const map = {};
  if (!existsSync(file)) return map;
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq < 0) continue;
    let value = trimmed.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    map[trimmed.slice(0, eq).trim()] = value;
  }
  return map;
}
const env = { ...loadEnv(path.resolve(".env.local")), ...loadEnv(path.resolve(".env")) };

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

const FPS = 25;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const smooth = (x) => {
  const c = Math.min(1, Math.max(0, x));
  return c * c * (3 - 2 * c);
};

const PUBLIC_JOBS = [
  { name: "home", url: "/", seconds: 8, startPx: 0, endFrac: 0.42 },
  { name: "templates", url: "/templates", seconds: 7, startPx: 0, endPx: 2600 },
  { name: "fete", url: "/template-preview/fete", seconds: 6, startPx: 0, endFrac: 0.5 },
  { name: "pricing", url: "/pricing", seconds: 7, startPx: 0, endPx: 3000 },
  { name: "sovereign", url: "/template-preview/sovereign", seconds: 6.5, startPx: 0, endFrac: 0.92 },
  { name: "aurelia-guest", url: "/template-preview/aurelia", seconds: 7, startFrac: 0.42, endFrac: 0.86 },
  { name: "aurelia-gallery", url: "/template-preview/aurelia", seconds: 6, startFrac: 0.7, endFrac: 1 },
  { name: "scholar-guest", url: "/template-preview/scholar", seconds: 6, startFrac: 0.34, endFrac: 0.92 },
  { name: "mobile", url: "/template-preview/aurelia", seconds: 5, mobile: true, startPx: 0, endFrac: 0.32 },
];

function launchChrome(port, profile) {
  return spawn(
    chromePath,
    [
      "--headless=new",
      `--remote-debugging-port=${port}`,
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
}

async function connect(port) {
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
      const timer = setTimeout(() => {
        if (pending.has(id)) {
          pending.delete(id);
          reject(new Error(`CDP timeout: ${method}`));
        }
      }, 30000);
      pending.set(id, {
        resolve: (value) => {
          clearTimeout(timer);
          resolve(value);
        },
        reject: (error) => {
          clearTimeout(timer);
          reject(error);
        },
      });
      ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
    });
  };
  return { ws, send };
}

async function recordJob(job, { sessionId, send, evaluate }) {
  const width = job.mobile ? 430 : 1920;
  const height = job.mobile ? 932 : 1080;
  const dpr = job.mobile ? 2 : 1;
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: dpr, mobile: Boolean(job.mobile) }, sessionId);
  if (job.mobile) {
    await send(
      "Emulation.setUserAgentOverride",
      { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1" },
      sessionId,
    );
  }
  await send("Page.navigate", { url: `${BASE}${job.url}` }, sessionId);
  await sleep(4500);

  const dims = await evaluate(`({ h: document.documentElement.scrollHeight, vh: window.innerHeight, path: location.pathname })`);
  const maxScroll = Math.max(0, dims.h - dims.vh);
  const startY = job.startFrac != null ? Math.round(job.startFrac * maxScroll) : Math.round(job.startPx || 0);
  const endY = job.endFrac != null ? Math.round(job.endFrac * maxScroll) : Math.round(job.endPx ?? maxScroll);
  console.log(`[${job.name}] page=${dims.path} height=${dims.h} maxScroll=${maxScroll} scroll ${startY} -> ${endY}`);

  await evaluate(`window.scrollTo(0, ${startY}); true`);
  await sleep(900);

  const frameDir = mkdtempSync(path.join(tmpdir(), `celebora-frames-${job.name}-`));
  const total = Math.round(job.seconds * FPS);
  const holdStart = 0.35;
  const holdEnd = 0.45;
  for (let i = 0; i < total; i += 1) {
    const t = i / FPS;
    const progress = smooth((t - holdStart) / Math.max(0.1, job.seconds - holdStart - holdEnd));
    const y = Math.round(startY + (endY - startY) * progress);
    await evaluate(
      `new Promise((resolve) => { window.scrollTo(0, ${y}); requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))); })`,
    );
    const shot = await send(
      "Page.captureScreenshot",
      { format: "jpeg", quality: 86, captureBeyondViewport: false, clip: { x: 0, y: 0, width, height, scale: 1 } },
      sessionId,
    );
    writeFileSync(path.join(frameDir, `f_${String(i).padStart(4, "0")}.jpg`), Buffer.from(shot.data, "base64"));
    if (i % 25 === 0) console.log(`[${job.name}] frame ${i}/${total}`);
  }

  const out = path.join(CLIPS, `${job.name}.mp4`);
  execFileSync(
    getFfmpegPath(),
    [
      "-y", "-v", "error",
      "-framerate", String(FPS),
      "-i", path.join(frameDir, "f_%04d.jpg"),
      "-c:v", "libx264", "-preset", "slow", "-crf", "19",
      "-pix_fmt", "yuv420p", "-movflags", "+faststart",
      out,
    ],
    { stdio: "inherit" },
  );
  rmSync(frameDir, { recursive: true, force: true });
  console.log(`[${job.name}] wrote ${path.relative(process.cwd(), out)}`);
}

/* ---------- authenticated editor job ---------- */
async function createDemoProject() {
  const SUPABASE_URL = (env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/+$/, "");
  const SERVICE_KEY = env.SUPABASE_SERVICE_ROLE_KEY || "";
  if (!SUPABASE_URL || !SERVICE_KEY) throw new Error("Missing Supabase env for editor clip");
  const headers = { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}`, "Content-Type": "application/json" };
  const stamp = Date.now().toString(36);
  const email = `video.demo.${stamp}@celebora.com.ng`;
  const password = `Vd${randomBytes(9).toString("base64url")}9aA`;
  const userRes = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
    method: "POST",
    headers,
    body: JSON.stringify({ email, password, email_confirm: true, user_metadata: { full_name: "Adeline & Tobi" } }),
  });
  const user = await userRes.json();
  if (!userRes.ok || !user.id) throw new Error(`create user failed: ${userRes.status}`);
  const userId = user.id;
  const projectId = randomUUID();
  const coverPath = `${userId}/${projectId}/covers/demo-cover.jpg`;
  const up = await fetch(`${SUPABASE_URL}/storage/v1/object/media/${coverPath}`, {
    method: "POST",
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}`, "Content-Type": "image/jpeg", "x-upsert": "true" },
    body: readFileSync(path.resolve("assets/ad/scenes/wedding-prep.jpg")),
  });
  if (!up.ok) throw new Error(`cover upload failed: ${up.status}`);
  const content = {
    title: "Adeline & Tobi",
    brideName: "Adeline",
    groomName: "Tobi",
    tagline: "Two hearts, one beautiful beginning",
    description:
      "Together with our families, we joyfully invite you to celebrate the beginning of our forever on Saturday, the fourteenth of February.",
    date: "2027-02-14",
    location: "Lagos, Nigeria",
    venueName: "The Grand Hall, Victoria Island",
    venueAddress: "12 Ahmadu Bello Way, Victoria Island, Lagos",
    dressCode: "Black tie · Champagne gold & ivory",
    story:
      "We met on a rainy afternoon in Lagos, sharing an umbrella and a conversation that never really ended. Five years, countless laughter-filled evenings and one unforgettable proposal later, we are thrilled to begin our next chapter surrounded by the people we love most.",
    rsvpNote: "Kindly respond by 1 February 2027",
    giftInfo: "",
    thankYouMessage: "Thank you for being part of our story.",
    age: "", birthdayMessage: "", parentsNames: "", babyName: "", message: "", institution: "", course: "",
    achievementMessage: "", companyName: "", heroImage: coverPath, venueUrl: "", achievements: [], speakers: [], sponsors: [],
  };
  const projectRes = await fetch(`${SUPABASE_URL}/rest/v1/projects`, {
    method: "POST",
    headers: { ...headers, Prefer: "return=representation" },
    body: JSON.stringify({
      id: projectId, owner_id: userId, title: "Adeline & Tobi", occasion_category: "weddings",
      occasion_slug: "white-wedding", template_slug: "aurelia", status: "draft", content,
    }),
  });
  if (!projectRes.ok) throw new Error(`create project failed: ${projectRes.status}`);
  return {
    SUPABASE_URL, headers, userId, projectId, coverPath, email, password,
    cleanup: async () => {
      await fetch(`${SUPABASE_URL}/rest/v1/projects?id=eq.${projectId}`, { method: "DELETE", headers }).catch(() => {});
      await fetch(`${SUPABASE_URL}/storage/v1/object/media/${coverPath}`, { method: "DELETE", headers }).catch(() => {});
      await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${userId}`, { method: "DELETE", headers }).catch(() => {});
    },
  };
}

async function runPublic(jobs) {
  const port = 9800 + Math.floor(Math.random() * 150);
  const profile = mkdtempSync(path.join(tmpdir(), "celebora-scroll-"));
  const chrome = launchChrome(port, profile);
  try {
    const { ws, send } = await connect(port);
    const { targetId } = await send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    await send("Page.enable", {}, sessionId);
    await send("Runtime.enable", {}, sessionId);
    const evaluate = async (expression) => {
      const res = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }, sessionId);
      if (res.exceptionDetails) throw new Error(res.exceptionDetails.text || "evaluate failed");
      return res.result?.value;
    };
    for (const job of jobs) {
      await recordJob(job, { sessionId, send, evaluate });
    }
    ws.close();
  } finally {
    try {
      chrome.kill();
    } catch {}
    await sleep(500);
    try {
      rmSync(profile, { recursive: true, force: true });
    } catch {}
  }
}

async function runEditor() {
  const demo = await createDemoProject();
  const port = 9950 + Math.floor(Math.random() * 250);
  const profile = mkdtempSync(path.join(tmpdir(), "celebora-scroll-editor-"));
  const chrome = launchChrome(port, profile);
  try {
    const { ws, send } = await connect(port);
    const { targetId } = await send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    await send("Page.enable", {}, sessionId);
    await send("Runtime.enable", {}, sessionId);
    const evaluate = async (expression) => {
      const res = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }, sessionId);
      if (res.exceptionDetails) throw new Error(res.exceptionDetails.text || "evaluate failed");
      return res.result?.value;
    };
    await send("Emulation.setDeviceMetricsOverride", { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false }, sessionId);
    await send("Page.navigate", { url: `${BASE}/login` }, sessionId);
    await sleep(4500);
    const fill = () =>
      evaluate(`(() => {
        const set = (el, value) => { Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set.call(el, value); el.dispatchEvent(new Event("input", { bubbles: true })); };
        const email = document.querySelector('input[name="email"]'); const pass = document.querySelector('input[name="password"]');
        if (!email || !pass) return false;
        set(email, ${JSON.stringify(demo.email)}); set(pass, ${JSON.stringify(demo.password)}); return true;
      })()`);
    let loggedIn = false;
    for (let attempt = 0; attempt < 3 && !loggedIn; attempt += 1) {
      if (attempt > 0) {
        await send("Page.navigate", { url: `${BASE}/login` }, sessionId);
        await sleep(4000);
      }
      await fill();
      await sleep(1200);
      await evaluate(`document.querySelector("form")?.requestSubmit(); true`);
      for (let i = 0; i < 40; i += 1) {
        await sleep(500);
        const href = await evaluate(`location.href`);
        if (href && !href.includes("/login")) {
          loggedIn = true;
          break;
        }
      }
    }
    if (!loggedIn) throw new Error("editor clip login failed");
    console.log("[editor] logged in");
    await sleep(1200);
    await recordJob(
      { name: "editor", url: `/dashboard/websites/${demo.projectId}`, seconds: 8, startPx: 0, endFrac: 1 },
      { sessionId, send, evaluate },
    );
    ws.close();
  } finally {
    try {
      chrome.kill();
    } catch {}
    await sleep(500);
    try {
      rmSync(profile, { recursive: true, force: true });
    } catch {}
    await demo.cleanup();
    console.log("[editor] demo data removed");
  }
}

const requested = process.argv.slice(2);
const wantEditor = requested.length === 0 || requested.includes("editor");
const publicJobs = requested.length === 0 ? PUBLIC_JOBS : PUBLIC_JOBS.filter((job) => requested.includes(job.name));
if (publicJobs.length > 0) await runPublic(publicJobs);
if (wantEditor) await runEditor();
