"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { draftRemaining } from "@/lib/drafts";

/**
 * Wall-clock time anchored to the server's render timestamp and advanced with
 * the monotonic performance clock, so changing the device date cannot move a
 * draft's expiry display.
 */
export function useMonotonicNow(serverNowMs: number, intervalMs = 30000): number {
  const [nowMs, setNowMs] = useState(serverNowMs);
  useEffect(() => {
    const baseline = performance.now();
    const tick = () => setNowMs(serverNowMs + (performance.now() - baseline));
    tick();
    const id = setInterval(tick, intervalMs);
    return () => clearInterval(id);
  }, [serverNowMs, intervalMs]);
  return nowMs;
}

export function DraftExpiryNotice({
  expiresAt,
  serverNowMs,
  compact = false,
  className = "",
}: {
  expiresAt: string | null | undefined;
  serverNowMs: number;
  compact?: boolean;
  className?: string;
}) {
  const nowMs = useMonotonicNow(serverNowMs);
  const remaining = draftRemaining(expiresAt, nowMs);
  if (!remaining) return null;
  const urgent = remaining.expired || remaining.msLeft <= 3 * 24 * 60 * 60 * 1000;

  if (compact) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.68rem] font-semibold ${
          urgent ? "border-red-200 bg-red-50 text-red-700" : "border-gold/40 bg-champagne/40 text-gold-deep"
        } ${className}`}
        title={`Draft${remaining.expired ? " expired" : " expires"} ${remaining.dateLabel}`}
      >
        <Icon name="clock" size={11} />
        {remaining.expired ? "Expired" : remaining.shortLabel}
      </span>
    );
  }

  return (
    <div
      role="status"
      className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-[0.82rem] leading-relaxed ${
        urgent ? "border-red-200 bg-red-50 text-red-800" : "border-gold/40 bg-champagne/30 text-charcoal"
      } ${className}`}
    >
      <Icon name="clock" size={15} className={`mt-0.5 shrink-0 ${urgent ? "text-red-700" : "text-gold-deep"}`} />
      <p>
        {remaining.expired ? (
          <>
            <span className="font-semibold">This draft has reached its 14-day limit.</span> It is removed with its photos and
            files on the next cleanup run. Publish is no longer available.
          </>
        ) : (
          <>
            <span className="font-semibold">Draft expires in {remaining.leftPhrase}.</span>{" "}
            {urgent ? "Publish" : "Publish before"} {remaining.dateLabel} to keep this website live. Unpublished drafts are
            permanently deleted 14 days after they were created.
          </>
        )}
      </p>
    </div>
  );
}
