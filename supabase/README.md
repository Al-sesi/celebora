# Celebora / Celebora — Supabase setup

The app talks to Supabase for auth, Postgres and private media storage.
Nothing is hardcoded: everything is driven by the env vars below.

## 1. Create the project

Create a project at https://supabase.com/dashboard (any region close to your users).

## 2. Apply the schema

Run these files in order, either by pasting each into **SQL Editor** or with
`supabase db push` / the Management API `POST /v1/projects/<ref>/database/query`:

1. `migrations/0001_schema.sql` — tables (`profiles`, `projects`, `project_events`, `albums`, `media`, `rsvps`, `activity_log`, `analytics_events`), indexes, triggers, profile creation
2. `migrations/0002_rls.sql` — row-level security (owners only touch their own rows)
3. `migrations/0003_storage.sql` — private `media` bucket + owner-folder policies
4. `migrations/0004_billing_admin.sql` — packages (Classic / Premium / Luxury seeded), transactions, discounts, templates catalogue, reports, custom domains, platform settings, email log, audit log, profile plan/role/suspension columns, `increment_discount_use` RPC
5. `migrations/0005_google_auth.sql` — Google sign-in support: `auth_provider` + `provider_account_id` columns on `profiles` and the updated `handle_new_user()` trigger that maps Google's `full_name`/`name` and `avatar_url`/`picture` into the profile
6. `migrations/0006_templates_expansion.sql` — expanded template library (design metadata, preview assets, categories, tiers)
7. `migrations/0007_package_copy_refresh.sql` — refreshed package copy shown on the pricing page
8. `migrations/0008_promotions.sql` — promotions, promotion prices and discount rules
9. `migrations/0009_seo_blog.sql` — blog posts, categories and SEO fields
10. `migrations/0010_blog_seed.sql` — initial blog articles
11. `migrations/0011_storage_limits.sql` — package storage allowances (Classic 5 GB, Premium 15 GB, Luxury 30 GB; 1 GB = 1,073,741,824 bytes), profile storage-warning dedupe columns, `storage_usage_for_owner(uuid)` / `storage_usage_by_owner()` usage RPCs (service_role only) and the `enforce_media_storage_quota` trigger on `storage.objects` that rejects uploads exceeding the owner's active package allowance (100 MB for accounts with no active package)
12. `migrations/0012_drafts_and_publishing.sql` — free editing + publish-time payment + 14-day draft expiration: `publish_state`, `expires_at`, `publish_requested_at` and reminder marker columns on `projects`; `projects_draft_expiry_guard` trigger (drafts expire exactly `draftRetentionDays` after creation, the deadline is immutable and only the service role can publish); `draft_retention_days()` / `draft_storage_limit_bytes()` helpers reading `platform_settings`; `enforce_media_storage_quota` updated to use the admin-configured temporary draft allowance (`draftStorageLimitMb`, default 100 MB); backfill for existing rows (published sites stay exempt)

All files are idempotent (`if not exists` / `drop … if exists`), so re-running them is safe.

Storage layout: the `media` bucket is private and every file is served through short-lived signed URLs. Owner uploads live under `<auth.uid()>/…`; guest contributions live under `<owner id>/guest/<project id>/…` and are inserted with `status = 'pending'` until the owner (or a moderator) approves them. Admin template preview uploads live under `templates/…`.

Storage limits are enforced in three layers: the upload routes (`/api/upload`, `/api/guest-upload`) check remaining space before accepting a file, the `enforce_media_storage_quota` trigger rejects any `storage.objects` insert/update that would push the owner's folder past their allowance (so direct-to-storage uploads cannot bypass the API), and the dashboard shows used/remaining storage from `storage_usage_for_owner`. The 80% / 95% warning thresholds send a `storage_warning` email once per threshold (`profiles.storage_warning_level`), reset when a package is granted or renewed.

## 3. Auth settings (Dashboard → Authentication → URL Configuration)

- **Site URL**: your production URL (e.g. `https://celebora.example.com`); use
  `http://localhost:3000` for local development.
- **Redirect URLs** (allow list):
  - `http://localhost:3000/auth/callback`
  - `https://<your-domain>/auth/callback`
- Email confirmation is on by default (recommended). The app handles:
  - signup confirmation → `/auth/callback?next=/dashboard`
  - password recovery → `/auth/callback?next=/reset-password`

## 4. Environment variables (`.env.local`)

```
NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon or publishable key>
SUPABASE_SERVICE_ROLE_KEY=<service_role or secret key>
AUTH_SECRET=<long random string>
NEXT_PUBLIC_SITE_URL=http://localhost:3000

# Paystack
PAYSTACK_SECRET_KEY=sk_test_...
PAYSTACK_WEBHOOK_SECRET=          # optional, defaults to PAYSTACK_SECRET_KEY
PAYSTACK_PUBLIC_KEY=              # optional

# Email (Resend)
RESEND_API_KEY=
EMAIL_FROM=

# Admin bootstrap
ADMIN_BOOTSTRAP_EMAILS=you@example.com

# Cron
CRON_SECRET=<long random string>

# Custom domains (optional)
VERCEL_API_TOKEN=
VERCEL_PROJECT_ID=
# VERCEL_TEAM_ID=
```

- `NEXT_PUBLIC_*` keys are found in Project Settings → API.
- `SUPABASE_SERVICE_ROLE_KEY` is used **server-side only** for guest and admin flows (public site reads, RSVP submission, guest uploads, signed media URLs, payment fulfilment, admin data). It bypasses RLS, so never expose it to the browser.
- `AUTH_SECRET` signs the access cookies for password-protected websites and gallery unlocks. If omitted, the service key is used as the signing secret.
- `NEXT_PUBLIC_SITE_URL` is used for share links, QR codes, auth redirects and the Paystack callback URL (`/payment/callback`).

## 5. Google sign-in (OAuth)

Google sign-in is an **additional** option alongside email/password registration, email verification, password reset and existing sessions. Nothing in the app code holds the Google Client ID or Client Secret — Supabase stores them on its side, so there are no new app env vars.

### 5.1 Google Cloud Console

1. Go to https://console.cloud.google.com and create (or select) a project.
2. **APIs & Services → OAuth consent screen**: choose External, fill in the app name, support email and developer contact. Add the `email` and `profile` scopes (they are requested by Supabase by default) and publish the app when you are ready for public users (while in Testing only listed test users can sign in).
3. **APIs & Services → Credentials → Create credentials → OAuth client ID → Web application**.
4. Under **Authorised JavaScript origins** add:
   - `https://<your-domain>` (your production app origin)
   - `http://localhost:3000` (local development)
5. Under **Authorised redirect URIs** add the **Supabase** callback (not the app callback):
   - `https://<project-ref>.supabase.co/auth/v1/callback`
   - The same Supabase URL is all that is needed for local + production; add a second Supabase project URL if you use separate staging/prod projects.
6. Click Create and copy the **Client ID** and **Client Secret**.

### 5.2 Supabase Dashboard

1. **Authentication → Providers → Google**: enable it, paste the Google **Client ID** and **Client Secret**, save. The secret stays in Supabase only.
2. **Authentication → URL Configuration**:
   - **Site URL**: your app's production URL (e.g. `https://your-domain`), or `http://localhost:3000` for local only.
   - **Redirect URLs** allow list:
     - `http://localhost:3000/auth/callback`
     - `https://<your-domain>/auth/callback`
   These are the app callback URLs the code passes to Supabase (`/auth/callback?next=…`). The Google redirect URI above points to Supabase; Supabase then redirects to `/auth/callback`.
3. **Account linking**: Supabase automatically links a Google identity to an existing account when the Google email is verified and matches the existing account's email, so an email/password user who chooses "Continue with Google" signs into the same user (same websites, payments and plan entitlements) rather than creating a duplicate. Keep email confirmation enabled and do not enable "Manual linking" unless you want users to link identities explicitly. If a provider identity conflicts (for example, a Google email matches an unconfirmed email account), the callback returns to `/login` with a clear message instead of creating a second account.
4. Run `migrations/0005_google_auth.sql` so new Google users get their name and profile picture populated by the database trigger; the `/auth/callback` route also fills any empty `full_name`/`avatar_url` fields from Google metadata (it never overwrites an existing name, picture, or linked provider, and existing `auth_provider`/`provider_account_id` values are preserved).

### 5.3 Flow

- `register` / `login` → **Continue with Google** → `signInWithGoogle` server action → Supabase `signInWithOAuth({ provider: "google", queryParams: { prompt: "select_account" } })` → Google account chooser → `https://<project-ref>.supabase.co/auth/v1/callback` → Supabase redirects to `/auth/callback?code=…&next=…`.
- `/auth/callback` exchanges the code for a cookie session, syncs the profile from Google metadata (full name, email, picture, provider account id) and redirects to `next` (default `/dashboard`).
- Cancelling the Google chooser or a provider failure returns to `/login?error=access_denied` or `/login?error=google` (or `?error=auth` for an invalid callback) with a friendly message; `next` is preserved.
- Signing out (`logout` action) clears the Supabase session and returns to `/`; users can sign back in with Google or email/password.

## 6. Paystack setup

1. Create an account at https://paystack.com and copy the **secret key** from Settings → API Keys & Webhooks (`sk_test_…` for testing, `sk_live_…` for production). It lives only in server env; card details are entered on Paystack's hosted checkout and never touch this app or its database.
2. In Settings → API Keys & Webhooks set the **Webhook URL** to `https://<your-domain>/api/paystack/webhook`. The handler verifies the `x-paystack-signature` HMAC-SHA512 against the secret key and rejects anything unsigned.
3. Paystack sends `charge.success` (and failures). The transaction is only fulfilled after the server independently calls Paystack's verify endpoint; fulfilment is idempotent, so webhook retries are safe.
4. In test mode use Paystack's test cards. Successful payments show on `/dashboard/billing` and `/payment/receipt/<reference>`.

## 7. Admin access

There is **no public admin registration route**. To create the first super admin either:

- set `ADMIN_BOOTSTRAP_EMAILS=you@example.com` (comma-separated) before the first visit to `/admin` — when no `super_admin` exists yet, that signed-in account is promoted and the promotion is written to the audit log; or
- run in SQL Editor:

```sql
update public.profiles
set role = 'super_admin'
where id = (select id from auth.users where email = 'you@example.com');
```

Afterwards, roles are managed at `/admin/users/[id]` by a super admin (super_admin, admin, moderator, support, user). Support ⊂ moderator ⊂ admin ⊂ super_admin; every admin page and server action re-checks the permission on the server.

## 8. Email (Resend)

Set `RESEND_API_KEY` (and optionally `EMAIL_FROM` or the sender in `/admin/settings`) to send welcome, payment, publishing, RSVP, guest upload, storage warning and package expiry emails. Without a key every send is recorded in `email_log` as `skipped` — never as delivered. The SMTP/API From domain must be verified with Resend.

## 9. Scheduled reminders

`GET /api/cron/reminders` with header `Authorization: Bearer ${CRON_SECRET}` runs daily (e.g. Vercel Cron `0 6 * * *`):

- marks active plans past `plan_expires_at` as `expired`;
- sends one `package_expiry` reminder per plan cycle to accounts expiring within 7 days, then stamps `plan_reminder_sent_at` (renewal resets it).

Without `CRON_SECRET` the route returns 503; with a wrong/missing header it returns 401.

`GET /api/cron/drafts` with the same header runs daily (`15 6 * * *` in `vercel.json`) and handles unpaid, unpublished drafts only — published and previously published websites are never selected:

- sends `draft_expiring_3d` and `draft_expiring_24h` reminders once each (markers `draft_reminder_3d_sent_at` / `draft_reminder_24h_sent_at`);
- permanently deletes expired drafts: removes the project's storage folders (`<owner>/<project>` and `<owner>/guest/<project>`), deletes the project row (cascade removes events, albums, media rows, RSVPs, analytics; transactions keep their record with `project_id` set to null), writes a `draft.expired_deleted` admin audit entry and sends `draft_expired`;
- removes orphaned UUID project folders left in `media` without a matching project row.

Cleanup is idempotent: if storage removal fails, the database row is kept so the next run retries. Because Vercel Hobby allows one cron fire per day, reminder delivery lands within roughly ±1 day of the 3-day / 24-hour marks.

## 10. Custom domains

- Customers connect a domain at `/dashboard/websites/[id]/domain` (Luxury package).
- Verification checks a TXT record at `_celebora-verify.<domain>` containing `celebora-verify=<token>` via real DNS lookups.
- To let the app actually attach the domain to hosting, set `VERCEL_API_TOKEN` and `VERCEL_PROJECT_ID` (optional `VERCEL_TEAM_ID`). The app then calls Vercel's Domains API, and only marks the domain **connected** (SSL active) when Vercel reports the domain's DNS as configured and not misconfigured.
- Without those env vars a verified domain stays **“Verified · not connected”** — the UI never claims a domain is live when it is not. Set the CNAME target shown to customers in `/admin/settings` (default `cname.vercel-dns.com`) to match your hosting.

## 11. What works only after these keys are in place

- Registration, login, email verification, password reset and sessions (`auth/callback` route + `/login`, `/register`, …).
- Dashboard, creation wizard, editor autosave, publishing and unpublishing.
- Uploads and all media rendering (signed URLs), guest photo contributions, album ZIP downloads.
- Public celebration sites at `/w/<slug>`, RSVPs, guest management, reports and analytics.
- Checkout, webhook fulfilment, receipts and entitlements (`PAYSTACK_SECRET_KEY`).
- Admin dashboard and RBAC (Supabase + a bootstrap super admin).
- Transactional email (`RESEND_API_KEY`); scheduled reminders (`CRON_SECRET`); live custom domains (`VERCEL_API_TOKEN`, `VERCEL_PROJECT_ID`).

Until then the marketing pages, template previews and QR generator still render, and API routes return their validation errors (401/400), but no data is persisted. Passwords for private sites/galleries are stored as scrypt hashes inside the project settings JSON; plain passwords are never returned from the server.

If you paste a Supabase personal access token, service key or any other secret into a chat, rotate it in the provider dashboard afterwards and update `.env.local` with the new value.
