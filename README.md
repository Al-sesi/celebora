# Celebora — celebration website platform

Next.js 16 (App Router, Cache Components) + Tailwind CSS v4 + Supabase + Paystack + Resend. Celebora lets a signed-in user build a celebration website (wedding, birthday, graduation, corporate event, and more) from a template, edit it visually, publish it at `/w/<slug>`, collect RSVPs, share a QR code, gather guest photos and read simple analytics. Paid packages are sold through Paystack, prices and features are managed dynamically from the admin dashboard, and every purchase is only fulfilled after server-side Paystack verification.

## What is in the app

| Area | Routes |
| --- | --- |
| Marketing site | `/`, `/templates`, `/templates/[slug]`, `/template-preview/[slug]`, `/occasions`, `/pricing` (live prices from the `packages` table) |
| Auth | `/register`, `/login`, `/forgot-password`, `/reset-password`, `/verify-email`, `/auth/callback` (Supabase cookie sessions; email/password + Google OAuth — see [`supabase/README.md`](supabase/README.md) §5) |
| Dashboard | `/dashboard`, `/dashboard/billing` (plan, usage, packages, checkout, history, receipts), `/dashboard/settings`, `/dashboard/help` |
| Creation wizard | `/create` (occasion → sub-occasion → details → template → plan → save draft or continue to editor) |
| Editor | `/dashboard/websites/[id]` (content, design, sections, events, gallery, privacy, publish), `.../preview` |
| Guests | `/dashboard/websites/[id]/guests` (stats, search, filter, CSV export, RSVP settings) |
| Sharing | `/dashboard/websites/[id]/share` (link, social shares, OG card, QR PNG/SVG, guest-upload link + QR) |
| Analytics | `/dashboard/websites/[id]/analytics` (visits, unique visitors, gallery views, RSVPs, downloads, guest uploads, 14-day chart) |
| Custom domain | `/dashboard/websites/[id]/domain` (enter → DNS verification → hosting connection; Luxury package) |
| Public site | `/w/[slug]` (published only; password gate, countdown, events timeline, RSVP, gallery, memories mode after the event), `/w/[slug]/upload`, `/w/[slug]/report` |
| Payments | `/api/paystack/webhook`, `/payment/callback`, `/payment/receipt/[reference]`, `lib/billing.ts` checkout server actions |
| Admin | `/admin` (overview), `/admin/users`, `/admin/users/[id]`, `/admin/websites`, `/admin/reports`, `/admin/templates`, `/admin/video-studio` (Celebora Video Studio — admin + super_admin), `/admin/packages`, `/admin/discounts`, `/admin/payments`, `/admin/storage`, `/admin/settings`, `/admin/audit` |
| API | `/api/upload`, `/api/download`, `/api/albums/[id]/download`, `/api/guest-upload`, `/api/track`, `/api/qr`, `/api/admin/payments/export`, `/api/admin/upload`, `/api/admin/video-studio` (list/create, `/[id]` read/delete, `/[id]/step` render step, `/[id]/media` signed preview/download), `/api/cron/reminders` |

## Getting started

```bash
npm install
cp .env.example .env.local   # then fill in the Supabase values
npm run dev
```

Open http://localhost:3000.

**Without Supabase credentials** the marketing pages, template previews and `/w/*` not-found state still render, but nothing stateful works: registration/login, the dashboard, project saving, the editor, uploads, RSVPs, guest uploads, analytics, billing and published sites all require Supabase. The app does not fall back to simulated auth or payment success.

**With Supabase credentials** follow [`supabase/README.md`](supabase/README.md): create a project, run the five SQL migrations in order, add the auth redirect URLs, put the keys in `.env.local`, and bootstrap a super admin. Google sign-in is configured in the Supabase Dashboard (Providers → Google) with Google Cloud OAuth credentials; no Google secret is stored in this repo or exposed to the browser.

## Environment variables

See `.env.example` for the full annotated list.

- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` — browser/user client.
- `SUPABASE_SERVICE_ROLE_KEY` (or `SUPABASE_SECRET_KEY`) — server only. Never expose it to the client.
- `AUTH_SECRET` — signs password-gate cookies and guest-upload tokens. Falls back to the service key if empty.
- `NEXT_PUBLIC_SITE_URL` — base URL for share links, QR codes, auth redirects and Paystack callback URLs.
- `PAYSTACK_SECRET_KEY`, `PAYSTACK_WEBHOOK_SECRET` (optional, defaults to the secret key) — server only. `PAYSTACK_PUBLIC_KEY` is optional metadata.
- `RESEND_API_KEY`, `EMAIL_FROM` — transactional email. Without a key, sends are logged as `skipped`, never `sent`.
- `ADMIN_BOOTSTRAP_EMAILS` — comma-separated emails promoted to `super_admin` when no super admin exists yet.
- `CRON_SECRET` — protects `GET /api/cron/reminders` (`Authorization: Bearer <secret>`).
- `VERCEL_API_TOKEN`, `VERCEL_PROJECT_ID`, `VERCEL_TEAM_ID` (optional) — real hosting integration for custom domains.
- `VIDEO_STUDIO_X264_PRESET` (optional, default `superfast`), `VIDEO_STUDIO_RENDER_WORKERS` / `VIDEO_STUDIO_RENDER_THREADS` (optional), `VIDEO_STUDIO_ASSETS_DIR` (optional, overrides `assets/ad`) — Celebora Video Studio render tuning. No third-party video, TTS or AI API keys are needed: the renderer uses the bundled `ffmpeg-static` binary and the narration, music, fonts and captures already in `assets/ad/`. `ffmpeg-static` is pinned to `5.2.0` (binary release b6.0, FFmpeg 6.0): the later `5.3.0` Linux binary is built without the `drawtext` filter the storyboard relies on, and the graph avoids `text_align` for the same reason.

## How the pieces fit

- `proxy.ts` — middleware that sends unauthenticated `/dashboard*`, `/create*` and `/admin*` requests to `/login?next=…` (skipped until Supabase env is configured).
- `lib/supabase/` — browser, server (cookie) and admin (service-role) clients.
- `lib/projects-server.ts`, `lib/public-site.ts`, `lib/actions/*` — server-side data access and server actions, all ownership-checked.
- `lib/packages.ts`, `lib/currencies.ts`, `lib/entitlements.ts` — catalogue types, pure discount maths, plan resolution and live entitlements. Prices live in the `packages` table only; nothing in the frontend hardcodes a price.
- `lib/paystack.ts`, `lib/paystack-signature.ts`, `lib/payments-server.ts`, `lib/actions/billing.ts` — Paystack initialisation, webhook signature check, verify-before-fulfil (idempotent), refunds, receipts and abandoned-checkout sweep. Card details are handled only by Paystack's hosted page and are never stored.
- `lib/admin.ts`, `lib/admin-permissions.ts`, `lib/admin-data.ts`, `lib/actions/admin-*.ts`, `app/admin/*`, `components/admin/*` — role-based admin (super_admin ⊃ admin ⊃ moderator ⊃ support), server-enforced permissions, audit log on every mutation including price changes, and confirmations on destructive actions.
- `lib/domains.ts`, `lib/actions/domains.ts` — hostname validation, TXT verification and hosting connection; a domain is shown as connected only when both are confirmed.
- `lib/video-studio/` + `assets/ad/` + `supabase/migrations/0013_ad_videos.sql` — Celebora Video Studio. `timeline.ts` turns the 8-scene storyboard (`assets/ad/script.json`) and live package prices into per-scene ffmpeg filter graphs; `render.ts` renders each scene clip and stream-copy-assembles the final MP4 (H.264 High + AAC, 1920×1080 / 1080×1920 / 1080×1080 at 25 fps); `jobs.ts` runs one bounded step per request (`POST /api/admin/video-studio/[id]/step`, driven by the studio UI): render the next scene to the private `marketing-videos` bucket, then assemble, upload to `ad-videos/<id>.mp4` and clean up the intermediate clips. Admins preview and download through short-lived signed URLs only; there is no public video URL.
- `lib/email.ts`, `lib/email-templates.ts`, `lib/platform.ts` — Resend delivery with per-template admin preferences and an `email_log`; `platform_settings` drives branding, pricing intro, currencies, notifications and hosting copy.
- `lib/templates.ts` + `components/templates/*` — ten data-driven template designs and the shared `TemplateSite` renderer (hero, countdown, events, RSVP, gallery, memories, custom sections). The same renderer powers the editor's live preview (`mode="preview"`) and the public site (`mode="live"`).
- `lib/sections.ts`, `lib/occasions.ts`, `lib/security.ts`, `lib/media.ts`, `lib/auth-utils.ts`, `lib/auth-profile.ts`, `lib/slug.ts`, `supabase/migrations/*` — occasion sections, scrypt hashing / HMAC tokens / rate limiting, upload validation, client image optimisation, auth helpers (safe redirects, Google profile/identifier extraction, callback error messages, best-effort post-OAuth profile sync), slug rules and the database schema with RLS (`0005_google_auth.sql` adds profile provider columns and a Google-aware signup trigger).

## Tests and checks

```bash
npm test            # vitest unit tests (pricing, discounts, entitlements, permissions, Paystack signature, domains, auth helpers)
npx tsc --noEmit    # TypeScript
npm run lint        # ESLint
npm run build       # production build
```
