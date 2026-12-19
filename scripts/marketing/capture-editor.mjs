#!/usr/bin/env node
/**
 * Captures the authenticated Celebora editor for the Video Studio advertisement
 * using a temporary demo account and a fictional draft website. Both are removed
 * when the script finishes.
 *
 * Usage: node scripts/marketing/capture-editor.mjs [baseUrl]
 * Reads NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY from .env.local.
 * Output: assets/ad/captures/editor-*.jpg, dashboard.jpg
 */
import { spawn } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const BASE = (process.argv[2] || "https://celebora.com.ng").replace(/\/+$/, "");
const OUT = path.resolve("assets/ad/captures");
mkdirSync(OUT, { recursive: true });

function loadEnv(file) {
  const map = {};
  if (!existsSync(file)) return map;
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq < 0) continue;
    let value = trimmed.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    map[trimmed.slice(0, eq).trim()] = value;
  }
  return map;
}

const env = { ...loadEnv(path.resolve(".env.local")), ...loadEnv(path.resolve(".env")) };
const SUPABASE_URL = (env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/+$/, "");
const SERVICE_KEY = env.SUPABASE_SERVICE_ROLE_KEY || "";
if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error("Missing Supabase URL or service role key in .env.local");
  process.exit(1);
}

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

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const stamp = Date.now().toString(36);
const email = `video.demo.${stamp}@celebora.com.ng`;
const password = `Vd${randomBytes(9).toString("base64url")}9aA`;

const adminHeaders = {
  apikey: SERVICE_KEY,
  Authorization: `Bearer ${SERVICE_KEY}`,
  "Content-Type": "application/json",
};

let userId = null;
let projectId = randomUUID();
let coverPath = null;

async function createDemo() {
  const userRes = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
    method: "POST",
    headers: adminHeaders,
    body: JSON.stringify({ email, password, email_confirm: true, user_metadata: { full_name: "Adeline & Tobi" } }),
  });
  const user = await userRes.json();
  if (!userRes.ok || !user.id) throw new Error(`create user failed: ${userRes.status} ${user.msg || user.message || ""}`);
  userId = user.id;

  coverPath = `${userId}/${projectId}/covers/demo-cover.jpg`;
  const coverBuffer = readFileSync(path.resolve("assets/ad/scenes/wedding-prep.jpg"));
  const uploadRes = await fetch(`${SUPABASE_URL}/storage/v1/object/media/${coverPath}`, {
    method: "POST",
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}`, "Content-Type": "image/jpeg", "x-upsert": "true" },
    body: coverBuffer,
  });
  if (!uploadRes.ok) throw new Error(`cover upload failed: ${uploadRes.status} ${(await uploadRes.text()).slice(0, 160)}`);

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
    age: "",
    birthdayMessage: "",
    parentsNames: "",
    babyName: "",
    message: "",
    institution: "",
    course: "",
    achievementMessage: "",
    companyName: "",
    heroImage: coverPath,
    venueUrl: "",
    achievements: [],
    speakers: [],
    sponsors: [],
  };

  const projectRes = await fetch(`${SUPABASE_URL}/rest/v1/projects`, {
    method: "POST",
    headers: { ...adminHeaders, Prefer: "return=representation" },
    body: JSON.stringify({
      id: projectId,
      owner_id: userId,
      title: "Adeline & Tobi",
      occasion_category: "weddings",
      occasion_slug: "white-wedding",
      template_slug: "aurelia",
      status: "draft",
      content,
    }),
  });
  const rows = await projectRes.json();
  if (!projectRes.ok || !Array.isArray(rows) || !rows[0]?.id) {
    throw new Error(`create project failed: ${projectRes.status} ${JSON.stringify(rows).slice(0, 200)}`);
  }
  projectId = rows[0].id;
  console.log(`demo user + draft project created (${projectId})`);
}

async function cleanup() {
  try {
    if (projectId) {
      await fetch(`${SUPABASE_URL}/rest/v1/projects?id=eq.${projectId}`, { method: "DELETE", headers: adminHeaders });
    }
    if (coverPath) {
      await fetch(`${SUPABASE_URL}/storage/v1/object/media/${coverPath}`, { method: "DELETE", headers: adminHeaders });
    }
    if (userId) {
      await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${userId}`, { method: "DELETE", headers: adminHeaders });
    }
    console.log("demo user + draft project removed");
  } catch (error) {
    console.warn("cleanup warning:", error.message);
  }
}

let chrome = null;
let profile = null;

try {
  await createDemo();

  const PORT = 9733 + Math.floor(Math.random() * 200);
  profile = mkdtempSync(path.join(tmpdir(), "celebora-editor-"));
  chrome = spawn(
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

  let wsUrl = null;
  for (let i = 0; i < 60 && !wsUrl; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/version`);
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
      if (msg.error) reject(new Error(`${msg.error.message} (${msg.error.code})`));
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
      }, 20000);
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

  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  await send("Page.enable", {}, sessionId);
  await send("Runtime.enable", {}, sessionId);
  await send("Emulation.setDeviceMetricsOverride", { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false }, sessionId);

  const evaluate = async (expression) => {
    try {
      const res = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }, sessionId);
      if (res.exceptionDetails) throw new Error(res.exceptionDetails.text || "evaluate failed");
      return res.result?.value;
    } catch (error) {
      console.warn(`evaluate skipped: ${error.message}`);
      return null;
    }
  };
  const goto = async (url, waitMs = 2000) => {
    await send("Page.navigate", { url }, sessionId).catch((error) => console.warn(`navigate warning: ${error.message}`));
    await sleep(waitMs);
  };
  const settlePage = async (maxHeight) => {
    for (let attempt = 0; attempt < 4; attempt += 1) {
      try {
        const ready = await evaluate(`document.readyState === "complete" && Boolean(document.documentElement)`);
        if (ready) {
          await evaluate(
            `(async () => {
              const step = Math.max(400, window.innerHeight * 0.8);
              const max = Math.min(document.documentElement.scrollHeight, ${maxHeight});
              for (let y = 0; y < max; y += step) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 140)); }
              window.scrollTo(0, 0);
              await new Promise(r => setTimeout(r, 600));
              return document.documentElement.scrollHeight;
            })()`,
          );
          break;
        }
      } catch {}
      await sleep(1000);
    }
    await sleep(900);
  };
  const shoot = async (name, { fullPage = false, maxHeight = 4200, viewport = false } = {}) => {
    const metrics = await send("Page.getLayoutMetrics", {}, sessionId);
    const content = metrics.cssContentSize || metrics.contentSize;
    const height = fullPage ? Math.min(Math.ceil(content.height), maxHeight) : 1080;
    const res = await send(
      "Page.captureScreenshot",
      {
        format: "jpeg",
        quality: 84,
        captureBeyondViewport: true,
        clip: { x: 0, y: 0, width: 1920, height, scale: 1 },
      },
      sessionId,
    );
    writeFileSync(path.join(OUT, `${name}.jpg`), Buffer.from(res.data, "base64"));
    console.log(`captured ${name}.jpg (1920x${height})${viewport ? " [viewport]" : ""}`);
  };

  // ---- login ----
  await goto(`${BASE}/login`, 4000);
  const fillLogin = () =>
    evaluate(
      `(() => {
        const set = (el, value) => {
          const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
          setter.call(el, value);
          el.dispatchEvent(new Event("input", { bubbles: true }));
        };
        const email = document.querySelector('input[name="email"]');
        const pass = document.querySelector('input[name="password"]');
        if (!email || !pass) return "missing inputs";
        set(email, ${JSON.stringify(email)});
        set(pass, ${JSON.stringify(password)});
        return "filled";
      })()`,
    );
  let loggedIn = false;
  for (let attempt = 0; attempt < 3 && !loggedIn; attempt += 1) {
    if (attempt > 0) await goto(`${BASE}/login`, 3500);
    await fillLogin();
    await sleep(1200);
    await evaluate(`(() => { const form = document.querySelector("form"); form?.requestSubmit(); return "submitted"; })()`);
    for (let i = 0; i < 40; i += 1) {
      await sleep(500);
      const href = await evaluate(`location.href`);
      if (href && !href.includes("/login")) {
        loggedIn = true;
        break;
      }
    }
    if (!loggedIn) {
      const note = await evaluate(`document.querySelector('[role="alert"]')?.innerText || ""`);
      console.warn(`login attempt ${attempt + 1} failed${note ? `: ${note}` : ""}`);
    }
  }
  if (!loggedIn) {
    const bodyText = await evaluate(`document.body.innerText.slice(0, 400)`);
    throw new Error(`login did not complete: ${bodyText}`);
  }
  console.log("logged in as demo user");
  await sleep(1500);

  // ---- dashboard ----
  await goto(`${BASE}/dashboard`, 4500);
  await settlePage(3000);
  await shoot("dashboard", { viewport: true });
  await shoot("dashboard-tall", { fullPage: true, maxHeight: 3200 });

  // ---- details form (/create/[id]) ----
  await goto(`${BASE}/create/${projectId}`, 4500);
  await settlePage(3200);
  await shoot("editor-details", { viewport: true });

  // ---- full website editor (/dashboard/websites/[id]) ----
  await goto(`${BASE}/dashboard/websites/${projectId}`, 5000);
  await settlePage(5200);
  const href = await evaluate(`location.href`);
  console.log("editor url:", href);
  await shoot("editor-customise", { viewport: true });
  await shoot("editor-customise-tall", { fullPage: true, maxHeight: 5200 });

  ws.close();
} catch (error) {
  console.error("capture failed:", error.message);
  process.exitCode = 1;
} finally {
  if (chrome) {
    try {
      chrome.kill();
    } catch {}
    await sleep(400);
  }
  if (profile) {
    try {
      rmSync(profile, { recursive: true, force: true });
    } catch {}
  }
  await cleanup();
}
