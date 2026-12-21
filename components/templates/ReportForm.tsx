"use client";

import Link from "next/link";
import { useState } from "react";
import { submitReport } from "@/lib/actions/public";
import { usePwa } from "@/components/pwa/PwaProvider";
import { REPORT_REASONS } from "@/lib/reports";

const FIELD =
  "w-full rounded-2xl border border-[var(--t-line)] bg-[var(--t-surface)] px-4 py-3 text-sm text-[var(--t-ink)] outline-none transition placeholder:text-[var(--t-muted)]/60 focus:border-[var(--t-accent)]";
const LABEL = "mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--t-muted)]";

export function ReportForm({ slug }: { slug: string }) {
  const { online } = usePwa();
  const [reason, setReason] = useState("");
  const [detail, setDetail] = useState("");
  const [email, setEmail] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!reason) {
      setError("Please choose a reason for the report.");
      return;
    }
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setError("Sending a report needs an internet connection. Reconnect and try again.");
      return;
    }
    setBusy(true);
    const result = await submitReport({ slug, reason, detail, email, website: honeypot });
    setBusy(false);
    if (!result.ok) {
      setError(result.error || "Your report could not be sent. Please try again.");
      return;
    }
    setDone(true);
  }

  if (done) {
    return (
      <div className="text-center">
        <div className="t-accent-text mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-current">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12.5l4.2 4.2L19 7" />
          </svg>
        </div>
        <h2 className="t-display mt-4 font-[family-name:var(--t-display)] text-2xl text-[var(--t-ink)]">Report received</h2>
        <p className="mt-2 text-sm leading-relaxed text-[var(--t-muted)]">
          Thank you. Our team will review this website. If you left an email address, we will contact you if we need more details.
        </p>
        <Link
          href={`/w/${slug}`}
          className="mt-6 inline-flex rounded-full border border-[var(--t-line)] px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--t-ink)] transition hover:border-[var(--t-accent)]"
        >
          Back to the website
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4 text-left">
      {!online ? (
        <p role="status" className="rounded-2xl border border-[var(--t-line)] bg-[var(--t-bg)] px-4 py-2.5 text-sm text-[var(--t-ink)]">
          You&apos;re offline. Sending a report needs an internet connection.
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      <div>
        <label htmlFor="report-reason" className={LABEL}>
          Reason
        </label>
        <select id="report-reason" className={FIELD} value={reason} onChange={(e) => setReason(e.target.value)} required>
          <option value="">Choose a reason…</option>
          {REPORT_REASONS.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="report-detail" className={LABEL}>
          What should we know? <span className="normal-case tracking-normal text-[var(--t-muted)]/70">(optional)</span>
        </label>
        <textarea
          id="report-detail"
          className={`${FIELD} min-h-[104px] resize-y`}
          value={detail}
          onChange={(e) => setDetail(e.target.value)}
          maxLength={1000}
          placeholder="Tell us briefly what is wrong with this website."
        />
      </div>

      <div>
        <label htmlFor="report-email" className={LABEL}>
          Your email <span className="normal-case tracking-normal text-[var(--t-muted)]/70">(optional)</span>
        </label>
        <input
          id="report-email"
          type="email"
          className={FIELD}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          maxLength={160}
          autoComplete="email"
          placeholder="you@example.com"
        />
      </div>

      <div className="hidden" aria-hidden="true">
        <label htmlFor="report-website">Website</label>
        <input
          id="report-website"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>

      <button
        type="submit"
        disabled={busy || !online}
        className="mt-1 rounded-full bg-[var(--t-accent)] px-6 py-3 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--t-on-accent)] transition hover:opacity-90 disabled:opacity-60"
      >
        {busy ? "Sending…" : "Send report"}
      </button>
    </form>
  );
}
