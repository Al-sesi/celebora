"use client";

import { useEffect, useState } from "react";

type Unit = { label: string; value: number };

function diffUnits(target: number, now: number): Unit[] {
  const total = Math.max(0, Math.floor((target - now) / 1000));
  return [
    { label: "Days", value: Math.floor(total / 86400) },
    { label: "Hours", value: Math.floor((total % 86400) / 3600) },
    { label: "Minutes", value: Math.floor((total % 3600) / 60) },
    { label: "Seconds", value: total % 60 },
  ];
}

export function Countdown({
  date,
  time,
  label,
  light = false,
}: {
  date: string;
  time?: string | null;
  label?: string;
  light?: boolean;
}) {
  const targetIso = `${date}T${time && time.length >= 4 ? time : "00:00"}:00`;
  const target = new Date(targetIso).getTime();
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const initial = window.setTimeout(tick, 0);
    const timer = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
    };
  }, []);

  const valid = !Number.isNaN(target);
  const units = valid && now !== null ? diffUnits(target, now) : null;
  const passed = valid && now !== null && target - now <= 0;

  if (!valid) return null;

  if (passed) {
    return (
      <div
        className={`mx-auto w-fit rounded-full px-6 py-3 text-[11px] font-semibold uppercase tracking-[0.24em] ${
          light ? "bg-white/15 text-white backdrop-blur" : "bg-[var(--t-accent-soft)] text-[var(--t-ink)]"
        }`}
      >
        The celebration has begun
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-3">
      {label && (
        <p className={`text-[10px] font-semibold uppercase tracking-[0.3em] ${light ? "text-white/70" : "text-[var(--t-muted)]"}`}>
          {label}
        </p>
      )}
      <div className="flex w-full max-w-[22rem] items-stretch justify-center gap-1.5 sm:gap-3" role="timer" aria-live="off">
        {(units ?? [
          { label: "Days", value: 0 },
          { label: "Hours", value: 0 },
          { label: "Minutes", value: 0 },
          { label: "Seconds", value: 0 },
        ]).map((unit) => (
          <div
            key={unit.label}
            className={`flex min-w-0 flex-1 flex-col items-center rounded-2xl px-1.5 py-3 sm:min-w-[84px] sm:flex-none sm:px-4 sm:py-4 ${
              light
                ? "border border-white/25 bg-white/10 text-white backdrop-blur"
                : "border border-[var(--t-line)] bg-[var(--t-surface)] text-[var(--t-ink)] shadow-[0_10px_30px_-18px_rgba(0,0,0,0.35)]"
            }`}
          >
            <span className="t-display font-[family-name:var(--t-display)] text-2xl leading-none tabular-nums sm:text-4xl">
              {now === null ? "--" : String(unit.value).padStart(2, "0")}
            </span>
            <span
              className={`mt-1.5 text-[8px] font-semibold uppercase tracking-[0.12em] sm:text-[10px] sm:tracking-[0.22em] ${
                light ? "text-white/70" : "text-[var(--t-muted)]"
              }`}
            >
              {unit.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
