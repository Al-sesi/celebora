import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Icon, type IconName } from "@/components/ui/Icon";
import { getOwnerProject, getOwnerSession, listOwnerProjectAnalytics } from "@/lib/projects-server";
import type { AnalyticsEvent } from "@/lib/types";

export const metadata = { title: "Analytics" };

export default function AnalyticsPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<AnalyticsFallback />}>
      <AnalyticsLoader params={params} />
    </Suspense>
  );
}

function dayKey(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

async function AnalyticsLoader({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const session = await getOwnerSession();
  if (!session) redirect(`/login?next=${encodeURIComponent(`/dashboard/websites/${id}/analytics`)}`);

  const project = await getOwnerProject(id);
  if (!project) redirect("/dashboard");

  const events = (await listOwnerProjectAnalytics(project.id)) as AnalyticsEvent[];

  const visits = events.filter((e) => e.event_type === "visit");
  const uniqueVisitors = new Set(visits.map((e) => e.visitor_hash).filter((h): h is string => Boolean(h))).size;
  const galleryViews = events.filter((e) => e.event_type === "gallery_view").length;
  const rsvpSubmissions = events.filter((e) => e.event_type === "rsvp_submitted").length;
  const downloads = events.filter((e) => e.event_type === "download").length;
  const guestUploads = events.filter((e) => e.event_type === "guest_upload").length;

  const cards: { label: string; value: number; hint: string; icon: IconName }[] = [
    { label: "Total visits", value: visits.length, hint: "Page opens on your live site", icon: "eye" },
    { label: "Unique visitors", value: uniqueVisitors, hint: "Distinct devices that visited", icon: "users" },
    { label: "Gallery views", value: galleryViews, hint: "Times the gallery was opened", icon: "camera" },
    { label: "RSVP submissions", value: rsvpSubmissions, hint: "Replies sent via your form", icon: "message" },
    { label: "Photo downloads", value: downloads, hint: "Individual and album downloads", icon: "download" },
    { label: "Guest contributions", value: guestUploads, hint: "Photos or videos sent by guests", icon: "upload" },
  ];

  const today = new Date();
  const days: { key: string; label: string; full: string; count: number }[] = [];
  for (let i = 13; i >= 0; i -= 1) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    days.push({
      key: dayKey(d),
      label: d.toLocaleDateString([], { day: "numeric" }),
      full: d.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" }),
      count: 0,
    });
  }
  const dayIndex = new Map(days.map((d, i) => [d.key, i]));
  for (const v of visits) {
    const parsed = new Date(v.created_at);
    if (Number.isNaN(parsed.getTime())) continue;
    const idx = dayIndex.get(dayKey(parsed));
    if (idx !== undefined) days[idx].count += 1;
  }
  const maxDay = Math.max(1, ...days.map((d) => d.count));
  const visits14 = days.reduce((sum, d) => sum + d.count, 0);

  const breakdown: { label: string; type: AnalyticsEvent["event_type"]; count: number }[] = [
    { label: "Site visits", type: "visit", count: visits.length },
    { label: "Gallery views", type: "gallery_view", count: galleryViews },
    { label: "RSVP submissions", type: "rsvp_submitted", count: rsvpSubmissions },
    { label: "Downloads", type: "download", count: downloads },
    { label: "Guest uploads", type: "guest_upload", count: guestUploads },
  ];
  const maxBreak = Math.max(1, ...breakdown.map((b) => b.count));
  const totalEvents = events.length;

  const title = project.content.title || project.title || "your website";

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link
            href={`/dashboard/websites/${project.id}`}
            className="inline-flex items-center gap-1.5 text-[0.8rem] font-medium text-muted transition hover:text-ink"
          >
            <Icon name="arrow-left" size={14} />
            Back to editor
          </Link>
          <h1 className="mt-2 font-display text-[1.85rem] leading-tight text-ink sm:text-[2.1rem]">Analytics</h1>
          <p className="mt-1 text-[0.88rem] text-muted">
            How guests are engaging with <span className="font-medium text-charcoal">{title}</span>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/dashboard/websites/${project.id}/guests`}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-4 py-2 text-[0.8rem] font-medium text-ink transition hover:border-ink"
          >
            <Icon name="users" size={14} />
            Guest list
          </Link>
          <Link
            href={`/dashboard/websites/${project.id}/share`}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-4 py-2 text-[0.8rem] font-medium text-ink transition hover:border-ink"
          >
            <Icon name="share" size={14} />
            Share
          </Link>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {cards.map((card) => (
          <div key={card.label} className="rounded-[1.25rem] border border-line bg-white p-4 shadow-[var(--shadow-soft)] sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[0.72rem] font-medium uppercase tracking-[0.12em] text-muted">{card.label}</span>
              <Icon name={card.icon} size={16} className="shrink-0 text-gold-deep" />
            </div>
            <p className="mt-2 font-display text-[2rem] leading-none text-ink">{card.value.toLocaleString()}</p>
            <p className="mt-1.5 text-[0.74rem] text-muted">{card.hint}</p>
          </div>
        ))}
      </div>

      {totalEvents === 0 ? (
        <div className="rounded-[1.25rem] border border-dashed border-line bg-cream/40 px-6 py-9 text-center">
          <Icon name="chart" size={22} className="mx-auto text-gold-deep" />
          <p className="mt-3 font-display text-[1.2rem] text-ink">No activity recorded yet</p>
          <p className="mx-auto mt-1 max-w-md text-[0.84rem] text-muted">
            Once your website is published and shared, visits, gallery views, RSVP replies, downloads and guest uploads are counted here automatically.
          </p>
          {project.status !== "published" ? (
            <Link
              href={`/dashboard/websites/${project.id}`}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[0.8rem] font-semibold text-ivory"
            >
              <Icon name="globe" size={14} />
              Open editor to publish
            </Link>
          ) : null}
        </div>
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
          <section className="rounded-[1.5rem] border border-line bg-white p-5 shadow-[var(--shadow-card)] sm:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-[1.25rem] text-ink">Visits over the last 14 days</h2>
              <span className="text-[0.78rem] text-muted">
                {visits14} visit{visits14 === 1 ? "" : "s"} in this period
              </span>
            </div>
            <div className="mt-5 flex h-[190px] items-end gap-1.5 sm:gap-2" role="img" aria-label={`Site visits per day for the last 14 days, ${visits14} total`}>
              {days.map((day) => {
                const height = day.count === 0 ? 0 : Math.max(6, Math.round((day.count / maxDay) * 100));
                return (
                  <div key={day.key} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
                    <span className="text-[0.62rem] font-medium text-charcoal/70">{day.count > 0 ? day.count : ""}</span>
                    <div className="flex w-full flex-1 items-end">
                      <div
                        title={`${day.full}: ${day.count} visit${day.count === 1 ? "" : "s"}`}
                        className="w-full rounded-t-[6px] bg-[linear-gradient(180deg,#d9be7f,#b08a47)]"
                        style={{ height: `${height}%`, minHeight: day.count > 0 ? "6px" : "2px", opacity: day.count > 0 ? 1 : 0.18 }}
                      />
                    </div>
                    <span className="text-[0.6rem] leading-none text-muted">{day.label}</span>
                  </div>
                );
              })}
            </div>
            <p className="mt-4 text-[0.74rem] text-muted">
              Bars show the number of times your live website was opened each day. Unique visitors are counted per device.
            </p>
          </section>

          <section className="rounded-[1.5rem] border border-line bg-white p-5 shadow-[var(--shadow-card)] sm:p-6">
            <h2 className="font-display text-[1.25rem] text-ink">Activity breakdown</h2>
            <div className="mt-4 flex flex-col gap-3.5">
              {breakdown.map((item) => (
                <div key={item.type}>
                  <div className="flex items-center justify-between gap-2 text-[0.8rem]">
                    <span className="font-medium text-charcoal">{item.label}</span>
                    <span className="text-muted">{item.count.toLocaleString()}</span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-cream">
                    <div
                      className="h-full rounded-full bg-[linear-gradient(90deg,#d9be7f,#b08a47)]"
                      style={{ width: `${Math.round((item.count / maxBreak) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-5 text-[0.74rem] leading-relaxed text-muted">
              Counts cover the most recent 5,000 activity records for this website. Data collection starts the moment the site is first published.
            </p>
          </section>
        </div>
      )}
    </div>
  );
}

function AnalyticsFallback() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-12 w-56 animate-pulse rounded-full bg-cream" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-[128px] animate-pulse rounded-[1.25rem] bg-cream" />
        ))}
      </div>
      <div className="h-[320px] animate-pulse rounded-[1.5rem] bg-cream" />
    </div>
  );
}
