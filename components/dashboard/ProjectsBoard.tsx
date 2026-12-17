"use client";

import { useMemo, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { DraftExpiryNotice, useMonotonicNow } from "@/components/ui/DraftExpiry";
import { PublishPaywall } from "@/components/editor/PublishPaywall";
import { relativeTime } from "@/lib/format";
import {
  deleteProject,
  duplicateProject,
  publishProject,
  unpublishProject,
  type PublishPackageOption,
} from "@/lib/actions/projects";
import { PUBLISH_STATE_LABELS, draftRemaining, isExpiryExempt, projectDisplayState } from "@/lib/drafts";

export type BoardProject = {
  id: string;
  title: string;
  slug: string | null;
  status: "draft" | "published";
  publishState: string | null;
  publishedAt: string | null;
  expiresAt: string | null;
  occasionName: string;
  templateName: string;
  dateLabel: string | null;
  updatedAt: string;
  previewUrl: string | null;
};

type Filter = "all" | "draft" | "published";

export function ProjectsBoard({ projects, serverNowMs }: { projects: BoardProject[]; serverNowMs: number }) {
  const router = useRouter();
  const nowMs = useMonotonicNow(serverNowMs);
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [paywall, setPaywall] = useState<{ project: BoardProject; pkg: PublishPackageOption } | null>(null);
  const [, startTransition] = useTransition();

  const counts = useMemo(
    () => ({
      all: projects.length,
      draft: projects.filter((p) => p.status === "draft").length,
      published: projects.filter((p) => p.status === "published").length,
    }),
    [projects],
  );

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (filter !== "all" && p.status !== filter) return false;
      if (!q) return true;
      return `${p.title} ${p.occasionName} ${p.templateName} ${p.slug ?? ""}`.toLowerCase().includes(q);
    });
  }, [projects, filter, search]);

  function refresh() {
    startTransition(() => router.refresh());
  }

  async function run(id: string, action: () => Promise<{ ok: boolean; error?: string }>) {
    setError("");
    setBusyId(id);
    const result = await action();
    setBusyId(null);
    if (!result.ok) {
      setError(result.error || "Something went wrong. Please try again.");
      return;
    }
    refresh();
  }

  function handleDelete(project: BoardProject) {
    const confirmed = window.confirm(
      `Delete "${project.title}"? This removes the website, its photos, events and guest responses permanently.`,
    );
    if (!confirmed) return;
    void run(project.id, () => deleteProject({ id: project.id }));
  }

  async function attemptPublish(project: BoardProject) {
    setError("");
    setBusyId(project.id);
    const result = await publishProject({ id: project.id });
    setBusyId(null);
    if (result.ok) {
      refresh();
      return;
    }
    if (result.code === "payment_required" && result.requiredPackage) {
      setPaywall({ project, pkg: result.requiredPackage });
      return;
    }
    setError(result.error || "Something went wrong. Please try again.");
  }

  const expiringSoon = useMemo(
    () =>
      projects.filter((p) => {
        if (isExpiryExempt({ status: p.status, published_at: p.publishedAt }) || !p.expiresAt) return false;
        const remaining = draftRemaining(p.expiresAt, nowMs);
        return Boolean(remaining && remaining.msLeft <= 3 * 24 * 60 * 60 * 1000);
      }),
    [projects, nowMs],
  );

  const tabs: { key: Filter; label: string }[] = [
    { key: "all", label: `All (${counts.all})` },
    { key: "draft", label: `Drafts (${counts.draft})` },
    { key: "published", label: `Published (${counts.published})` },
  ];

  return (
    <section id="websites" className="scroll-mt-24">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-[1.6rem] leading-tight text-ink sm:text-[1.85rem]">My Websites</h2>
          <p className="mt-1 text-[0.9rem] text-muted">Every celebration you are building, in one place.</p>
        </div>
        <Link
          href="/create"
          className="inline-flex items-center justify-center gap-2 rounded-full bg-[linear-gradient(100deg,#d9be7f,#c3a05b_45%,#9d7a38)] px-5 py-2.5 text-sm font-medium text-ink shadow-[var(--shadow-gold)] transition hover:-translate-y-0.5 hover:brightness-[1.04]"
        >
          <Icon name="plus" size={16} />
          Create New
        </Link>
      </div>

      {projects.length > 0 ? (
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter websites">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={filter === tab.key}
                onClick={() => setFilter(tab.key)}
                className={`rounded-full border px-4 py-2 text-[0.8rem] transition ${
                  filter === tab.key
                    ? "border-transparent bg-ink text-ivory"
                    : "border-line bg-white text-charcoal/80 hover:border-gold/50"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <label className="relative block sm:w-64">
            <span className="sr-only">Search websites</span>
            <Icon name="search" size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search websites"
              className="w-full rounded-full border border-line bg-white py-2.5 pl-9 pr-4 text-[0.85rem] text-ink outline-none transition focus:border-gold"
            />
          </label>
        </div>
      ) : null}

      {expiringSoon.length > 0 ? (
        <div
          role="status"
          className="mt-5 flex items-start gap-2.5 rounded-2xl border border-gold/50 bg-champagne/30 px-4 py-3 text-[0.84rem] leading-relaxed text-charcoal"
        >
          <Icon name="clock" size={15} className="mt-0.5 shrink-0 text-gold-deep" />
          <p>
            <span className="font-semibold">
              {expiringSoon.length === 1 ? "1 draft expires within 3 days:" : `${expiringSoon.length} drafts expire within 3 days:`}
            </span>{" "}
            {expiringSoon
              .map((p) => `${p.title} (${(draftRemaining(p.expiresAt, nowMs)?.shortLabel ?? "").toLowerCase()})`)
              .join(", ")}
            . Unpublished drafts are permanently deleted 14 days after they were created.
          </p>
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="mt-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-[0.85rem] text-red-700">
          {error}
        </p>
      ) : null}

      {projects.length === 0 ? (
        <div className="mt-6 rounded-[1.75rem] border border-dashed border-line bg-white/70 px-6 py-14 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-cream text-gold-deep">
            <Icon name="sparkle" size={22} />
          </span>
          <h3 className="mt-5 font-display text-[1.5rem] text-ink">Start your first celebration website</h3>
          <p className="mx-auto mt-2 max-w-md text-[0.92rem] leading-relaxed text-muted">
            Choose an occasion, pick a design and add your details. You can publish whenever you are ready.
          </p>
          <Link
            href="/create"
            className="mt-7 inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-medium text-ivory shadow-[var(--shadow-soft)] transition hover:-translate-y-0.5 hover:bg-charcoal"
          >
            Create New
            <Icon name="arrow-right" size={16} />
          </Link>
        </div>
      ) : visible.length === 0 ? (
        <p className="mt-8 rounded-2xl border border-line bg-white/70 px-5 py-8 text-center text-[0.9rem] text-muted">
          No websites match this view.
        </p>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((project) => {
            const busy = busyId === project.id;
            const displayState = projectDisplayState({
              status: project.status,
              published_at: project.publishedAt,
              publish_state: project.publishState,
            });
            return (
              <article
                key={project.id}
                className="group flex flex-col overflow-hidden rounded-[1.5rem] border border-line bg-white shadow-[var(--shadow-soft)] transition duration-400 ease-[var(--ease-lux)] hover:-translate-y-0.5 hover:shadow-[var(--shadow-card)]"
              >
                <Link href={`/dashboard/websites/${project.id}`} className="relative block aspect-[16/10] overflow-hidden bg-cream">
                  {project.previewUrl ? (
                    <Image
                      src={project.previewUrl}
                      alt=""
                      fill
                      sizes="(max-width: 768px) 100vw, 50vw"
                      className="object-cover transition duration-700 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_30%_20%,#f4e6c8,#e7d3ad_45%,#cbb18a)] font-display text-[2.4rem] text-white/90">
                      {project.title.slice(0, 1).toUpperCase() || "C"}
                    </span>
                  )}
                  <span
                    className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.14em] shadow-[var(--shadow-soft)] ${
                      displayState === "published"
                        ? "bg-ink text-ivory"
                        : displayState === "paid"
                          ? "bg-[linear-gradient(100deg,#d9be7f,#c3a05b_45%,#9d7a38)] text-ink"
                          : "bg-ivory text-gold-deep"
                    }`}
                  >
                    {PUBLISH_STATE_LABELS[displayState]}
                  </span>
                </Link>

                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate font-display text-[1.2rem] leading-tight text-ink">{project.title}</h3>
                      <p className="mt-1 truncate text-[0.75rem] uppercase tracking-[0.12em] text-gold-deep">
                        {project.occasionName} · {project.templateName}
                      </p>
                    </div>
                  </div>
                  <p className="mt-2.5 text-[0.8rem] text-muted">
                    {project.dateLabel ? `${project.dateLabel} · ` : ""}Updated {relativeTime(project.updatedAt)}
                  </p>

                  {project.status === "published" && project.slug ? (
                    <p className="mt-1.5 truncate text-[0.78rem] text-charcoal/70">
                      <Link href={`/w/${project.slug}`} target="_blank" className="underline-offset-4 hover:underline">
                        /w/{project.slug}
                      </Link>
                    </p>
                  ) : null}

                  {displayState !== "published" && project.expiresAt ? (
                    <div className="mt-2">
                      <DraftExpiryNotice expiresAt={project.expiresAt} serverNowMs={serverNowMs} compact />
                    </div>
                  ) : null}

                  <div className="mt-4 flex items-center gap-2 border-t border-line pt-4">
                    <Link
                      href={`/dashboard/websites/${project.id}`}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-ink px-3 py-2 text-[0.78rem] font-medium text-ivory transition hover:bg-charcoal"
                    >
                      <Icon name="edit" size={14} />
                      Edit
                    </Link>
                    <Link
                      href={`/dashboard/websites/${project.id}/preview`}
                      className="inline-flex items-center justify-center gap-1.5 rounded-full border border-line px-3 py-2 text-[0.78rem] font-medium text-ink transition hover:border-ink"
                      title="Preview website"
                    >
                      <Icon name="eye" size={14} />
                      Preview
                    </Link>
                    <IconAction
                      label={project.status === "published" ? "Unpublish" : "Publish"}
                      icon={project.status === "published" ? "eye-off" : "globe"}
                      disabled={busy}
                      onClick={() =>
                        project.status === "published"
                          ? void run(project.id, () => unpublishProject({ id: project.id }))
                          : void attemptPublish(project)
                      }
                    />
                    <IconAction
                      label="Duplicate"
                      icon="copy"
                      disabled={busy}
                      onClick={() => void run(project.id, () => duplicateProject({ id: project.id }))}
                    />
                    <IconAction label="Delete" icon="trash" danger disabled={busy} onClick={() => handleDelete(project)} />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {paywall ? (
        <PublishPaywall
          pkg={paywall.pkg}
          projectId={paywall.project.id}
          serverNowMs={serverNowMs}
          onClose={() => setPaywall(null)}
          onPaid={async () => {
            const project = paywall.project;
            setPaywall(null);
            await attemptPublish(project);
          }}
        />
      ) : null}
    </section>
  );
}

function IconAction({
  label,
  icon,
  onClick,
  disabled,
  danger,
}: {
  label: string;
  icon: "eye-off" | "globe" | "copy" | "trash";
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border transition disabled:opacity-40 ${
        danger
          ? "border-line text-muted hover:border-red-300 hover:bg-red-50 hover:text-red-700"
          : "border-line text-muted hover:border-ink hover:text-ink"
      }`}
    >
      <Icon name={icon} size={14} />
    </button>
  );
}
