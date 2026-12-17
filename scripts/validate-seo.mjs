#!/usr/bin/env node
/**
 * Validates the live SEO surface of a running Celebora server.
 * Usage: BASE_URL=http://localhost:3000 node scripts/validate-seo.mjs
 */
const BASE = (process.env.BASE_URL || "http://localhost:3000").replace(/\/+$/, "");
const LANDING_SLUGS = [
  "wedding-website",
  "birthday-website",
  "graduation-website",
  "naming-ceremony-website",
  "event-website",
  "digital-event-invitations",
  "online-wedding-invitations",
  "digital-event-memory-book",
  "event-photo-sharing",
  "celebration-website-builder",
];
const PRIVATE_PREFIXES = ["/admin", "/dashboard", "/login", "/register", "/create", "/forgot-password", "/reset-password", "/verify-email", "/payment", "/api/", "/auth/"];

let checks = 0;
let failures = 0;
function ok(name, detail = "") {
  checks += 1;
  console.log(`  ok   ${name}${detail ? ` — ${detail}` : ""}`);
}
function bad(name, detail = "") {
  checks += 1;
  failures += 1;
  console.log(`  FAIL ${name}${detail ? ` — ${detail}` : ""}`);
}
function check(condition, name, detail = "") {
  if (condition) ok(name, detail);
  else bad(name, detail);
}
function info(text) {
  console.log(`  info ${text}`);
}

function decode(value) {
  return String(value)
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

async function get(path) {
  const res = await fetch(`${BASE}${path}`, {
    redirect: "manual",
    headers: { "user-agent": "CeleboraSeoValidator/1.0" },
  });
  const text = await res.text();
  return { status: res.status, headers: res.headers, text };
}

function parseAttrs(tag) {
  const out = {};
  for (const m of tag.matchAll(/([a-zA-Z_:][a-zA-Z0-9_:-]*)\s*=\s*"([^"]*)"/g)) out[m[1].toLowerCase()] = decode(m[2]);
  return out;
}
function metaTags(html) {
  return [...html.matchAll(/<meta\b[^>]*>/gi)].map((m) => parseAttrs(m[0]));
}
function linkTags(html) {
  return [...html.matchAll(/<link\b[^>]*>/gi)].map((m) => parseAttrs(m[0]));
}
function metaContent(html, key) {
  const metas = metaTags(html);
  let found = metas.find((m) => m.name === key);
  if (!found) found = metas.find((m) => m.property === key);
  return found?.content ?? "";
}
function titleOf(html) {
  const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return m ? decode(m[1].trim()) : "";
}
function canonicalOf(html) {
  const link = linkTags(html).find((l) => l.rel === "canonical");
  return link?.href ?? "";
}
function robotsContent(html) {
  return metaTags(html)
    .filter((m) => m.name === "robots")
    .map((m) => m.content)
    .join(",");
}
function jsonLdBlocks(html) {
  const blocks = [];
  for (const m of html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) blocks.push(m[1]);
  return blocks;
}
/** HTML with script/style bodies removed, so embedded RSC data never skews counts. */
function visibleHtml(html) {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "");
}

function checkJsonLd(html, label) {
  const blocks = jsonLdBlocks(html);
  check(blocks.length > 0, `${label}: has JSON-LD`);
  const types = [];
  for (const raw of blocks) {
    try {
      const data = JSON.parse(raw);
      const items = Array.isArray(data) ? data : [data];
      for (const item of items) {
        check(item["@context"] === "https://schema.org", `${label}: JSON-LD @context`, String(item["@type"] ?? ""));
        const type = item["@type"];
        if (Array.isArray(type)) types.push(...type);
        else if (typeof type === "string") types.push(type);
      }
    } catch (error) {
      bad(`${label}: JSON-LD parses`, String(error));
    }
  }
  return types;
}

function checkImageAlt(html, label) {
  const body = visibleHtml(html);
  const imgs = [...body.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]);
  const missing = imgs.filter((tag) => !/\balt\s*=/.test(tag));
  check(missing.length === 0, `${label}: every <img> has alt text`, `${imgs.length} images`);
}

async function checkPublicPage(path, { expectTypes = [] } = {}) {
  const label = path;
  const res = await get(path);
  check(res.status === 200, `${label}: HTTP 200`, `got ${res.status}`);
  if (res.status !== 200) return null;
  const html = res.text;
  const body = visibleHtml(html);

  check(/<html[^>]+lang="en"/i.test(html), `${label}: <html lang="en">`);
  const title = titleOf(html);
  check(title.length >= 15 && title.length <= 75, `${label}: <title> length`, `${title.length} chars`);
  const description = metaContent(html, "description");
  check(description.length >= 50 && description.length <= 200, `${label}: meta description length`, `${description.length} chars`);
  check(!/noindex/i.test(robotsContent(html)), `${label}: indexable (no noindex)`);

  const h1s = (body.match(/<h1\b/gi) ?? []).length;
  check(h1s === 1, `${label}: exactly one <h1>`, `found ${h1s}`);

  const ogImage = metaContent(html, "og:image");
  check(/^https?:\/\//.test(ogImage), `${label}: og:image is absolute`, ogImage);
  check(metaContent(html, "og:title").length > 0, `${label}: og:title present`);
  check(metaContent(html, "og:description").length > 0, `${label}: og:description present`);
  check(metaContent(html, "og:url").length > 0, `${label}: og:url present`);
  check(metaContent(html, "og:type").length > 0, `${label}: og:type present`);
  check(metaContent(html, "twitter:card") === "summary_large_image", `${label}: twitter:card`);
  check(metaContent(html, "twitter:title").length > 0, `${label}: twitter:title present`);
  check(metaContent(html, "twitter:image").length > 0, `${label}: twitter:image present`);

  const types = checkJsonLd(html, label);
  for (const expected of expectTypes) {
    check(types.includes(expected), `${label}: JSON-LD includes ${expected}`);
  }
  checkImageAlt(html, label);

  return { html, canonical: canonicalOf(html), types, ogImage };
}

async function main() {
  console.log(`Celebora SEO validation against ${BASE}\n`);

  console.log("1. Homepage, public pages & structured data");
  const home = await checkPublicPage("/", { expectTypes: ["Organization", "WebSite", "SoftwareApplication", "FAQPage"] });
  if (!home) {
    console.error("Homepage did not return 200 — is the server running at BASE_URL?");
    process.exit(1);
  }
  let origin = "https://celebora.com.ng";
  try {
    origin = new URL(home.canonical).origin;
  } catch {
    bad("Homepage canonical is an absolute URL", home.canonical);
  }
  info(`canonical origin: ${origin}`);

  const pages = [
    "/templates",
    "/occasions",
    "/pricing",
    "/blog",
    ...LANDING_SLUGS.map((slug) => `/${slug}`),
  ];
  const results = new Map([["/", home]]);
  for (const path of pages) {
    const expectTypes = path === "/pricing" ? ["BreadcrumbList", "FAQPage"] : LANDING_SLUGS.includes(path.slice(1)) ? ["BreadcrumbList", "FAQPage"] : ["BreadcrumbList"];
    const res = await checkPublicPage(path, { expectTypes });
    if (res) results.set(path, res);
  }
  for (const [path, res] of results) {
    const expected = path === "/" ? origin : `${origin}${path}`;
    const canonicalOk = res.canonical === expected || (path === "/" && res.canonical === `${origin}/`);
    check(canonicalOk, `canonical: ${path}`, canonicalOk ? res.canonical : `expected ${expected}, got ${res.canonical}`);
    check(metaContent(res.html, "og:url") === res.canonical, `og:url matches canonical: ${path}`);
  }

  console.log("\n2. robots.txt");
  const robots = await get("/robots.txt");
  check(robots.status === 200, "robots.txt returns 200", `got ${robots.status}`);
  check(/text\/plain/i.test(robots.headers.get("content-type") ?? ""), "robots.txt content-type text/plain");
  {
    const lines = robots.text.split(/\r?\n/).map((line) => line.trim());
    check(lines.some((line) => line.toLowerCase() === `sitemap: ${origin}/sitemap.xml`.toLowerCase()), `robots.txt declares Sitemap: ${origin}/sitemap.xml`);
    check(!lines.some((line) => line.toLowerCase().startsWith("sitemap:") && line.includes("localhost")), "robots.txt sitemap is not localhost");

    const groups = [];
    let current = null;
    for (const line of lines) {
      const agent = /^user-agent:\s*(.+)$/i.exec(line);
      if (agent) {
        if (!current || current.hasRules) {
          current = { agents: [], rules: [], hasRules: false };
          groups.push(current);
        }
        current.agents.push(agent[1].trim());
        continue;
      }
      if (!current || !line || line.startsWith("#")) continue;
      current.hasRules = true;
      current.rules.push(line);
    }
    const groupFor = (agent) => groups.find((group) => group.agents.some((a) => a.toLowerCase() === agent.toLowerCase()));
    const star = groupFor("*");
    check(Boolean(star), "robots.txt has a * group");
    if (star) {
      check(star.rules.includes("Allow: /"), "* group allows /");
      for (const p of ["/admin", "/dashboard", "/login", "/create", "/payment", "/api/"]) {
        check(star.rules.some((r) => r.toLowerCase() === `disallow: ${p}`.toLowerCase()), `* group disallows ${p}`);
      }
      check(!star.rules.some((r) => r.toLowerCase() === "disallow: /w/" || r.toLowerCase() === "disallow: /blog"), "* group does not block /w/ or /blog");
    }
    for (const agent of ["OAI-SearchBot", "PerplexityBot", "Claude-SearchBot", "ChatGPT-User"]) {
      const group = groupFor(agent);
      check(Boolean(group), `robots.txt has a ${agent} group`);
      if (group) {
        check(group.rules.includes("Allow: /") && !group.rules.some((r) => r.toLowerCase() === "disallow: /"), `${agent} is allowed (search/AI search)`);
        check(group.rules.some((r) => r.toLowerCase() === "disallow: /admin"), `${agent} still blocked from /admin`);
      }
    }
    const gpt = groupFor("GPTBot");
    check(Boolean(gpt), "robots.txt has a separate GPTBot group");
    if (gpt) {
      const blocked = gpt.rules.some((r) => r.toLowerCase() === "disallow: /") && !gpt.rules.includes("Allow: /");
      info(`GPTBot (model training) is currently ${blocked ? "disallowed (default policy)" : "allowed by an admin switch"}`);
    }
    const cc = groupFor("CCBot");
    check(Boolean(cc), "robots.txt has a separate CCBot group");
  }

  console.log("\n3. sitemap.xml");
  const sitemap = await get("/sitemap.xml");
  check(sitemap.status === 200, "sitemap.xml returns 200", `got ${sitemap.status}`);
  check(/xml/i.test(sitemap.headers.get("content-type") ?? ""), "sitemap.xml content-type xml");
  check(/<urlset\b[^>]*xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9"/.test(sitemap.text), "sitemap.xml uses the sitemaps.org 0.9 schema");
  const locs = [...sitemap.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => decode(m[1].trim()));
  check(locs.length >= 20, "sitemap.xml has entries", `${locs.length} URLs`);
  const paths = locs.map((loc) => {
    try {
      const url = new URL(loc);
      return url.origin === origin ? url.pathname : `EXTERNAL:${loc}`;
    } catch {
      return `INVALID:${loc}`;
    }
  });
  check(!paths.some((p) => p.startsWith("EXTERNAL:") || p.startsWith("INVALID:")), "sitemap.xml URLs use the canonical origin");
  for (const required of ["/", "/templates", "/occasions", "/pricing", "/blog", ...LANDING_SLUGS.map((slug) => `/${slug}`)]) {
    check(paths.includes(required), `sitemap.xml includes ${required}`);
  }
  for (const prefix of PRIVATE_PREFIXES) {
    const leaked = paths.filter((p) => p === prefix || p.startsWith(prefix.endsWith("/") ? prefix : `${prefix}/`) || p === prefix.replace(/\/$/, ""));
    check(leaked.length === 0, `sitemap.xml excludes ${prefix}`, leaked.slice(0, 3).join(", "));
  }
  check(!paths.some((p) => /\/(preview|edit|report|upload)(\/|$)/.test(p) && !p.startsWith("/template-preview/")), "sitemap.xml excludes private editor/report/upload paths");
  info(`static/landing/template/blog/site breakdown: ${paths.filter((p) => p.startsWith("/templates/")).length} template pages, ${paths.filter((p) => p.startsWith("/template-preview/")).length} previews, ${paths.filter((p) => p.startsWith("/blog/")).length} articles, ${paths.filter((p) => p.startsWith("/w/")).length} celebration websites`);

  console.log("\n4. Sampled detail pages from the sitemap");
  const templateDetails = paths.filter((p) => p.startsWith("/templates/")).slice(0, 2);
  for (const path of templateDetails) await checkPublicPage(path, { expectTypes: ["BreadcrumbList"] });
  const previews = paths.filter((p) => p.startsWith("/template-preview/")).slice(0, 1);
  for (const path of previews) await checkPublicPage(path, { expectTypes: ["BreadcrumbList"] });
  const articles = paths.filter((p) => p.startsWith("/blog/")).slice(0, 2);
  if (articles.length === 0) info("no published blog articles yet — publish one from /admin/blog to exercise the Article schema");
  for (const path of articles) await checkPublicPage(path, { expectTypes: ["Article", "BreadcrumbList"] });
  const sites = paths.filter((p) => p.startsWith("/w/")).slice(0, 2);
  if (sites.length === 0) info("no indexable celebration websites yet");
  for (const path of sites) await checkPublicPage(path);

  console.log("\n5. Private pages, 404s and redirects");
  const REDIRECTS = [301, 302, 303, 307, 308];
  for (const path of ["/login", "/register", "/forgot-password", "/reset-password", "/verify-email", "/create"]) {
    const res = await get(path);
    const noindex = /noindex/i.test(robotsContent(res.text)) || /noindex/i.test(res.headers.get("x-robots-tag") ?? "");
    check((res.status === 200 && noindex) || REDIRECTS.includes(res.status), `${path}: noindex or redirect`, `status ${res.status}`);
  }
  for (const path of ["/dashboard", "/admin"]) {
    const res = await get(path);
    const noindex = /noindex/i.test(robotsContent(res.text)) || /noindex/i.test(res.headers.get("x-robots-tag") ?? "");
    check(REDIRECTS.includes(res.status) || (res.status === 200 && noindex), `${path}: gated (redirect or noindex)`, `status ${res.status}`);
  }
  for (const path of ["/templates/definitely-not-a-real-template-xyz", "/blog/definitely-not-a-real-article-xyz"]) {
    const res = await get(path);
    const noindex = /noindex/i.test(robotsContent(res.text));
    if (res.status === 404) ok(`${path}: returns HTTP 404`);
    else if (res.status === 200 && noindex)
      ok(`${path}: streamed not-found with noindex`, "Next.js Cache Components keeps status 200 after the shell streams; noindex keeps it out of search results");
    else bad(`${path}: unknown slug is not indexable`, `status ${res.status}, noindex=${noindex}`);
  }

  console.log("\n6. Default Open Graph image");
  {
    const ogImage = home.ogImage;
    let ogPath = "/og/celebora-og.jpg";
    try {
      const url = new URL(ogImage);
      if (url.origin === origin) ogPath = url.pathname;
    } catch {}
    const res = await fetch(`${BASE}${ogPath}`);
    const type = res.headers.get("content-type") ?? "";
    check(res.status === 200 && /image\//i.test(type), `og:image served at ${ogPath}`, `${res.status} ${type}`);
    const buf = Buffer.from(await res.arrayBuffer());
    let dims = null;
    for (let i = 2; i < buf.length - 9; ) {
      if (buf[i] !== 0xff) break;
      const marker = buf[i + 1];
      if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
        i += 2;
        continue;
      }
      const len = buf.readUInt16BE(i + 2);
      if ([0xc0, 0xc1, 0xc2, 0xc3].includes(marker)) {
        dims = { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
        break;
      }
      i += 2 + len;
    }
    check(Boolean(dims) && dims.width === 1200 && dims.height === 630, "og:image is 1200×630", dims ? `${dims.width}×${dims.height}` : "could not read JPEG dimensions");
  }

  console.log("\n7. Internal links (no broken targets)");
  {
    const targets = new Map();
    for (const [path, res] of results) {
      const body = visibleHtml(res.html);
      for (const m of body.matchAll(/<a\b[^>]*\bhref="([^"]+)"/gi)) {
        const href = decode(m[1]);
        if (!href.startsWith("/") || href.startsWith("//")) continue;
        const clean = href.split("#")[0].split("?")[0];
        if (!clean || clean === path) continue;
        if (PRIVATE_PREFIXES.some((prefix) => clean === prefix.replace(/\/$/, "") || clean.startsWith(prefix.endsWith("/") ? prefix : `${prefix}/`))) continue;
        if (/\.(svg|png|jpe?g|webp|avif|ico|xml|txt|pdf)$/i.test(clean)) continue;
        if (!targets.has(clean)) targets.set(clean, path);
      }
    }
    let broken = 0;
    let checked = 0;
    for (const [target, source] of [...targets.entries()].slice(0, 100)) {
      const res = await get(target);
      checked += 1;
      if (res.status >= 400) {
        broken += 1;
        bad(`internal link ${target} (from ${source})`, `status ${res.status}`);
      }
    }
    if (broken === 0) ok(`${checked} unique internal links resolve`, `checked from ${results.size} pages`);
  }

  console.log(`\n${checks} checks, ${failures} failure${failures === 1 ? "" : "s"}.`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
