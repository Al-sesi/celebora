# SEO, Search Indexing and AI Search Visibility

This document explains how Celebora is set up for search engines and AI-powered
search, how to manage it from the admin dashboard, and which steps have to be
done manually in Google Search Console and Bing Webmaster Tools.

Nothing in this app guarantees indexing or ranking. A sitemap entry only tells
search engines a URL exists and may be crawled. Actual indexing, impressions
and clicks are reported by Google Search Console and Bing Webmaster Tools.

---

## 1. What is implemented

| Area | Where |
| --- | --- |
| Consistent metadata (title, description, canonical, Open Graph, Twitter/X, robots) | `lib/seo.ts`, `lib/seo-config.ts` |
| Editable SEO settings stored in `platform_settings` (`key = "seo"`) | `lib/seo-server.ts`, `lib/actions/admin-seo.ts` |
| `robots.txt` (per-request, respects admin switches) | `app/robots.ts` → `robotsPolicy()` |
| `sitemap.xml` (per-request, auto-updates with content) | `app/sitemap.ts` |
| JSON-LD: Organization, WebSite, SoftwareApplication, BreadcrumbList, FAQPage, Article, Event | `lib/seo.ts`, `components/seo/JsonLd.tsx` |
| Ten SEO landing pages | `lib/seo-landings.ts`, `components/site/SeoLandingPage.tsx`, `app/(site)/<slug>/page.tsx` |
| Blog / resource centre with admin editor and categories | `app/(site)/blog`, `app/admin/blog`, `lib/blog*.ts`, `lib/actions/admin-blog.ts` |
| Per-website search indexing control | `projects.search_indexing` column, editor Privacy tab, Admin → SEO & Discovery |
| GA4 tag (only when `NEXT_PUBLIC_GA_MEASUREMENT_ID` is a valid `G-…` ID) | `app/layout.tsx` |
| Default social share image (1200×630) | `public/og/celebora-og.jpg` (regenerate with `node scripts/generate-og.mjs`) |
| Validation script and tests | `scripts/validate-seo.mjs`, `tests/seo.test.ts`, `tests/blog.test.ts` |

### Metadata system

Every public page builds its metadata through `seoMetadata(input, config)`.
Admin-editable values (homepage title/description, organisation details,
default share image, verification tokens, landing page overrides) are read
through `getSeoConfig()` (cached with tag `"seo"`; the sitemap and robots use
the uncached `readSeoConfigFresh()`). Metadata changes never require a redeploy.

`seoMetadata` always sets:

- `alternates.canonical` — absolute URL on the canonical base (`siteConfig.url`)
- `robots` — `index, follow` unless `noindex: true`
- `openGraph` — `type`, `siteName`, `title`, `description`, `url`, and a
  1200×630 image with alt text
- `twitter` — `summary_large_image` card with the same title, description and image

### Which pages are excluded from search

- `robots.txt` always disallows: `/admin`, `/dashboard`, `/create`, `/login`,
  `/register`, `/forgot-password`, `/reset-password`, `/verify-email`,
  `/payment`, `/auth/`, `/api/`. This list is a constant
  (`PRIVATE_ROBOT_PATHS`) and cannot be opened up from admin settings.
- Auth pages, dashboard, payment pages, the create flow, guest report and guest
  upload pages also emit `<meta name="robots" content="noindex, nofollow">`.
- Draft and unlisted celebration websites are never in the sitemap.
- Password-protected websites are never in the sitemap and emit `noindex`.
- Published, public websites whose owner turned off "Allow search engines to
  list this website" are never in the sitemap and emit `noindex`.
- Draft blog articles are not publicly reachable at all (`/blog/<slug>` only
  resolves published articles).

### Robots policy and AI crawlers

`robotsPolicy()` in `lib/seo-config.ts` builds the rules. Search visibility and
model-training permission are deliberately separate switches:

| Switch (Admin → SEO & Discovery) | Default | Controls |
| --- | --- | --- |
| Allow search engine crawlers (`allowSearchCrawlers`) | on | Master switch for `*` and everything below. Off blocks all groups. |
| Allow AI search crawlers (`allowAiSearchCrawlers`) | on | `OAI-SearchBot`, `ChatGPT-User`, `PerplexityBot`, `Perplexity-User`, `Claude-SearchBot`, `Claude-User`, `DuckAssistBot` — allowed `/` (private paths still disallowed) |
| Allow AI model training crawlers (`allowModelTrainingCrawlers`) | **off** | `GPTBot`, `Google-Extended`, `CCBot` — disallowed `/` until an admin opts in |
| Allow published celebration websites in search (`allowCelebrationIndexing`) | on | Global override: when off, no celebration site is listed or given Event structured data |

Notes:

- CSS, JavaScript and public images are never blocked.
- `GPTBot` (OpenAI's model-training crawler) is separate from `OAI-SearchBot`
  (OpenAI's search crawler). Allowing `OAI-SearchBot` makes Celebora pages
  eligible for ChatGPT Search without granting model-training permission.
- Only a super admin can change the robots switches
  (`updateRobotsSettings` requires `settings.manage`). Any admin with `seo.manage`
  can edit metadata through `updateSeoConfig`, which strips the four switches
  from its payload and preserves their stored values — metadata edits can never
  change crawl policy by accident.

### Structured data

All JSON-LD is generated from real data. There are no invented ratings,
reviews, prices, offers or events.

| Type | Emitted on |
| --- | --- |
| `Organization`, `WebSite` | Every page in the `(site)` group, from organisation settings |
| `SoftwareApplication` | Homepage only — real feature list, no `offers`, no ratings |
| `BreadcrumbList` | Landing pages, `/templates`, `/templates/[slug]`, `/occasions`, `/pricing`, `/blog`, `/blog/[slug]`, `/template-preview/[slug]` |
| `FAQPage` | Homepage, `/pricing`, each landing page — matches the FAQs shown on the page |
| `Article` | Each published blog article — author, publisher, dates, section, image |
| `Event` | Published, indexable celebration websites that have a valid event date (`/w/[slug]`) |

`VideoObject` is intentionally not emitted: the platform does not host public
videos with their own pages. Event data is only emitted when the website is
published, public, indexable and has a parseable date.

---

## 2. Admin guide

### SEO & Discovery (`/admin/seo`)

Permissions: `seo.view` to open, `seo.manage` (admins and super admins) to edit
metadata, `settings.manage` (super admins only) to change crawler switches.

- **Sitemap status** — counts of indexable celebration sites (plus opted-out,
  password-protected and draft counts), published and draft articles, static and
  landing pages, template pages. Links to view `/sitemap.xml` and `/robots.txt`.
- **Homepage & social sharing** — homepage title (≤ 70 chars) and description
  (≤ 180), default share image path or https URL.
- **Organisation information** — name, email, description, logo, social profile
  URLs (used in `Organization` structured data `sameAs`).
- **Search engine verification** — paste the Google and Bing verification
  tokens here (or set `GOOGLE_SITE_VERIFICATION` / `BING_SITE_VERIFICATION`).
- **Landing page SEO** — per-page title and description overrides for the ten
  landing pages. Empty fields fall back to the built-in copy.
- **Crawlers, robots.txt & website indexing** — the four switches described above.
- **Celebration website indexing** — table of websites with their status, owner
  preference and a button to exclude a site from search or allow it again. The
  owner's link, gallery and data are not affected.

All changes are written to `platform_settings` (key `seo`) and recorded in the
admin audit log (`seo.updated`, `seo.robots_updated`, `seo.project_indexing`).

### Blog (`/admin/blog`)

Permissions: `blog.view` to open, `blog.manage` to write, publish, delete and
manage categories.

- Ten draft articles and four categories ship as seeds (migration
  `0010_blog_seed.sql`). They are written as editorial drafts and are **not
  public** until a person reviews them and publishes from `/admin/blog`.
- Publishing requires: a summary of at least 40 characters, a body of at least
  300 characters, and alt text whenever a cover image is set.
- The body editor uses a small, safe Markdown subset: `##`/`###` headings,
  paragraphs, `-` and `1.` lists, `>` quotes, `---` dividers, `**bold**` and
  `[label](url)`. Only site-relative paths, `#fragments`, `http(s)` and
  `mailto:` links survive; the first heading level always renders as H2 so the
  article title remains the only H1.
- Cover images must be local `/images/...` assets (no `..` segments) or
  Supabase Storage objects — arbitrary external URLs are rejected.
- Saving or changing status calls `updateTag("blog")`, so `/blog`,
  `/blog/<slug>` and `/sitemap.xml` reflect changes immediately.

### Owner controls (Privacy tab in the website editor)

`PrivacyTab.tsx` adds a "Search engines & sharing" panel with the toggle
"Allow search engines to list this website". Turning it off:

- sets `projects.search_indexing = false` (saved via `saveProject`);
- removes the site from the sitemap and adds `noindex`;
- does **not** change the link, password, gallery or any data.

Password-protected websites show a note that they are never listed in search
results regardless of the switch.

---

## 3. Google Search Console — manual setup

These steps need access to the Google account that owns the domain and cannot be
automated from this repository.

1. Open <https://search.google.com/search-console> and choose **Add property**.
   - Preferred: **Domain** property for `celebora.com.ng` (covers apex and
     `www`, verified via DNS TXT record at your DNS provider).
   - Alternative: **URL prefix** property `https://celebora.com.ng/` (verified
     via HTML tag, described below).
2. If you chose URL prefix, copy the `<meta name="google-site-verification"
   content="…">` token value and paste it into **Admin → SEO & Discovery →
   Search engine verification → Google site verification** (or set
   `GOOGLE_SITE_VERIFICATION` in the deployment environment and redeploy).
   The root layout renders the tag on every page. For a Domain property, add the
   TXT record Google shows to your DNS.
3. Click **Verify**.
4. Go to **Sitemaps**, enter `sitemap.xml` (the full URL is
   `https://celebora.com.ng/sitemap.xml`) and submit. The sitemap is generated
   per request, so new articles, published websites and indexing changes are
   included automatically.
5. Use **URL Inspection** to request indexing for important new pages. Being in
   the sitemap does not mean a page has been indexed.
6. Check the **Pages** report for excluded URLs. Expected entries include
   `/admin`, `/dashboard`, `/login`, `/create` and draft/private sites; those are
   intentional. Investigate any "Crawled – currently not indexed" or server
   error entries on real public pages.

## 4. Bing Webmaster Tools — manual setup

1. Open <https://www.bing.com/webmasters> and add `https://celebora.com.ng`.
2. Verify the site. Either paste the `<meta name="msvalidate.01" content="…">`
   token into **Admin → SEO & Discovery → Search engine verification → Bing site
   verification** (or set `BING_SITE_VERIFICATION`), or import the site from
   Google Search Console if the same Google account is linked.
3. Submit `https://celebora.com.ng/sitemap.xml` under **Sitemaps** (Bing also
   picks up the `Sitemap:` line from `robots.txt`).
4. Use **URL Inspection** to check the status of important pages.

## 5. Validation tools

- **Google Rich Results Test** — <https://search.google.com/test/rich-results>
  for `Article`, `BreadcrumbList`, `FAQPage`, `Event`, `Organization`,
  `SoftwareApplication`.
- **Schema Markup Validator** — <https://validator.schema.org/> for full JSON-LD
  validation.
- **Bing Url Inspection** — live crawl/test of a URL.
- **Local script** — `node scripts/validate-seo.mjs` (after `next build`, or
  against a running server with `BASE_URL=http://localhost:3000`) checks:
  - `robots.txt` sitemap line, private path disallows and AI crawler groups;
  - `sitemap.xml` contains no `/admin`, `/dashboard`, `/login`, `/create`,
    `/payment` or draft URLs, and contains the landing pages;
  - every public route returns 200 with a canonical, description, Open Graph
    image, Twitter card and exactly one H1;
  - JSON-LD blocks parse and contain `@context` and `@type`;
  - `noindex` is present on `/login` and private routes;
  - internal links on the homepage and landing pages resolve (no 404s);
  - the default OG image exists and is 1200×630.

Manual checks to repeat when content changes:

```
curl -s https://celebora.com.ng/robots.txt
curl -s https://celebora.com.ng/sitemap.xml | head -40
curl -s https://celebora.com.ng/pricing | grep -o '<link rel="canonical"[^>]*>'
curl -s https://celebora.com.ng/login | grep -o '<meta name="robots"[^>]*>'
```

## 6. Analytics

- Set `NEXT_PUBLIC_GA_MEASUREMENT_ID` (format `G-XXXXXXXXXX`) in the deployment
  environment. When valid, the root layout loads `gtag.js` with
  `strategy="afterInteractive"` and initialises GA4. Without it, no analytics
  script is rendered.
- For organic traffic, impressions, clicks and query data, also link the GA4
  property to Search Console (GA4 Admin → Product links → Search Console links).

## 7. Not implemented (remaining manual / future work)

- **Search Console API / Bing Webmaster API integration** — the admin dashboard
  shows sitemap counts and configuration only; it does not show impressions,
  clicks, queries or indexing errors. Those require OAuth credentials or API
  keys that are not present. To add them later: create a Google Cloud service
  account with access to the Search Console property, store the credential as a
  server-side environment secret (never `NEXT_PUBLIC_*`), and add a server-only
  module that queries the Search Console API; the same applies to Bing's
  Webmaster API with its API key.
- **Automated sitemap ping** — Google retired the sitemap ping endpoint; Bing
  accepts the sitemap via Webmaster Tools or `robots.txt`. No ping code exists.
- **Publishing of the seeded blog articles** — deliberately left as drafts for
  editorial review.
- **Verification tokens and GA4 ID** — must be entered by the site owner in
  Admin → SEO & Discovery (or the environment) after deployment.

## 8. Environment variables

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Canonical base URL for canonicals, sitemap, OG URLs and share links. Production: `https://celebora.com.ng` |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | Optional GA4 measurement ID |
| `GOOGLE_SITE_VERIFICATION` | Optional; alternative to the admin field |
| `BING_SITE_VERIFICATION` | Optional; alternative to the admin field |

No secret credentials are used by any SEO feature, and none belong in
`NEXT_PUBLIC_*` variables.
