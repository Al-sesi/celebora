"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { formatMoney } from "@/lib/currencies";
import type { PublicPromotionPrice } from "@/lib/promotions";

type Props = {
  promo: PublicPromotionPrice;
  normalPriceLabel: string;
  subline: string;
  /** Server clock at render time. The countdown advances from this with the monotonic performance clock. */
  serverNowMs: number;
  dark?: boolean;
  className?: string;
};

function pad(value: number): string {
  return String(Math.max(0, value)).padStart(2, "0");
}

/**
 * Promotional price block: message, prominent discounted price, struck-through
 * original, savings badge and a live countdown. Never reads the device clock,
 * so changing the visitor's date/time cannot shift the countdown or keep an
 * expired offer on screen.
 */
export function PromotionPrice({ promo, normalPriceLabel, subline, serverNowMs, dark = false, className = "mt-7" }: Props) {
  const [nowMs, setNowMs] = useState(serverNowMs);

  useEffect(() => {
    const baseline = performance.now();
    const tick = () => setNowMs(serverNowMs + (performance.now() - baseline));
    tick();
    const id: ReturnType<typeof setInterval> = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [serverNowMs]);

  const expiresMs = new Date(promo.expiresAt).getTime();
  const remainingMs = Number.isFinite(expiresMs) ? Math.max(0, expiresMs - nowMs) : 0;

  if (remainingMs <= 0) {
    return (
      <div className={className}>
        <p className={`font-display text-[1.5rem] leading-tight ${dark ? "text-gold-soft" : "text-gold-deep"}`}>{normalPriceLabel}</p>
        <p className={`mt-1 text-[0.75rem] uppercase tracking-[0.16em] ${dark ? "text-ivory/45" : "text-muted/80"}`}>{subline}</p>
      </div>
    );
  }

  const totalSeconds = Math.ceil(remainingMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const units = [
    { label: "Days", value: days },
    { label: "Hours", value: hours },
    { label: "Minutes", value: minutes },
    { label: "Seconds", value: seconds },
  ];

  const mutedText = dark ? "text-ivory/55" : "text-muted";

  return (
    <div className={className}>
      <span
        className={`inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1.5 text-[0.62rem] font-semibold uppercase tracking-[0.16em] ${
          dark ? "bg-gold/15 text-gold-soft" : "bg-blush-soft text-gold-deep"
        }`}
      >
        <Icon name="sparkle" size={11} />
        {promo.message}
      </span>

      <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1.5">
        <p className={`font-display text-[2.1rem] leading-none ${dark ? "text-gold-soft" : "text-gold-deep"}`}>
          {formatMoney(promo.discountedMinor, promo.currency)}
        </p>
        <p
          className={`font-display text-[1.05rem] leading-none line-through decoration-[1.5px] ${
            dark ? "text-ivory/45 decoration-ivory/45" : "text-muted/75 decoration-muted/70"
          }`}
        >
          <span className="sr-only">Original price </span>
          {formatMoney(promo.originalMinor, promo.currency)}
        </p>
        <span
          className={`rounded-full px-2.5 py-1 text-[0.6rem] font-bold uppercase tracking-[0.12em] ${
            dark ? "bg-[linear-gradient(100deg,#d9be7f,#c3a05b_45%,#9d7a38)] text-ink" : "bg-ink text-ivory"
          }`}
        >
          {promo.badgeLabel}
        </span>
      </div>

      <div
        role="timer"
        aria-label={`Offer ends in ${days} ${days === 1 ? "day" : "days"}, ${hours} ${hours === 1 ? "hour" : "hours"}, ${minutes} ${minutes === 1 ? "minute" : "minutes"}, ${seconds} ${seconds === 1 ? "second" : "seconds"}`}
        className={`mt-3.5 rounded-2xl border px-2.5 py-2.5 ${dark ? "border-ivory/10 bg-ivory/[0.06]" : "border-line bg-cream/60"}`}
      >
        <p className={`flex items-center gap-1.5 text-[0.62rem] font-semibold uppercase tracking-[0.16em] ${mutedText}`}>
          <Icon name="clock" size={12} />
          Offer ends in
        </p>
        <div className="mt-2 grid grid-cols-4 gap-1.5">
          {units.map((unit) => (
            <div key={unit.label} className={`min-w-0 rounded-xl px-1 py-1.5 text-center ${dark ? "bg-ivory/[0.07]" : "bg-white"}`}>
              <span className={`block font-display text-[1.05rem] leading-none tabular-nums ${dark ? "text-ivory" : "text-ink"}`}>
                {pad(unit.value)}
              </span>
              <span className={`mt-1 block truncate text-[0.5rem] font-semibold uppercase tracking-[0.1em] ${mutedText}`}>{unit.label}</span>
            </div>
          ))}
        </div>
      </div>

      <p className={`mt-3 text-[0.75rem] leading-relaxed uppercase tracking-[0.16em] ${dark ? "text-ivory/45" : "text-muted/80"}`}>{subline}</p>
    </div>
  );
}
