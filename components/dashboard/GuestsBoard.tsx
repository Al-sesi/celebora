"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { Field, inputClass, Notice, Panel, Toggle } from "@/components/editor/ui";
import { saveRsvpSettings } from "@/lib/actions/media";
import type { Rsvp, RsvpSettings } from "@/lib/types";

type FilterKey = "all" | "yes" | "no" | "pending";

export function GuestsBoard({
  projectId,
  projectTitle,
  rsvps,
  rsvpSettings,
}: {
  projectId: string;
  projectTitle: string;
  rsvps: Rsvp[];
  rsvpSettings: RsvpSettings;
}) {
  const router = useRouter();
  const [filter, setFilter] = useState<FilterKey>("all");
  const [query, setQuery] = useState("");
  const [form, setForm] = useState<RsvpSettings>(rsvpSettings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsError, setSettingsError] = useState("");
  const [settingsNotice, setSettingsNotice] = useState("");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const stats = useMemo(() => {
    const attending = rsvps.filter((r) => r.attending === true);
    const declined = rsvps.filter((r) => r.attending === false);
    const pending = rsvps.filter((r) => r.attending === null || r.attending === undefined);
    const expected = attending.reduce((sum, r) => sum + (Number(r.party_size) || 1), 0);
    return {
      total: rsvps.length,
      attending: attending.length,
      declined: declined.length,
      pending: pending.length,
      expected,
    };
  }, [rsvps]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rsvps.filter((r) => {
      if (filter === "yes" && r.attending !== true) return false;
      if (filter === "no" && r.attending !== false) return false;
      if (filter === "pending" && (r.attending === true || r.attending === false)) return false;
      if (!q) return true;
      return (
        r.guest_name.toLowerCase().includes(q) ||
        (r.email ?? "").toLowerCase().includes(q) ||
        (r.message ?? "").toLowerCase().includes(q)
      );
    });
  }, [rsvps, filter, query]);

  const filterChips: { key: FilterKey; label: string; count: number }[] = [
    { key: "all", label: "All", count: stats.total },
    { key: "yes", label: "Attending", count: stats.attending },
    { key: "no", label: "Declined", count: stats.declined },
    { key: "pending", label: "Pending", count: stats.pending },
  ];

  async function persistSettings() {
    setSavingSettings(true);
    setSettingsError("");
    setSettingsNotice("");
    const result = await saveRsvpSettings({
      projectId,
      rsvp: {
        enabled: form.enabled,
        requireEmail: form.requireEmail,
        allowPlusOnes: form.allowPlusOnes,
        maxGuests: Math.min(20, Math.max(1, Number(form.maxGuests) || 1)),
        closed: form.closed,
      },
    });
    setSavingSettings(false);
    if (!result.ok) {
      setSettingsError(result.error || "RSVP settings could not be saved. Please try again.");
      return;
    }
    setSettingsNotice("RSVP settings saved.");
    router.refresh();
  }

  function exportCsv() {
    const rows: string[][] = [["Guest name", "Email", "Attendance", "Party size", "Message", "Responded at"]];
    for (const r of filtered) {
      rows.push([
        r.guest_name,
        r.email ?? "",
        r.attending === true ? "Attending" : r.attending === false ? "Declined" : "Pending",
        String(r.party_size ?? 1),
        r.message ?? "",
        new Date(r.created_at).toLocaleString(),
      ]);
    }
    const csv =
      "\uFEFF" +
      rows
        .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
        .join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const safeTitle = projectTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "website";
    link.href = url;
    link.download = `${safeTitle}-guest-list.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  const statCards: { label: string; value: number; hint: string; icon: "users" | "check" | "close" | "clock" | "calendar" }[] = [
    { label: "Total responses", value: stats.total, hint: "All RSVP replies", icon: "users" },
    { label: "Confirmed", value: stats.attending, hint: "Attending replies", icon: "check" },
    { label: "Declined", value: stats.declined, hint: "Cannot attend", icon: "close" },
    { label: "Pending", value: stats.pending, hint: "Awaiting a reply", icon: "clock" },
    { label: "Expected attendees", value: stats.expected, hint: "Including plus-ones", icon: "calendar" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href={`/dashboard/websites/${projectId}`} className="inline-flex items-center gap-1.5 text-[0.8rem] font-medium text-muted transition hover:text-ink">
            <Icon name="arrow-left" size={14} />
            Back to editor
          </Link>
          <h1 className="mt-2 font-display text-[1.85rem] leading-tight text-ink sm:text-[2.1rem]">Guest list</h1>
          <p className="mt-1 text-[0.88rem] text-muted">
            RSVP responses for <span className="font-medium text-charcoal">{projectTitle || "your website"}</span>.
          </p>
        </div>
        <Link
          href={`/dashboard/websites/${projectId}/share`}
          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-4 py-2 text-[0.8rem] font-medium text-ink transition hover:border-ink"
        >
          <Icon name="share" size={14} />
          Share website
        </Link>
      </header>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {statCards.map((card) => (
          <div key={card.label} className="rounded-[1.25rem] border border-line bg-white p-4 shadow-[var(--shadow-soft)]">
            <div className="flex items-center justify-between">
              <span className="text-[0.72rem] font-medium uppercase tracking-[0.12em] text-muted">{card.label}</span>
              <Icon name={card.icon} size={15} className="text-gold-deep" />
            </div>
            <p className="mt-2 font-display text-[1.9rem] leading-none text-ink">{card.value}</p>
            <p className="mt-1.5 text-[0.72rem] text-muted">{card.hint}</p>
          </div>
        ))}
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Panel title="Responses" description="Search, filter and export your guest list.">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[180px] flex-1">
                <Icon name="search" size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search name, email or message"
                  className={`${inputClass} pl-9`}
                  aria-label="Search responses"
                />
              </div>
              <button
                type="button"
                onClick={exportCsv}
                disabled={filtered.length === 0}
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-4 py-2.5 text-[0.8rem] font-medium text-ink transition hover:border-ink disabled:opacity-50"
              >
                <Icon name="download" size={14} />
                Export CSV
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {filterChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => setFilter(chip.key)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[0.78rem] font-medium transition ${
                    filter === chip.key
                      ? "bg-ink text-ivory"
                      : "border border-line bg-white text-charcoal/80 hover:border-gold/60 hover:text-ink"
                  }`}
                >
                  {chip.label}
                  <span className={`text-[0.7rem] ${filter === chip.key ? "text-ivory/70" : "text-muted"}`}>{chip.count}</span>
                </button>
              ))}
            </div>

            {filtered.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-line bg-cream/40 px-6 py-10 text-center">
            <Icon name="users" size={22} className="mx-auto text-gold-deep" />
                <p className="mt-3 font-display text-[1.15rem] text-ink">
                  {rsvps.length === 0 ? "No responses yet" : "No responses match these filters"}
                </p>
                <p className="mx-auto mt-1 max-w-sm text-[0.82rem] text-muted">
                  {rsvps.length === 0
                    ? "Replies sent through your website's RSVP form will appear here as they arrive."
                    : "Try a different filter or clear your search."}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-line/70">
                {filtered.map((r) => {
                  const isOpen = Boolean(expanded[r.id]);
                  const hasMessage = Boolean(r.message && r.message.trim());
                  return (
                    <li key={r.id} className="py-3.5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate text-[0.92rem] font-semibold text-ink">{r.guest_name}</p>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[0.66rem] font-semibold uppercase tracking-[0.1em] ${
                                r.attending === true
                                  ? "bg-[#e6efe0] text-[#3f6b41]"
                                  : r.attending === false
                                    ? "bg-[#f6e4e0] text-[#9a4a3a]"
                                    : "bg-cream text-gold-deep"
                              }`}
                            >
                              {r.attending === true ? "Attending" : r.attending === false ? "Declined" : "Pending"}
                            </span>
                            {r.attending === true && (Number(r.party_size) || 1) > 1 ? (
                              <span className="rounded-full bg-cream px-2 py-0.5 text-[0.66rem] font-medium text-charcoal/80">
                                Party of {r.party_size}
                              </span>
                            ) : null}
                          </div>
                          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.78rem] text-muted">
                            {r.email ? (
                              <a href={`mailto:${r.email}`} className="underline-offset-4 hover:text-ink hover:underline">
                                {r.email}
                              </a>
                            ) : (
                              <span>No email provided</span>
                            )}
                            <span>{new Date(r.created_at).toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" })}</span>
                          </p>
                          {hasMessage ? (
                            <div className="mt-2">
                              <p className={`text-[0.84rem] leading-relaxed text-charcoal/85 ${isOpen ? "" : "line-clamp-2"}`}>
                                “{r.message}”
                              </p>
                              {r.message && r.message.length > 110 ? (
                                <button
                                  type="button"
                                  onClick={() => setExpanded((prev) => ({ ...prev, [r.id]: !prev[r.id] }))}
                                  className="mt-1 text-[0.74rem] font-medium text-gold-deep underline-offset-4 hover:underline"
                                >
                                  {isOpen ? "Show less" : "Read full message"}
                                </button>
                              ) : null}
                            </div>
                          ) : null}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </Panel>

        <div className="flex flex-col gap-4">
          <Panel title="RSVP settings" description="Control how guests can reply on your website.">
            <div className="flex flex-col gap-3.5">
              <Toggle
                checked={form.enabled}
                onChange={(next) => setForm((prev) => ({ ...prev, enabled: next }))}
                label="RSVP form enabled"
                hint="Show the RSVP section on your website."
              />
              <Toggle
                checked={form.closed}
                onChange={(next) => setForm((prev) => ({ ...prev, closed: next }))}
                label="Close RSVPs"
                hint="Stop accepting new responses. Existing replies stay visible here."
              />
              <Toggle
                checked={form.requireEmail}
                onChange={(next) => setForm((prev) => ({ ...prev, requireEmail: next }))}
                label="Require email address"
                hint="Guests must enter an email before replying."
              />
              <Toggle
                checked={form.allowPlusOnes}
                onChange={(next) => setForm((prev) => ({ ...prev, allowPlusOnes: next }))}
                label="Allow accompanying guests"
                hint="Let attending guests reserve spots for plus-ones."
              />
              {form.allowPlusOnes ? (
                <Field label="Maximum guests per reply" hint="Includes the guest themselves (1–20).">
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={form.maxGuests}
                    onChange={(e) => setForm((prev) => ({ ...prev, maxGuests: Number(e.target.value) }))}
                    className={inputClass}
                  />
                </Field>
              ) : null}
              {settingsError ? <Notice ok={false} text={settingsError} /> : null}
              {settingsNotice ? <Notice ok text={settingsNotice} /> : null}
              <button
                type="button"
                onClick={persistSettings}
                disabled={savingSettings}
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-[0.82rem] font-semibold text-ivory transition hover:bg-charcoal disabled:opacity-60"
              >
                {savingSettings ? "Saving…" : "Save RSVP settings"}
              </button>
            </div>
          </Panel>

          <div className="rounded-[1.25rem] border border-line bg-cream/50 p-4 text-[0.78rem] leading-relaxed text-charcoal/80">
            <p className="inline-flex items-center gap-1.5 font-semibold text-ink">
              <Icon name="shield" size={14} className="text-gold-deep" />
              Guest privacy
            </p>
            <p className="mt-1.5">
              Responses are visible only to you while signed in. Guest names, emails and messages are never shown publicly on your website.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function GuestsFallback() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-12 w-56 animate-pulse rounded-full bg-cream" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="h-[118px] animate-pulse rounded-[1.25rem] bg-cream" />
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="h-[360px] animate-pulse rounded-[1.5rem] bg-cream" />
        <div className="h-[360px] animate-pulse rounded-[1.5rem] bg-cream" />
      </div>
    </div>
  );
}
