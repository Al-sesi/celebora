/* Celebora service worker — versioned caches with conservative offline policies. */
const VERSION = "v1";
const CORE = `celebora-core-${VERSION}`;
const STATIC = `celebora-static-${VERSION}`;
const IMAGES = `celebora-images-${VERSION}`;
const MEDIA = `celebora-media-${VERSION}`;
const PAGES = `celebora-pages-${VERSION}`;
const PRIVATE = `celebora-private-${VERSION}`;
const CACHE_PREFIX = "celebora-";
const RUNTIME_CACHES = [STATIC, IMAGES, MEDIA, PAGES, PRIVATE];
const LIMITS = new Map([
  [STATIC, 240],
  [IMAGES, 140],
  [MEDIA, 100],
  [PAGES, 30],
  [PRIVATE, 12],
]);
const PRECACHE = [
  "/offline.html",
  "/icon.svg",
  "/icons/icon-96.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/maskable-512.png",
  "/icons/apple-touch-icon.png",
];
const AUTH_PAGES = ["/login", "/register", "/forgot-password", "/reset-password", "/verify-email"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CORE)
      .then((cache) => cache.addAll(PRECACHE))
      .catch(() => undefined),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([CORE, ...RUNTIME_CACHES]);
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && !keep.has(key))
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

function isNavigation(request) {
  return request.mode === "navigate";
}

function normalisePath(pathname) {
  const clean = pathname || "/";
  return clean.length > 1 && clean.endsWith("/") ? clean.slice(0, -1) : clean;
}

function isPrivatePage(path) {
  return path === "/dashboard" || path.startsWith("/dashboard/") || path === "/create" || path.startsWith("/create/");
}

function isCacheablePrivatePage(path) {
  return isPrivatePage(path) && !(path === "/admin" || path.startsWith("/admin/"));
}

function isUncacheablePage(path) {
  if (path === "/admin" || path.startsWith("/admin/")) return true;
  if (path === "/payment" || path.startsWith("/payment/")) return true;
  if (path === "/auth" || path.startsWith("/auth/")) return true;
  if (path.startsWith("/api/")) return true;
  if (AUTH_PAGES.some((page) => path === page || path.startsWith(`${page}/`))) return true;
  if (/^\/w\/[^/]+\/(upload|report)$/.test(path)) return true;
  return false;
}

async function trimCache(cacheName) {
  const limit = LIMITS.get(cacheName);
  if (!limit) return;
  try {
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();
    while (keys.length > limit) {
      const oldest = keys.shift();
      if (oldest) await cache.delete(oldest);
    }
  } catch {
    // Trimming is best-effort.
  }
}

async function putInCache(cacheName, key, response) {
  try {
    const cache = await caches.open(cacheName);
    await cache.put(key, response);
    await trimCache(cacheName);
  } catch {
    // Quota or unsupported response type — ignore.
  }
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  const cacheable = response && (response.ok || response.type === "opaque");
  if (cacheable) {
    const copy = response.clone();
    await putInCache(cacheName, request, copy);
  }
  return response;
}

async function fetchWithTimeout(request, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(request, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function offlineFallback() {
  try {
    const cache = await caches.open(CORE);
    const offline = await cache.match("/offline.html");
    if (offline) return offline;
  } catch {
    // ignore
  }
  return new Response(
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Offline · Celebora</title></head><body style="font-family:system-ui,sans-serif;background:#fbf8f3;color:#17140f;display:grid;place-items:center;min-height:100vh;margin:0;padding:24px;text-align:center"><div><h1 style="font-family:Georgia,serif;font-weight:500">You\'re offline</h1><p>You can still explore your saved Celebora content when you reconnect, or open pages you visited earlier.</p><p><a href="/" style="color:#9d7a38">Try again</a></p></div></body></html>',
    { headers: { "Content-Type": "text/html; charset=utf-8" } },
  );
}

async function handleNavigation(event, url) {
  const path = normalisePath(url.pathname);
  const isAdmin = path === "/admin" || path.startsWith("/admin/");
  const authOnly = isUncacheablePage(path);
  const privatePage = isCacheablePrivatePage(path);
  const publicPage = !privatePage && !authOnly && !isAdmin;
  const cacheName = privatePage ? PRIVATE : publicPage ? PAGES : null;
  const cacheKey = new Request(url.origin + path, { method: "GET" });

  try {
    const response = await fetchWithTimeout(event.request, 10000);
    const cacheable =
      cacheName &&
      response &&
      response.ok &&
      !response.redirected &&
      (response.headers.get("X-Celebora-Cache") || "").toLowerCase() !== "no-store" &&
      (response.headers.get("content-type") || "").includes("text/html");
    if (cacheable) {
      const copy = response.clone();
      await putInCache(cacheName, cacheKey, copy);
    }
    return response;
  } catch {
    if (cacheName) {
      const cache = await caches.open(cacheName);
      const cached = await cache.match(cacheKey);
      if (cached) return cached;
      const loose = await cache.match(cacheKey, { ignoreSearch: true });
      if (loose) return loose;
    }
    return offlineFallback();
  }
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  if (request.headers.has("authorization")) return;
  if (request.headers.has("range")) return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return;

  const sameOrigin = url.origin === self.location.origin;

  if (!sameOrigin) {
    // Cache only public media served from Supabase Storage (signed image URLs).
    if (/(^|\.)supabase\.co$/i.test(url.hostname) && url.pathname.includes("/storage/v1/")) {
      event.respondWith(cacheFirst(request, MEDIA));
    }
    return;
  }

  const path = url.pathname;
  if (path === "/sw.js" || path.startsWith("/api/") || path.startsWith("/auth/") || path.startsWith("/payment/")) {
    return;
  }

  if (isNavigation(request)) {
    event.respondWith(handleNavigation(event, url));
    return;
  }

  if (
    path.startsWith("/_next/static/") ||
    path.startsWith("/icons/") ||
    path.startsWith("/splash/") ||
    path === "/icon.svg" ||
    path === "/favicon.ico" ||
    path === "/manifest.webmanifest"
  ) {
    event.respondWith(cacheFirst(request, STATIC));
    return;
  }

  if (path.startsWith("/images/") || path === "/_next/image") {
    event.respondWith(cacheFirst(request, IMAGES));
  }
});

async function warmCache(urls) {
  if (!Array.isArray(urls)) return;
  for (const raw of urls.slice(0, 100)) {
    try {
      const url = new URL(raw, self.location.origin);
      if (url.origin !== self.location.origin) continue;
      const path = url.pathname;
      let cacheName = null;
      if (path.startsWith("/_next/static/") || path.startsWith("/icons/") || path.startsWith("/splash/") || path === "/manifest.webmanifest") {
        cacheName = STATIC;
      } else if (path.startsWith("/images/") || path === "/_next/image") {
        cacheName = IMAGES;
      }
      if (!cacheName) continue;
      const cache = await caches.open(cacheName);
      const key = new Request(url.href, { method: "GET" });
      if (await cache.match(key)) continue;
      const response = await fetch(key);
      if (response && response.ok) {
        await putInCache(cacheName, key, response.clone());
      }
    } catch {
      // Ignore individual asset failures.
    }
  }
}

async function cachePage(rawUrl) {
  try {
    const url = new URL(rawUrl, self.location.origin);
    if (url.origin !== self.location.origin) return;
    const path = normalisePath(url.pathname);
    if (path === "/sw.js" || isUncacheablePage(path)) return;
    const cacheName = isCacheablePrivatePage(path) ? PRIVATE : PAGES;
    const cacheKey = new Request(url.origin + path, { method: "GET" });
    const cache = await caches.open(cacheName);
    if (await cache.match(cacheKey)) return;
    const response = await fetch(url.origin + path, { credentials: "same-origin" });
    const cacheable =
      response &&
      response.ok &&
      !response.redirected &&
      (response.headers.get("X-Celebora-Cache") || "").toLowerCase() !== "no-store" &&
      (response.headers.get("content-type") || "").includes("text/html");
    if (cacheable) await putInCache(cacheName, cacheKey, response.clone());
  } catch {
    // Page caching is best-effort.
  }
}

self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type === "SKIP_WAITING") {
    self.skipWaiting();
  } else if (data.type === "WARM_CACHE") {
    event.waitUntil(warmCache(data.urls));
  } else if (data.type === "CACHE_PAGE") {
    event.waitUntil(cachePage(data.url));
  } else if (data.type === "CLEAR_PRIVATE_DATA") {
    event.waitUntil(Promise.all([PRIVATE, IMAGES, MEDIA].map((name) => caches.delete(name))));
  } else if (data.type === "CLEAR_CACHED_CONTENT") {
    event.waitUntil(
      (async () => {
        const keys = await caches.keys();
        await Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CORE)
            .map((key) => caches.delete(key)),
        );
      })(),
    );
  }
});
