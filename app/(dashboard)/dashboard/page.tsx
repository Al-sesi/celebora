import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Icon, type IconName } from "@/components/ui/Icon";
import { ProjectsBoard, type BoardProject } from "@/components/dashboard/ProjectsBoard";
import { getAccountPlanState } from "@/lib/entitlements";
import { getStorageUsage } from "@/lib/packages-server";
import { getOwnerSession, listOwnerActivity, listOwnerProjects } from "@/lib/projects-server";
import { signStoragePaths } from "@/lib/public-site";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCatalog } from "@/lib/template-catalog";
import { getTemplate } from "@/lib/templates";
import { formatEventDate, relativeTime } from "@/lib/format";
import { storageUsageSummary } from "@/lib/packages";
import type { ActivityEntry } from "@/lib/types";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return (
    <Suspense fallback={<OverviewFallback />}>
      <Overview />
    </Suspense>
  );
}

function isExternal(ref: string) {
  return /^https?:\/\//i.test(ref);
}

const ACTIVITY_META: Record<string, { icon: IconName; label: string }> = {
  created: { icon: "sparkle", label: "Created" },
  updated: { icon: "save", label: "Updated" },
  published: { icon: "globe", label: "Published" },
  unpublished: { icon: "eye-off", label: "Unpublished" },
  "link-updated": { icon: "link", label: "Web address updated" },
  duplicated: { icon: "copy", label: "Duplicated" },
  deleted: { icon: "trash", label: "Deleted" },
  "rsvp-updated": { icon: "users", label: "RSVP settings updated" },
};

async function Overview() {
  await connection();
  const [session, projects, activity, catalog] = await Promise.all([
    getOwnerSession(),
    listOwnerProjects(),
    listOwnerActivity(10),
    getCatalog({ includeInactive: true }),
  ]);

  const [planState, usage] = session
    ? await Promise.all([getAccountPlanState(session.profile, session.user.email), getStorageUsage(session.profile.id)])
    : [null, null];
  // eslint-disable-next-line react-hooks/purity
  const nowMs = Date.now();

  const firstName = (session?.profile.full_name || session?.user.email?.split("@")[0] || "there").trim().split(/\s+/)[0];

  const draftRefs = projects
    .map((p) => p.content.heroImage || p.settings.backgroundImage || "")
    .filter((ref) => ref && !isExternal(ref));
  const signed = await signStoragePaths(draftRefs);

  const board: BoardProject[] = projects.map((project) => {
    const ref = project.content.heroImage || project.settings.backgroundImage || "";
    const template = getTemplate(project.template_slug);
    const templateName = catalog.find((t) => t.slug === project.template_slug)?.name ?? template.name;
    const title =
      project.title ||
      (project.occasion_category === "weddings" && project.content.brideName && project.content.groomName
        ? `${project.content.brideName} & ${project.content.groomName}`
        : template.name);
    return {
      id: project.id,
      title,
      slug: project.slug,
      status: project.status,
      publishState: project.publish_state ?? null,
      publishedAt: project.published_at ?? null,
      expiresAt: project.expires_at ?? null,
      occasionName:
        project.occasion_slug === "custom"
          ? project.custom_occasion || "Custom Occasion"
          : project.occasion_slug
              .split("-")
              .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
              .join(" "),
      templateName,
      dateLabel: project.content.date ? formatEventDate(project.content.date) : null,
      updatedAt: project.updated_at,
      previewUrl: ref ? (isExternal(ref) ? ref : signed[ref] ?? null) : null,
    };
  });

  let rsvpCount: number | null = null;
  const publishedCount = projects.filter((p) => p.status === "published").length;
  const draftCount = projects.length - publishedCount;
  try {
    const supabase = await createSupabaseServerClient();
    const { count, error } = await supabase.from("rsvps").select("id", { count: "exact", head: true });
    if (!error) rsvpCount = count ?? 0;
  } catch {
    rsvpCount = null;
  }

  return (
    <div className="flex flex-col gap-9">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow text-gold-deep">
            <Icon name="sparkle" size={13} />
            Your studio
          </p>
          <h1 className="mt-3 font-display text-[2.1rem] leading-[1.08] text-ink sm:text-[2.6rem]">
            Welcome back, {firstName}.
          </h1>
          <p className="mt-2 text-[0.95rem] text-muted">
            Pick up where you left off, or start a new celebration website.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/dashboard/settings"
            className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-5 py-2.5 text-sm font-medium text-ink transition hover:border-ink"
          >
            <Icon name="user" size={15} />
            Account Settings
          </Link>
          <Link
            href="/create"
            className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-ivory shadow-[var(--shadow-soft)] transition hover:-translate-y-0.5 hover:bg-charcoal"
          >
            <Icon name="plus" size={15} />
            Create New
          </Link>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon="layers" label="Websites" value={String(projects.length)} tone="ink" />
        <StatCard icon="globe" label="Published" value={String(publishedCount)} tone="gold" />
        <StatCard icon="edit" label="Drafts" value={String(draftCount)} tone="blush" />
        <StatCard icon="users" label="Guest responses" value={rsvpCount === null ? "—" : String(rsvpCount)} tone="cream" />
      </div>

      {planState && usage ? <PlanStorageCard planState={planState} usage={usage} nowMs={nowMs} /> : null}

      <ProjectsBoard projects={board} serverNowMs={nowMs} />

      <section className="rounded-[1.75rem] border border-line bg-white/80 p-5 sm:p-7">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-[1.45rem] leading-tight text-ink">Recent Activity</h2>
            <p className="mt-1 text-[0.86rem] text-muted">The latest changes across your websites.</p>
          </div>
          <span className="grid h-10 w-10 place-items-center rounded-full bg-cream text-gold-deep">
            <Icon name="clock" size={17} />
          </span>
        </div>

        {activity.length === 0 ? (
          <p className="mt-6 rounded-2xl border border-dashed border-line px-4 py-8 text-center text-[0.88rem] text-muted">
            Activity will appear here as you build and publish your websites.
          </p>
        ) : (
          <ul className="mt-5 divide-y divide-line">
            {activity.map((entry) => (
              <ActivityRow key={entry.id} entry={entry} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function PlanStorageCard({
  planState,
  usage,
  nowMs,
}: {
  planState: Awaited<ReturnType<typeof getAccountPlanState>>;
  usage: Awaited<ReturnType<typeof getStorageUsage>>;
  nowMs: number;
}) {
  const { effective, entitlements } = planState;
  const storage = storageUsageSummary(usage.usedBytes, entitlements.storageLimitBytes);
  const barTone = storage.status === "full" || storage.status === "critical" ? "bg-red-500" : storage.status === "warning" ? "bg-gold" : "bg-ink";

  const expiresMs = entitlements.expiresAt ? new Date(entitlements.expiresAt).getTime() : null;
  const daysLeft = expiresMs !== null && Number.isFinite(expiresMs) ? Math.ceil((expiresMs - nowMs) / 86400000) : null;
  const expiryLabel = entitlements.expiresAt
    ? new Date(entitlements.expiresAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })
    : "";

  const statusLabel =
    effective.status === "active"
      ? "Active"
      : effective.status === "expired"
        ? "Expired"
        : effective.status === "cancelled"
          ? "Cancelled"
          : "Free draft";
  const statusClass =
    effective.status === "active"
      ? "bg-ink text-ivory"
      : effective.status === "expired" || effective.status === "cancelled"
        ? "bg-red-50 text-red-700"
        : "bg-cream text-gold-deep";

  return (
    <section className="grid gap-5 rounded-[1.75rem] border border-line bg-white/80 p-5 sm:p-7 lg:grid-cols-2">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="eyebrow text-gold-deep">Your package</p>
            <h2 className="mt-2 font-display text-[1.5rem] leading-tight text-ink">
              {effective.package?.name ?? "Free draft"}
            </h2>
          </div>
          <span className={`rounded-full px-3 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.14em] ${statusClass}`}>
            {statusLabel}
          </span>
        </div>
        <div className="mt-3 space-y-2 text-[0.86rem] leading-relaxed text-charcoal/85">
          {effective.status === "active" ? (
            <>
              <p>
                {expiryLabel ? <>Online until <strong className="font-medium text-ink">{expiryLabel}</strong>{daysLeft !== null ? ` · ${Math.max(0, daysLeft)} day${daysLeft === 1 ? "" : "s"} left` : ""}</> : "Your package is active."}
              </p>
              {daysLeft !== null && daysLeft <= 7 ? (
                <p className="rounded-2xl border border-gold/50 bg-blush-soft px-4 py-2.5 text-gold-deep">
                  Your package expires {daysLeft <= 0 ? "today" : `in ${daysLeft} day${daysLeft === 1 ? "" : "s"}`}. Renew to keep RSVP, guest uploads and downloads running.
                </p>
              ) : null}
            </>
          ) : effective.status === "expired" || effective.status === "cancelled" ? (
            <>
              <p>
                {effective.package?.name} package {effective.status === "expired" ? `expired${expiryLabel ? ` on ${expiryLabel}` : ""}` : "was cancelled"}.
              </p>
              <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-2.5 text-red-700">
                Your websites stay online and readable. RSVP, guest uploads and downloads are paused until you renew.
              </p>
            </>
          ) : (
            <p className="text-muted">Choose a package to publish your website and unlock RSVP, guest uploads and downloads.</p>
          )}
        </div>
        <Link
          href="/dashboard/billing"
          className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-4 py-2 text-[0.8rem] font-medium text-ink transition hover:border-ink"
        >
          <Icon name={effective.status === "active" ? "arrow-up" : "star"} size={14} />
          {effective.status === "active" ? "Renew or upgrade" : effective.status === "none" ? "View packages" : "Renew package"}
        </Link>
      </div>

      <div className="rounded-[1.4rem] border border-line bg-cream/30 p-5">
        <div className="flex items-center justify-between gap-3">
          <p className="eyebrow text-gold-deep">Storage</p>
          <span className="text-[0.74rem] text-muted">{storage.limitLabel} included</span>
        </div>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
          <p className="font-display text-[1.6rem] leading-none text-ink">{storage.usedLabel}</p>
          <p className="text-[0.78rem] text-muted">of {storage.limitLabel} used</p>
        </div>
        <div
          className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-cream"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={storage.percent}
          aria-label="Storage used"
        >
          <div className={`h-full rounded-full transition-all ${barTone}`} style={{ width: `${storage.percent}%` }} />
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[0.78rem] text-muted">
          <span>
            {storage.percent}% used · {usage.fileCount} file{usage.fileCount === 1 ? "" : "s"}
          </span>
          <span className="font-medium text-ink">{storage.remainingLabel} remaining</span>
        </div>
        {storage.status === "full" ? (
          <div className="mt-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-2.5 text-[0.78rem] text-red-700">
            <p>Your storage is full. Uploads are paused until you upgrade or remove a few files.</p>
            <Link href="/dashboard/billing" className="mt-1.5 inline-block font-semibold underline underline-offset-4 hover:no-underline">
              Upgrade for more storage
            </Link>
          </div>
        ) : storage.status === "critical" ? (
          <div className="mt-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-2.5 text-[0.78rem] text-red-700">
            <p>Your storage is almost full — only {storage.remainingLabel} left. Upgrade your package or remove a few files to keep uploading.</p>
            <Link href="/dashboard/billing" className="mt-1.5 inline-block font-semibold underline underline-offset-4 hover:no-underline">
              Upgrade for more storage
            </Link>
          </div>
        ) : storage.status === "warning" ? (
          <div className="mt-3 rounded-2xl border border-line bg-blush-soft px-4 py-2.5 text-[0.78rem] text-gold-deep">
            <p>You have used {storage.percent}% of your storage — {storage.remainingLabel} remaining. Consider upgrading or removing older files.</p>
            <Link href="/dashboard/billing" className="mt-1.5 inline-block font-semibold underline underline-offset-4 hover:no-underline">
              Upgrade for more storage
            </Link>
          </div>
        ) : null}
      </div>
    </section>
  );
}

function ActivityRow({ entry }: { entry: ActivityEntry }) {
  const meta = ACTIVITY_META[entry.action] ?? { icon: "refresh" as IconName, label: entry.action };
  return (
    <li className="flex items-start gap-3 py-3.5">
      <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-cream text-gold-deep">
        <Icon name={meta.icon} size={14} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[0.88rem] text-ink">
          <span className="font-medium">{meta.label}</span>
          {entry.detail ? <span className="text-charcoal/75"> — {entry.detail}</span> : null}
        </p>
      </div>
      <span className="shrink-0 text-[0.75rem] text-muted">{relativeTime(entry.created_at)}</span>
    </li>
  );
}

function StatCard({
  icon,
  label,
  value,
  tone,
}: {
  icon: IconName;
  label: string;
  value: string;
  tone: "ink" | "gold" | "blush" | "cream";
}) {
  const tones: Record<string, string> = {
    ink: "bg-ink text-ivory",
    gold: "bg-[linear-gradient(120deg,#f1e2c0,#e3cb92)] text-ink",
    blush: "bg-blush-soft text-ink",
    cream: "bg-cream text-ink",
  };
  return (
    <div className={`rounded-[1.4rem] border border-line/70 p-5 ${tones[tone]}`}>
      <div className="flex items-center justify-between">
        <span className="text-[0.7rem] font-semibold uppercase tracking-[0.16em] opacity-70">{label}</span>
        <Icon name={icon} size={16} className="opacity-70" />
      </div>
      <p className="mt-3 font-display text-[2rem] leading-none">{value}</p>
    </div>
  );
}

function OverviewFallback() {
  return (
    <div className="flex flex-col gap-8">
      <div>
        <div className="h-4 w-28 animate-pulse rounded-full bg-cream" />
        <div className="mt-4 h-10 w-72 max-w-full animate-pulse rounded-full bg-cream" />
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-[112px] animate-pulse rounded-[1.4rem] bg-cream" />
        ))}
      </div>
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-[320px] animate-pulse rounded-[1.5rem] bg-cream" />
        ))}
      </div>
    </div>
  );
}
