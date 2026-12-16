"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { unlockGallery, unlockSite } from "@/lib/actions/public";

export function PasswordForm({
  slug,
  scope,
  submitLabel = "Enter",
}: {
  slug: string;
  scope: "site" | "gallery";
  submitLabel?: string;
}) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!password) {
      setError("Please enter the password.");
      return;
    }
    setBusy(true);
    setError("");
    const result = scope === "site" ? await unlockSite({ slug, password }) : await unlockGallery({ slug, password });
    if (!result.ok) {
      setBusy(false);
      setError(result.error || "That password is not correct.");
      return;
    }
    setPassword("");
    router.refresh();
    setBusy(false);
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto w-full max-w-sm">
      <label htmlFor={`pw-${scope}`} className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--t-muted)]">
        Password
      </label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          id={`pw-${scope}`}
          type="password"
          autoComplete="off"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter the password"
          className="w-full rounded-full border border-[var(--t-line)] bg-[var(--t-surface)] px-5 py-3 text-sm text-[var(--t-ink)] outline-none transition placeholder:text-[var(--t-muted)]/60 focus:border-[var(--t-accent)]"
        />
        <button
          type="submit"
          disabled={busy}
          className="shrink-0 rounded-full bg-[var(--t-accent)] px-6 py-3 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--t-on-accent)] transition hover:opacity-90 disabled:opacity-60"
        >
          {busy ? "Checking…" : submitLabel}
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-3 text-center text-sm text-red-600">
          {error}
        </p>
      )}
    </form>
  );
}

export function GalleryLockForm({ slug }: { slug: string }) {
  return (
    <div className="mx-auto max-w-md rounded-3xl border border-[var(--t-line)] bg-[var(--t-surface)] px-6 py-9 text-center sm:px-10">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--t-accent)]/10 text-[var(--t-accent)]">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="5" y="10.5" width="14" height="10" rx="2.2" />
          <path d="M8.3 10.5V8a3.7 3.7 0 0 1 7.4 0v2.5M12 14.5v2.5" />
        </svg>
      </div>
      <h3 className="t-display mt-4 font-[family-name:var(--t-display)] text-2xl text-[var(--t-ink)]">This gallery is private</h3>
      <p className="mt-2 text-sm leading-relaxed text-[var(--t-muted)]">
        Enter the gallery password shared with you to view the photographs.
      </p>
      <div className="mt-6">
        <PasswordForm slug={slug} scope="gallery" submitLabel="View gallery" />
      </div>
    </div>
  );
}
