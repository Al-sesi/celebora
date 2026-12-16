"use client";

import { useState } from "react";

export function CopyLinkButton({
  text,
  label = "Copy link",
  copiedLabel = "Copied",
  className,
  compact = false,
}: {
  text: string;
  label?: string;
  copiedLabel?: string;
  className?: string;
  compact?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const el = document.createElement("textarea");
        el.value = text;
        el.style.position = "fixed";
        el.style.opacity = "0";
        document.body.appendChild(el);
        el.select();
        document.execCommand("copy");
        document.body.removeChild(el);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className={className ?? "inline-flex items-center justify-center gap-2 rounded-full border border-[var(--t-line)] bg-[var(--t-surface)] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--t-ink)] transition hover:border-[var(--t-accent)]"}
    >
      {!compact && (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {copied ? (
            <path d="m5 12.5 4.5 4.5L19 7" />
          ) : (
            <>
              <rect x="8.5" y="8.5" width="11" height="11" rx="2" />
              <path d="M15.5 8.5v-2a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2" />
            </>
          )}
        </svg>
      )}
      {copied ? copiedLabel : label}
    </button>
  );
}
