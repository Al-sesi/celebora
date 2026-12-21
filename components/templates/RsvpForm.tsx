"use client";

import { useEffect, useState } from "react";
import { submitRsvp } from "@/lib/actions/public";
import { usePwa } from "@/components/pwa/PwaProvider";
import type { RsvpSettings } from "@/lib/types";

type Props = {
  slug?: string;
  mode: "preview" | "live";
  rsvp: RsvpSettings;
  note?: string;
};

const inputClass =
  "w-full rounded-xl border border-[var(--t-line)] bg-[var(--t-surface)] px-4 py-3 text-sm text-[var(--t-ink)] outline-none transition placeholder:text-[var(--t-muted)]/60 focus:border-[var(--t-accent)] focus:ring-2 focus:ring-[var(--t-accent)]/15";
const labelClass = "mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--t-muted)]";

export function RsvpForm({ slug, mode, rsvp, note }: Props) {
  const { online } = usePwa();
  const liveMode = mode === "live" && Boolean(slug);
  const storageKey = slug ? `celebora_rsvp_${slug}` : "";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [attending, setAttending] = useState<"yes" | "no" | "">("");
  const [partySize, setPartySize] = useState("1");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [error, setError] = useState("");
  const [returning, setReturning] = useState(false);
  const [updated, setUpdated] = useState(false);

  useEffect(() => {
    if (!storageKey) return;
    const timer = window.setTimeout(() => {
      try {
        const saved = window.localStorage.getItem(storageKey);
        if (saved) {
          const parsed = JSON.parse(saved) as { name?: string; attending?: boolean };
          if (parsed.name) setName(parsed.name);
          if (typeof parsed.attending === "boolean") setAttending(parsed.attending ? "yes" : "no");
          setReturning(true);
        }
      } catch {
        // ignore storage failures
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [storageKey]);

  if (!rsvp.enabled) return null;

  if (rsvp.closed) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-[var(--t-line)] bg-[var(--t-surface)] px-6 py-8 text-center sm:px-10">
        <p className="t-display font-[family-name:var(--t-display)] text-2xl text-[var(--t-ink)]">RSVP is now closed</p>
        <p className="mt-2 text-sm leading-relaxed text-[var(--t-muted)]">
          Thank you to everyone who responded. Please contact the host directly if you have any questions.
        </p>
      </div>
    );
  }

  const maxGuests = rsvp.allowPlusOnes ? Math.max(1, Math.min(20, rsvp.maxGuests || 1)) : 1;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();
    if (trimmedName.length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (rsvp.requireEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!attending) {
      setError("Please let us know whether you can attend.");
      return;
    }
    if (liveMode && typeof navigator !== "undefined" && !navigator.onLine) {
      setError("RSVP needs an internet connection. Your response has not been sent — reconnect and submit again.");
      return;
    }

    setStatus("submitting");

    if (mode === "preview" || !slug) {
      await new Promise((resolve) => setTimeout(resolve, 500));
      setStatus("success");
      setUpdated(false);
      return;
    }

    const result = await submitRsvp({
      slug,
      name: trimmedName,
      email: trimmedEmail || undefined,
      attending: attending === "yes",
      partySize: Number(partySize) || 1,
      message: message.trim() || undefined,
      website,
    });

    if (!result.ok) {
      setStatus("error");
      setError(result.error || "Your response could not be saved. Please try again.");
      return;
    }

    try {
      window.localStorage.setItem(
        storageKey,
        JSON.stringify({ name: trimmedName, attending: attending === "yes", at: Date.now() }),
      );
    } catch {
      // ignore storage failures
    }
    setUpdated(Boolean(result.updated));
    setStatus("success");
  }

  if (status === "success") {
    const yes = attending === "yes";
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-[var(--t-line)] bg-[var(--t-surface)] px-6 py-9 text-center shadow-[0_25px_60px_-40px_rgba(0,0,0,0.4)] sm:px-10">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--t-accent)] text-[var(--t-on-accent)]">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m5 12.5 4.5 4.5L19 7" />
          </svg>
        </div>
        <h3 className="t-display mt-4 font-[family-name:var(--t-display)] text-3xl text-[var(--t-ink)]">
          {yes ? "We can't wait to celebrate with you" : "Thank you for letting us know"}
        </h3>
        <p className="mt-3 text-sm leading-relaxed text-[var(--t-muted)]">
          {updated
            ? "Your response has been updated."
            : yes
              ? "Your RSVP has been received. We look forward to seeing you there."
              : "Your response has been received. You will be missed, and we appreciate you telling us."}
        </p>
        {yes && maxGuests > 1 && Number(partySize) > 1 && (
          <p className="mt-2 text-sm font-medium text-[var(--t-ink)]">
            Reserved for {partySize} guests in total.
          </p>
        )}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              setStatus("idle");
              setError("");
            }}
            className="rounded-full border border-[var(--t-line)] px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--t-ink)] transition hover:border-[var(--t-accent)]"
          >
            Change my response
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="mx-auto max-w-xl rounded-3xl border border-[var(--t-line)] bg-[var(--t-surface)] p-5 shadow-[0_25px_60px_-40px_rgba(0,0,0,0.4)] sm:p-8"
    >
      {note && <p className="mb-6 text-center text-sm leading-relaxed text-[var(--t-muted)]">{note}</p>}
      {returning && (
        <p className="mb-5 rounded-2xl bg-[var(--t-accent-soft)]/25 px-4 py-3 text-center text-xs font-medium text-[var(--t-ink)]">
          You have already responded from this device. Sending again will update your response.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className={labelClass} htmlFor="rsvp-name">
            Full name
          </label>
          <input
            id="rsvp-name"
            name="name"
            type="text"
            autoComplete="name"
            required
            maxLength={90}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            className={inputClass}
          />
        </div>
        <div className="sm:col-span-2">
          <label className={labelClass} htmlFor="rsvp-email">
            Email address {rsvp.requireEmail ? "" : "(optional)"}
          </label>
          <input
            id="rsvp-email"
            name="email"
            type="email"
            autoComplete="email"
            required={rsvp.requireEmail}
            maxLength={160}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className={inputClass}
          />
        </div>

        <fieldset className="sm:col-span-2">
          <legend className={labelClass}>Will you be attending?</legend>
          <div className="grid grid-cols-2 gap-3">
            <label
              className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                attending === "yes"
                  ? "border-[var(--t-accent)] bg-[var(--t-accent)] text-[var(--t-on-accent)]"
                  : "border-[var(--t-line)] bg-[var(--t-surface)] text-[var(--t-ink)] hover:border-[var(--t-accent)]"
              }`}
            >
              <input
                type="radio"
                name="attending"
                value="yes"
                checked={attending === "yes"}
                onChange={() => setAttending("yes")}
                className="sr-only"
              />
              Joyfully accepts
            </label>
            <label
              className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                attending === "no"
                  ? "border-[var(--t-accent)] bg-[var(--t-accent)] text-[var(--t-on-accent)]"
                  : "border-[var(--t-line)] bg-[var(--t-surface)] text-[var(--t-ink)] hover:border-[var(--t-accent)]"
              }`}
            >
              <input
                type="radio"
                name="attending"
                value="no"
                checked={attending === "no"}
                onChange={() => setAttending("no")}
                className="sr-only"
              />
              Regretfully declines
            </label>
          </div>
        </fieldset>

        {attending === "yes" && rsvp.allowPlusOnes && maxGuests > 1 && (
          <div className="sm:col-span-2">
            <label className={labelClass} htmlFor="rsvp-party">
              Number of guests attending (including you)
            </label>
            <select
              id="rsvp-party"
              name="partySize"
              value={partySize}
              onChange={(e) => setPartySize(e.target.value)}
              className={inputClass}
            >
              {Array.from({ length: maxGuests }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {n === 1 ? "Just me" : `Me + ${n - 1} guest${n - 2 === 0 ? "" : "s"}`}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="sm:col-span-2">
          <label className={labelClass} htmlFor="rsvp-message">
            Message to the host (optional)
          </label>
          <textarea
            id="rsvp-message"
            name="message"
            rows={3}
            maxLength={800}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Send a short note or wish"
            className={`${inputClass} resize-y`}
          />
        </div>
      </div>

      <div className="sr-only absolute -left-[9999px]" aria-hidden="true">
        <label htmlFor="rsvp-website">Leave this field empty</label>
        <input
          id="rsvp-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      {liveMode && !online && (
        <p role="status" className="mb-5 rounded-2xl border border-[var(--t-line)] bg-[var(--t-bg)] px-4 py-3 text-center text-xs font-medium leading-relaxed text-[var(--t-ink)]">
          You&apos;re offline. Sending an RSVP needs an internet connection — your response has not been sent.
        </p>
      )}

      {error && (
        <p role="alert" className="mt-4 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={status === "submitting" || (liveMode && !online)}
        className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--t-accent)] px-6 py-3.5 text-xs font-bold uppercase tracking-[0.18em] text-[var(--t-on-accent)] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {status === "submitting" ? "Sending response…" : "Send RSVP"}
      </button>
      <p className="mt-3 text-center text-[11px] text-[var(--t-muted)]">
        Your details are only shared with the host of this celebration.
      </p>
    </form>
  );
}
