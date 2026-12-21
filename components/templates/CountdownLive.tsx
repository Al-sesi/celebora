"use client";

import { useEffect, useMemo, useState } from "react";
import { countdownDesignForSelection, type CountdownBrief } from "@/lib/countdown";
import { resolveCountdown } from "@/lib/countdown-schedule";
import { formatEventDate, formatTimeRange } from "@/lib/format";
import { Countdown } from "./Countdown";
import { CountdownDownload } from "./CountdownDownload";

function CalendarGlyph() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
      <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
      <path d="M3.5 9.5h17M8 3.5v3M16 3.5v3" />
    </svg>
  );
}
function ClockGlyph() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  );
}
function PinGlyph() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
      <path d="M12 21s6.5-5.4 6.5-10.5a6.5 6.5 0 1 0-13 0C5.5 15.6 12 21 12 21Z" />
      <circle cx="12" cy="10.5" r="2.3" />
    </svg>
  );
}

/**
 * The live countdown. Re-evaluates the schedule every second so the active
 * event advances automatically when one ends, and keeps the downloadable
 * graphic on the exact same event as the tiles on screen.
 */
export function CountdownLive({
  brief,
  allowDownload,
  initialNow,
}: {
  brief: CountdownBrief;
  allowDownload: boolean;
  initialNow: number;
}) {
  const { base, schedule } = brief;
  const [now, setNow] = useState(initialNow);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const selection = useMemo(() => resolveCountdown(schedule, now), [schedule, now]);
  const design = useMemo(
    () => (allowDownload ? countdownDesignForSelection(base, schedule, selection) : null),
    [allowDownload, base, schedule, selection],
  );

  if (selection.status === "none") return null;

  if (selection.status === "complete") {
    return (
      <div className="t-surface mx-auto max-w-xl rounded-3xl border border-[var(--t-line)] px-6 py-10 text-center shadow-[0_20px_50px_-40px_rgba(0,0,0,0.45)]">
        <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-[var(--t-accent)]">With gratitude</p>
        <h3 className="t-display mt-3 font-[family-name:var(--t-display)] text-2xl leading-tight text-[var(--t-ink)] sm:text-3xl">
          All Celebration Events Completed
        </h3>
        <p className="mt-3 text-sm leading-relaxed text-[var(--t-muted)]">
          Every event on the schedule has come to a close. Thank you for celebrating with us.
        </p>
      </div>
    );
  }

  const isEvent = selection.status === "event";
  const live = selection.phase === "live";
  const title = isEvent ? selection.event.name : base.names.primary;
  const dateText = formatEventDate(isEvent ? selection.event.date : selection.date);
  const timeText = isEvent ? formatTimeRange(selection.event.startTime, selection.event.endTime) : "";
  const venue = isEvent ? selection.event.venue : schedule.fallback.venueLine;
  const eyebrow = isEvent ? (live ? "Happening now" : "Up next") : live ? "Celebration" : "Countdown";
  const liveText = isEvent ? `${title} is happening now` : "The celebration has begun";

  return (
    <div className="flex flex-col items-center gap-7">
      <div className="max-w-2xl text-center" aria-live="polite">
        <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-[var(--t-accent)]">{eyebrow}</p>
        <h3 className="t-display mt-2 font-[family-name:var(--t-display)] text-[1.7rem] leading-tight text-[var(--t-ink)] sm:text-4xl">
          {title}
        </h3>
        {(dateText || timeText || venue) && (
          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-[var(--t-muted)]">
            {dateText && (
              <span className="inline-flex items-center gap-1.5">
                <CalendarGlyph />
                {dateText}
              </span>
            )}
            {timeText && (
              <span className="inline-flex items-center gap-1.5">
                <ClockGlyph />
                {timeText}
              </span>
            )}
            {venue && (
              <span className="inline-flex items-center gap-1.5">
                <PinGlyph />
                {venue}
              </span>
            )}
          </div>
        )}
      </div>

      <Countdown targetMs={selection.startMs} nowMs={now} liveText={liveText} />

      {design && <CountdownDownload design={design} />}
    </div>
  );
}
