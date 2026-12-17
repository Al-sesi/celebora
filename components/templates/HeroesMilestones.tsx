import type { ReactNode } from "react";
import type { TemplateDef } from "@/lib/templates";
import { Anchors, Cover, MemoriesChip, Particles, heroModel, type HeroProps, type Model } from "./hero-kit";
import { Eyebrow, Meta, Names, POINTED_ARCH } from "./hero-occasions-kit";
import { hasText } from "./utils";

/* ------------------------------------------------------------------ */
/* Shared marks                                                        */
/* ------------------------------------------------------------------ */

function Sparkle({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M12 0c.9 6.8 4.3 10.2 12 12-7.7 1.8-11.1 5.2-12 12-.9-6.8-4.3-10.2-12-12C7.7 10.2 11.1 6.8 12 0z" />
    </svg>
  );
}

function LightMeta({ m, className = "" }: { m: Model; className?: string }) {
  if (m.meta.length === 0) return null;
  return (
    <p className={`text-[11px] font-semibold uppercase tracking-[0.28em] text-[var(--t-surface)]/85 ${className}`}>
      {m.meta.join("  ·  ")}
    </p>
  );
}

function Seal({ className = "", monogram = "" }: { className?: string; monogram?: string }) {
  return (
    <div className={`relative inline-flex h-20 w-20 items-center justify-center ${className}`} aria-hidden="true">
      <svg viewBox="0 0 100 110" className="absolute inset-0 h-full w-full text-[var(--t-accent)]" fill="none">
        <path d="M36 80 L28 106 L40 99 L50 108 L60 99 L72 106 L64 80" stroke="currentColor" strokeWidth="2" fill="var(--t-accent-soft)" />
        <circle cx="50" cy="46" r="40" stroke="currentColor" strokeWidth="2.4" fill="var(--t-surface)" />
        <circle cx="50" cy="46" r="33" stroke="currentColor" strokeWidth="1" strokeDasharray="3 4" />
      </svg>
      <span className="t-display relative -mt-6 font-[family-name:var(--t-display)] text-lg text-[var(--t-ink)]">{monogram}</span>
    </div>
  );
}

function Mortarboard({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 44" className={className} fill="currentColor" aria-hidden="true">
      <path d="M32 2 L62 15 L32 28 L2 15 Z" />
      <path d="M14 21 V31 C14 36 22 40 32 40 C42 40 50 36 50 31 V21 L32 29 Z" opacity="0.85" />
      <path d="M58 17 V32" stroke="currentColor" strokeWidth="2.4" />
      <circle cx="58" cy="34" r="2.6" />
    </svg>
  );
}

function Trophy({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M6 3h12v2h3v2a4 4 0 0 1-4 4h-.4A6 6 0 0 1 13 14.9V17h3v2H8v-2h3v-2.1A6 6 0 0 1 7.4 11H7a4 4 0 0 1-4-4V5h3V3zm0 4H5a2 2 0 0 0 2 2V7zm12 0v2a2 2 0 0 0 2-2h-2z" />
    </svg>
  );
}

function Laurel({ className = "" }: { className?: string }) {
  const leaves = Array.from({ length: 11 }, (_, i) => {
    const t = 0.08 + (i / 10) * 0.86;
    const x = (1 - t) ** 2 * 50 + 2 * t * (1 - t) * 24 + t ** 2 * 30;
    const y = (1 - t) ** 2 * 116 + 2 * t * (1 - t) * 84 + t ** 2 * 8;
    const side = i % 2 ? 1 : -1;
    return { x: x + side * 4, y, rot: side * 36 };
  });
  return (
    <svg viewBox="0 0 64 120" className={className} fill="currentColor" aria-hidden="true">
      <path d="M50 116 Q24 84 30 8" stroke="currentColor" strokeWidth="2" fill="none" />
      {leaves.map((l, i) => (
        <ellipse key={i} cx={l.x} cy={l.y} rx="4" ry="10" opacity="0.85" transform={`rotate(${l.rot} ${l.x} ${l.y})`} />
      ))}
    </svg>
  );
}

function KeyMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <circle cx="19" cy="19" r="12" stroke="currentColor" strokeWidth="4" />
      <path d="M28 28 L54 54 M43 43 L49 37 M50 50 L56 44" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

function Crest({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 74" className={className} fill="none" aria-hidden="true">
      <path d="M6 6 H58 V38 C58 54 46 65 32 69 C18 65 6 54 6 38 Z" fill="var(--t-surface)" stroke="currentColor" strokeWidth="2.4" />
      <path d="M12 12 H52 V37 C52 50 42 58 32 62 C22 58 12 50 12 37 Z" stroke="currentColor" strokeWidth="1" opacity="0.55" />
      <path d="M32 16l4.7 9.5 10.5 1.5-7.6 7.4 1.8 10.4L32 39.9l-9.4 4.9 1.8-10.4-7.6-7.4 10.5-1.5z" fill="currentColor" />
    </svg>
  );
}

function Pennant({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 40" className={className} fill="currentColor" aria-hidden="true">
      <path d="M2 6 H62 L46 22 L62 38 H2 Z" />
    </svg>
  );
}

function Candle({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 50" className={className} fill="currentColor" aria-hidden="true">
      <rect x="7" y="22" width="10" height="24" rx="2" opacity="0.85" />
      <path d="M12 4 C 15 9 15 14 12 18 C 9 14 9 9 12 4 Z" />
    </svg>
  );
}

function Dove({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 48" className={className} fill="currentColor" aria-hidden="true">
      <path d="M4 31c10-2 16-8 20-19 4 6 10 9 16 7-4 4-8 6-12 7 11 1 21-3 32-12-2 13-10 25-28 27-10 1-18-2-28-10z" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Scholar — Oxford convocation, wax-seal emblem                       */
/* ------------------------------------------------------------------ */

function HeroScholar(props: HeroProps) {
  const m = heroModel(props);
  const school = [m.c.institution.trim(), m.c.course.trim()].filter(Boolean).join(" · ");
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 pb-16 pt-16 sm:px-8 sm:pb-24 sm:pt-20">
      <div className="pointer-events-none absolute -right-24 -top-16 -z-10 h-80 w-80 rounded-full bg-[var(--t-accent-soft)]/70 blur-3xl" aria-hidden="true" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
        <div className="t-stagger text-center lg:text-left">
          <Seal monogram={m.monogram} className="mx-auto lg:mx-0" />
          <MemoriesChip m={m} />
          <Eyebrow className="mt-4 text-[var(--t-accent)]">{m.occasion || "Graduation"}</Eyebrow>
          <h1 className="t-display mt-4 font-[family-name:var(--t-display)] text-5xl leading-[1.04] text-[var(--t-ink)] sm:text-6xl">
            <Names m={m} amp="text-[var(--t-accent)]" />
          </h1>
          {school && (
            <p className="mt-4 font-[family-name:var(--t-display)] text-lg italic text-[var(--t-accent)]">{school}</p>
          )}
          {hasText(m.tagline) && (
            <p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-[var(--t-muted)] lg:mx-0">{m.tagline}</p>
          )}
          <Meta m={m} className="mt-5" />
          <div className="mt-8 [&>div]:justify-center lg:[&>div]:justify-start">
            <Anchors m={m} tone="outline" />
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-[320px] sm:pl-5">
          <div className="pointer-events-none absolute inset-0 border border-[var(--t-accent)]/60 sm:left-5" aria-hidden="true" />
          <div className="relative ml-3 aspect-[4/5] overflow-hidden border-[6px] border-[var(--t-surface)] bg-[var(--t-accent-soft)] shadow-[0_34px_70px_-36px_rgba(24,42,68,0.55)] sm:ml-5">
            <Cover src={m.cover} ken />
          </div>
          <div className="absolute -left-1 -top-4 hidden h-10 w-10 border-l-2 border-t-2 border-[var(--t-accent)] sm:block" aria-hidden="true" />
          <div className="absolute -bottom-4 right-4 hidden h-10 w-10 border-b-2 border-r-2 border-[var(--t-accent)] sm:block" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Honours — cobalt bold, oversized name, mortarboard                  */
/* ------------------------------------------------------------------ */

function HeroHonours(props: HeroProps) {
  const m = heroModel(props);
  const school = m.c.institution.trim() || m.c.course.trim();
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 pb-16 pt-14 sm:px-8 sm:pb-24 sm:pt-20">
      <div className="pointer-events-none absolute right-0 top-0 -z-10 h-[46%] w-[58%] bg-[var(--t-accent-soft)]" aria-hidden="true" />
      <div className="relative mx-auto max-w-6xl">
        <div className="t-stagger grid items-start gap-8 lg:grid-cols-[1fr_auto] lg:gap-12">
          <div className="text-center lg:text-left">
            <MemoriesChip m={m} />
            <Eyebrow className="mt-4 text-[var(--t-accent)]">{m.occasion || "Graduation"}</Eyebrow>
            <h1 className="t-display mt-3 break-words font-[family-name:var(--t-display)] text-[13vw] font-semibold uppercase leading-[0.88] tracking-[-0.03em] text-[var(--t-ink)] sm:text-7xl lg:text-[6rem]">
              <Names m={m} amp="text-[var(--t-accent)]" />
            </h1>
            <div className="mx-auto mt-5 h-2 w-28 bg-[var(--t-accent)] lg:mx-0" aria-hidden="true" />
            {school && (
              <p className="mt-4 text-sm font-semibold uppercase tracking-[0.2em] text-[var(--t-muted)]">{school}</p>
            )}
            {hasText(m.tagline) && (
              <p className="mx-auto mt-4 max-w-lg text-[15px] leading-relaxed text-[var(--t-muted)] lg:mx-0">{m.tagline}</p>
            )}
          </div>
          <div className="relative mx-auto w-36 shrink-0 sm:w-44 lg:mx-0 lg:w-52">
            <div className="relative aspect-square overflow-hidden rounded-full border-4 border-[var(--t-surface)] shadow-[0_26px_50px_-24px_rgba(36,86,214,0.6)]">
              <Cover src={m.cover} ken />
            </div>
            <Mortarboard className="absolute -right-4 -top-5 h-12 w-16 rotate-12 text-[var(--t-accent)] sm:h-16 sm:w-20" />
          </div>
        </div>
        <Meta m={m} className="mt-9 text-center lg:text-left" />
        <div className="mt-6 [&>div]:justify-center lg:[&>div]:justify-start">
          <Anchors m={m} />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Summit — keynote blue, agenda card, speaker chips                   */
/* ------------------------------------------------------------------ */

function HeroSummit(props: HeroProps) {
  const m = heroModel(props);
  const speakers = m.c.speakers.slice(0, 4);
  const company = m.c.companyName.trim();
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 pb-16 pt-8 sm:px-8 sm:pb-20 sm:pt-10">
      <div className="mx-auto max-w-6xl">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--t-line)] pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--t-accent)] text-[11px] font-bold text-[var(--t-on-accent)]">
              {m.monogram}
            </span>
            <span className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--t-ink)]">
              {company || m.occasion || "Conference"}
            </span>
          </div>
          <span className="rounded-full bg-[var(--t-accent-soft)] px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--t-accent)]">
            {m.dateText || "Save the date"}
          </span>
        </div>
        <div className="mt-10 grid items-center gap-10 lg:grid-cols-[1.08fr_0.92fr] lg:gap-14">
          <div className="t-stagger">
            <Eyebrow className="text-[var(--t-accent)]">{m.occasion || "Conference"}</Eyebrow>
            <h1 className="t-display mt-4 font-[family-name:var(--t-display)] text-[2.9rem] font-semibold leading-[1.02] tracking-[-0.025em] text-[var(--t-ink)] sm:text-6xl">
              <Names m={m} amp="text-[var(--t-accent)]" />
            </h1>
            {hasText(m.tagline) && (
              <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-[var(--t-muted)]">{m.tagline}</p>
            )}
            <Meta m={m} className="mt-5" />
            <div className="mt-8 [&>div]:justify-start">
              <Anchors m={m} />
            </div>
          </div>
          <div className="relative">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[1.6rem] bg-[var(--t-accent-soft)] sm:aspect-[4/5] lg:aspect-[4/4.4]">
              <Cover src={m.cover} ken />
            </div>
            <div className="absolute -bottom-5 left-4 rounded-2xl border border-[var(--t-line)] bg-[var(--t-surface)] px-4 py-3 shadow-[0_20px_40px_-24px_rgba(11,18,32,0.45)] sm:left-6">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--t-accent)]">Where</p>
              <p className="mt-1 max-w-[190px] text-sm font-semibold text-[var(--t-ink)]">
                {m.c.location.trim() || m.c.venueName.trim() || "Venue to be announced"}
              </p>
            </div>
          </div>
        </div>
        {speakers.length > 0 && (
          <div className="mt-16 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {speakers.map((s) => (
              <div key={s.id || s.name} className="flex items-center gap-3 rounded-2xl border border-[var(--t-line)] bg-[var(--t-surface)] px-4 py-3.5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--t-accent-soft)] text-sm font-bold text-[var(--t-accent)]">
                  {s.name.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase() || "★"}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-[var(--t-ink)]">{s.name}</span>
                  {s.role && <span className="block truncate text-xs text-[var(--t-muted)]">{s.role}</span>}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Launchpad — dark stage, volt lime, angled portrait                  */
/* ------------------------------------------------------------------ */

function HeroLaunchpad(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 pb-16 pt-16 sm:px-8 sm:pb-24 sm:pt-20">
      <div className="pointer-events-none absolute -right-20 top-1/3 -z-10 h-72 w-72 rounded-full bg-[var(--t-accent)]/20 blur-3xl" aria-hidden="true" />
      <div className="t-float pointer-events-none absolute left-[42%] top-12 -z-10 h-3 w-3 rounded-full bg-[var(--t-accent)]" aria-hidden="true" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1.08fr_0.92fr] lg:gap-16">
        <div className="t-stagger">
          <div className="flex items-center gap-3">
            <span className="h-3 w-3 bg-[var(--t-accent)]" aria-hidden="true" />
            <Eyebrow className="text-[var(--t-accent)]">{m.occasion || "Launching soon"}</Eyebrow>
          </div>
          <h1 className="t-display mt-5 font-[family-name:var(--t-display)] text-[3rem] font-semibold uppercase leading-[0.94] tracking-[-0.02em] text-[var(--t-ink)] sm:text-6xl lg:text-7xl">
            <Names m={m} amp="text-[var(--t-accent)]" />
            <span className="text-[var(--t-accent)]">.</span>
          </h1>
          {hasText(m.tagline) && (
            <p className="mt-5 max-w-md text-[15px] leading-relaxed text-[var(--t-muted)]">{m.tagline}</p>
          )}
          <Meta m={m} className="mt-6" />
          <div className="mt-8 [&>div]:justify-start">
            <Anchors m={m} />
          </div>
        </div>
        <div className="relative mx-auto w-[80%] max-w-[330px] lg:w-full">
          <div className="pointer-events-none absolute -inset-3 rotate-2 rounded-[1.4rem] border border-[var(--t-accent)]/60" aria-hidden="true" />
          <div className="relative aspect-[4/5] -rotate-1 overflow-hidden rounded-[1.4rem] border-2 border-[var(--t-accent)]/80 shadow-[0_34px_80px_-36px_rgba(184,241,53,0.45)]">
            <Cover src={m.cover} ken />
          </div>
          <div className="absolute -left-3 top-5 -rotate-2 bg-[var(--t-accent)] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--t-on-accent)]">
            {m.dateText || "Now live"}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Accolade — aubergine gala, laurel & trophy emblem                   */
/* ------------------------------------------------------------------ */

function HeroAccolade(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 py-16 text-center sm:px-8 sm:py-24">
      <div
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(ellipse 46% 42% at 50% 26%, rgba(232,180,160,0.22) 0%, transparent 70%), radial-gradient(ellipse 40% 36% at 14% 82%, rgba(232,180,160,0.12) 0%, transparent 70%), radial-gradient(ellipse 40% 36% at 86% 78%, rgba(232,180,160,0.14) 0%, transparent 70%)",
        }}
        aria-hidden="true"
      />
      <Particles count={6} />
      <div className="t-stagger relative mx-auto max-w-3xl">
        <MemoriesChip m={m} light />
        <div className="mt-6 flex items-center justify-center gap-1 text-[var(--t-accent)] sm:gap-3">
          <Laurel className="h-16 w-9 -scale-x-100 opacity-80 sm:h-20 sm:w-11" />
          <span className="flex h-14 w-14 items-center justify-center rounded-full border border-[var(--t-accent)]/60 bg-[var(--t-accent)]/10 sm:h-16 sm:w-16">
            <Trophy className="h-7 w-7 sm:h-8 sm:w-8" />
          </span>
          <Laurel className="h-16 w-9 opacity-80 sm:h-20 sm:w-11" />
        </div>
        <Eyebrow className="mt-6 text-[var(--t-accent)]">{m.occasion || "Award night"}</Eyebrow>
        <h1 className="t-display mt-4 font-[family-name:var(--t-display)] text-5xl leading-[1.04] text-[var(--t-ink)] sm:text-6xl md:text-7xl">
          <Names m={m} amp="italic text-[var(--t-accent)]" />
        </h1>
        <div className="relative mx-auto mt-7 h-20 w-20 sm:h-24 sm:w-24">
          <div className="absolute -inset-1.5 rounded-full border border-[var(--t-accent)]/50" aria-hidden="true" />
          <div className="relative h-full w-full overflow-hidden rounded-full border-2 border-[var(--t-accent)]">
            <Cover src={m.cover} ken />
          </div>
        </div>
        {hasText(m.tagline) && (
          <p className="mx-auto mt-6 max-w-lg text-[15px] leading-relaxed text-[var(--t-muted)]">{m.tagline}</p>
        )}
        <Meta m={m} className="mt-5" />
        <div className="mt-8">
          <Anchors m={m} tone="outline" />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Emeritus — navy & copper, medallion, ribbon banner                  */
/* ------------------------------------------------------------------ */

function HeroEmeritus(props: HeroProps) {
  const m = heroModel(props);
  const company = m.c.companyName.trim();
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 pb-16 pt-16 sm:px-8 sm:pb-24 sm:pt-20">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-[var(--t-accent)]" aria-hidden="true" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
        <div className="t-stagger text-center lg:text-left">
          <Seal monogram={m.monogram} className="mx-auto lg:mx-0" />
          <MemoriesChip m={m} />
          <Eyebrow className="mt-4 text-[var(--t-accent)]">{m.occasion || "Retirement celebration"}</Eyebrow>
          <h1 className="t-display mt-4 font-[family-name:var(--t-display)] text-5xl leading-[1.04] text-[var(--t-ink)] sm:text-6xl">
            <Names m={m} amp="italic text-[var(--t-accent)]" />
          </h1>
          {company && (
            <p className="mt-4 font-[family-name:var(--t-display)] text-lg italic text-[var(--t-muted)]">In honour of {company}</p>
          )}
          {hasText(m.tagline) && (
            <p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-[var(--t-muted)] lg:mx-0">{m.tagline}</p>
          )}
          <Meta m={m} className="mt-5" />
          <div className="mt-8 [&>div]:justify-center lg:[&>div]:justify-start">
            <Anchors m={m} tone="outline" />
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-[320px]">
          <div className="pointer-events-none absolute -bottom-4 -right-4 h-[86%] w-[86%] border-2 border-[var(--t-accent)]/50" aria-hidden="true" />
          <div className="relative aspect-[4/5] overflow-hidden border-[6px] border-[var(--t-surface)] shadow-[0_34px_70px_-36px_rgba(28,36,51,0.55)]">
            <Cover src={m.cover} ken />
          </div>
          <div className="absolute -left-4 top-1/2 hidden -translate-y-1/2 flex-col items-center gap-1.5 text-[var(--t-accent)] sm:flex" aria-hidden="true">
            <span className="h-1.5 w-1.5 rounded-full bg-current" />
            <span className="h-14 w-px bg-current opacity-50" />
            <span className="h-1.5 w-1.5 rounded-full bg-current" />
            <span className="h-10 w-px bg-current opacity-40" />
            <span className="h-1.5 w-1.5 rounded-full bg-current" />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Legacy — bronze editorial, portrait column first                    */
/* ------------------------------------------------------------------ */

function HeroLegacy(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 pb-16 pt-10 sm:px-8 sm:pb-24 sm:pt-14">
      <div className="relative mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
        <div className="relative order-1 lg:order-2">
          <div className="relative mx-auto aspect-[4/5] w-full max-w-[340px] overflow-hidden lg:max-w-none">
            <Cover src={m.cover} ken />
            <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" aria-hidden="true" />
          </div>
          <div className="absolute -bottom-4 right-4 bg-[var(--t-accent)] px-4 py-2 text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--t-on-accent)] sm:right-8">
            {m.dateText || "Honouring a career"}
          </div>
        </div>
        <div className="t-stagger order-2 text-center lg:order-1 lg:text-left">
          <p className="t-display font-[family-name:var(--t-display)] text-6xl leading-none text-[var(--t-accent)]/45" aria-hidden="true">
            &ldquo;
          </p>
          <Eyebrow className="-mt-3 text-[var(--t-accent)]">{m.occasion || "Retirement"}</Eyebrow>
          <h1 className="t-display mt-4 font-[family-name:var(--t-display)] text-5xl leading-[1.04] text-[var(--t-ink)] sm:text-6xl">
            <Names m={m} amp="italic text-[var(--t-accent)]" />
          </h1>
          {hasText(m.tagline) && (
            <p className="mx-auto mt-5 max-w-md text-[17px] leading-relaxed text-[var(--t-muted)] lg:mx-0">{m.tagline}</p>
          )}
          <div className="mx-auto mt-6 h-px w-24 bg-[var(--t-accent)]/70 lg:mx-0" aria-hidden="true" />
          <Meta m={m} className="mt-5" />
          <div className="mt-8 [&>div]:justify-center lg:[&>div]:justify-start">
            <Anchors m={m} tone="outline" />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Encore — stage curtains, act II, marigold confetti                  */
/* ------------------------------------------------------------------ */

const STAGE_CONFETTI = [
  { left: "12%", top: "30%", size: 8, color: "#e8b23a", rot: 20 },
  { left: "86%", top: "24%", size: 6, color: "#e8b23a", rot: -25 },
  { left: "18%", top: "72%", size: 6, color: "#c2456a", rot: 14 },
  { left: "82%", top: "66%", size: 9, color: "#e8b23a", rot: 38 },
  { left: "8%", top: "52%", size: 5, color: "#c2456a", rot: 0 },
  { left: "90%", top: "46%", size: 5, color: "#c2456a", rot: -12 },
];

function HeroEncore(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 pb-16 pt-24 text-center sm:px-12 sm:pb-24 sm:pt-28">
      <div
        className="pointer-events-none absolute inset-y-0 left-0 w-6 sm:w-14"
        style={{ background: "linear-gradient(90deg, #7a2a52 0%, #a84271 58%, rgba(168,66,113,0) 100%)" }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-y-0 right-0 w-6 sm:w-14"
        style={{ background: "linear-gradient(270deg, #7a2a52 0%, #a84271 58%, rgba(168,66,113,0) 100%)" }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-8"
        style={{ background: "radial-gradient(circle at 16px 0, #8f3360 0 15px, transparent 16px) repeat-x", backgroundSize: "32px 32px" }}
        aria-hidden="true"
      />
      {STAGE_CONFETTI.map((c, i) => (
        <span
          key={i}
          className="t-float pointer-events-none absolute rounded-full"
          style={{ left: c.left, top: c.top, width: c.size, height: c.size, background: c.color, animationDelay: `${i * 0.7}s` }}
          aria-hidden="true"
        />
      ))}
      <div className="t-stagger relative mx-auto max-w-2xl">
        <MemoriesChip m={m} />
        <Eyebrow className="mt-4 text-[var(--t-accent)]">{m.occasion || "The next act"}</Eyebrow>
        <h1 className="t-display mt-3 font-[family-name:var(--t-display)] text-[3rem] leading-[1.02] text-[var(--t-ink)] sm:text-6xl">
          <Names m={m} amp="italic text-[var(--t-accent)]" />
        </h1>
        <div className="relative mx-auto mt-8 w-[58%] max-w-[230px]">
          <div className="pointer-events-none absolute -inset-3 rounded-t-full border-2 border-[#e8b23a]" aria-hidden="true" />
          <div className="relative aspect-[4/5] overflow-hidden rounded-t-full border-4 border-[#c2456a] shadow-[0_30px_70px_-34px_rgba(140,40,80,0.55)]">
            <Cover src={m.cover} ken />
          </div>
        </div>
        {hasText(m.tagline) && (
          <p className="mx-auto mt-7 max-w-lg text-[15px] leading-relaxed text-[var(--t-muted)]">{m.tagline}</p>
        )}
        <Meta m={m} className="mt-5" />
        <div className="mt-7">
          <Anchors m={m} />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Homecoming — rust & honey collage, welcome home                      */
/* ------------------------------------------------------------------ */

function HeroHomecoming(props: HeroProps) {
  const m = heroModel(props);
  const second = m.side[0] || m.cover;
  const third = m.side[1];
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 pb-16 pt-16 sm:px-8 sm:pb-24 sm:pt-20">
      <div className="pointer-events-none absolute -left-24 top-10 -z-10 h-72 w-72 rounded-full bg-[var(--t-accent-soft)]/90 blur-3xl" aria-hidden="true" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
        <div className="t-stagger text-center lg:text-left">
          <MemoriesChip m={m} />
          <p className="t-script mt-4 font-[family-name:var(--t-script,var(--t-display))] text-3xl text-[var(--t-accent)] sm:text-4xl">Welcome home</p>
          <h1 className="t-display mt-2 font-[family-name:var(--t-display)] text-5xl leading-[1.04] text-[var(--t-ink)] sm:text-6xl">
            <Names m={m} amp="text-[var(--t-accent)]" />
          </h1>
          <Eyebrow className="mt-4 text-[var(--t-accent)]">{m.occasion || "Family reunion"}</Eyebrow>
          {hasText(m.tagline) && (
            <p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-[var(--t-muted)] lg:mx-0">{m.tagline}</p>
          )}
          <Meta m={m} className="mt-5" />
          <div className="mt-8 [&>div]:justify-center lg:[&>div]:justify-start">
            <Anchors m={m} />
          </div>
        </div>
        <div className="relative mx-auto aspect-[5/6] w-[86%] max-w-[350px]">
          <div className="absolute right-0 top-0 aspect-[4/5] w-[76%] overflow-hidden rounded-[1.6rem] border-4 border-[var(--t-surface)] shadow-[0_30px_60px_-32px_rgba(100,50,30,0.55)]">
            <Cover src={m.cover} ken />
          </div>
          <div className="absolute bottom-2 left-0 aspect-square w-[52%] -rotate-3 overflow-hidden rounded-[1.3rem] border-4 border-[var(--t-surface)] shadow-[0_24px_44px_-26px_rgba(100,50,30,0.55)]">
            <Cover src={second} />
          </div>
          {third && (
            <div className="absolute left-[14%] top-[4%] aspect-square w-[34%] rotate-3 overflow-hidden rounded-[1.1rem] border-4 border-[var(--t-surface)] shadow-[0_20px_36px_-22px_rgba(100,50,30,0.5)]">
              <Cover src={third} />
            </div>
          )}
          <Sparkle className="t-twinkle absolute -right-2 top-[42%] h-5 w-5 text-[var(--t-accent)]" />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Alumni — varsity crest, pennants, wide photo strip                  */
/* ------------------------------------------------------------------ */

function HeroAlumni(props: HeroProps) {
  const m = heroModel(props);
  const school = m.c.institution.trim();
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 pb-16 pt-14 text-center sm:px-8 sm:pb-24 sm:pt-16">
      <div className="pointer-events-none absolute inset-0 t-dot-grid text-[var(--t-accent)] opacity-20" aria-hidden="true" />
      <Pennant className="pointer-events-none absolute left-[6%] top-24 hidden h-8 w-14 -rotate-12 text-[var(--t-accent)] opacity-80 md:block" />
      <Pennant className="pointer-events-none absolute right-[6%] top-28 hidden h-8 w-14 rotate-12 text-[var(--t-accent)] opacity-80 md:block" />
      <div className="t-stagger relative mx-auto max-w-3xl">
        <Crest className="mx-auto h-20 w-[70px] text-[var(--t-accent)]" />
        <MemoriesChip m={m} />
        <Eyebrow className="mt-4 text-[var(--t-accent)]">{m.occasion || "Reunion"}</Eyebrow>
        <h1 className="t-display mt-3 font-[family-name:var(--t-display)] text-[2.9rem] uppercase leading-[1.02] text-[var(--t-ink)] sm:text-6xl">
          <Names m={m} amp="text-[var(--t-accent)]" />
        </h1>
        {school && (
          <p className="mt-3 text-sm font-semibold uppercase tracking-[0.24em] text-[var(--t-accent)]">{school}</p>
        )}
        {hasText(m.tagline) && (
          <p className="mx-auto mt-4 max-w-lg text-[15px] leading-relaxed text-[var(--t-muted)]">{m.tagline}</p>
        )}
        <Meta m={m} className="mt-5" />
        <div className="mt-7">
          <Anchors m={m} />
        </div>
        <div className="relative mx-auto mt-10 aspect-[16/9] w-full overflow-hidden rounded-[1.8rem] border-4 border-[var(--t-surface)] shadow-[0_30px_60px_-34px_rgba(20,33,61,0.55)] sm:aspect-[16/6.5]">
          <Cover src={m.cover} ken />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Gather — persimmon polaroid collage with sticker badges             */
/* ------------------------------------------------------------------ */

function HeroGather(props: HeroProps) {
  const m = heroModel(props);
  const second = m.side[0] || m.cover;
  const third = m.side[1];
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 pb-16 pt-16 sm:px-8 sm:pb-24 sm:pt-20">
      <div className="pointer-events-none absolute -right-20 bottom-0 -z-10 h-72 w-72 rounded-full bg-[var(--t-accent-soft)]/80 blur-3xl" aria-hidden="true" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1.02fr_0.98fr] lg:gap-14">
        <div className="t-stagger text-center lg:text-left">
          <MemoriesChip m={m} />
          <Eyebrow className="mt-4 text-[var(--t-accent)]">{m.occasion || "Get-together"}</Eyebrow>
          <h1 className="t-display mt-4 font-[family-name:var(--t-display)] text-[3rem] leading-[0.98] text-[var(--t-ink)] sm:text-6xl">
            <Names m={m} amp="text-[var(--t-accent)]" />
          </h1>
          {hasText(m.tagline) && (
            <p className="mx-auto mt-5 max-w-md text-[15px] leading-relaxed text-[var(--t-muted)] lg:mx-0">{m.tagline}</p>
          )}
          <Meta m={m} className="mt-5" />
          <div className="mt-8 [&>div]:justify-center lg:[&>div]:justify-start">
            <Anchors m={m} />
          </div>
        </div>
        <div className="relative mx-auto aspect-[5/6] w-[88%] max-w-[350px]">
          <div className="absolute left-0 top-[6%] w-[58%] -rotate-3 bg-white p-2 pb-7 shadow-[0_24px_44px_-24px_rgba(60,40,30,0.5)]">
            <div className="relative aspect-square overflow-hidden">
              <Cover src={m.cover} ken />
            </div>
            <p className="mt-2 text-center font-[family-name:var(--t-display)] text-xs italic text-[#5b5b5b]">The whole crew</p>
          </div>
          <div className="absolute right-0 top-0 w-[40%] rotate-6 bg-white p-2 pb-6 shadow-[0_20px_36px_-22px_rgba(60,40,30,0.5)]">
            <div className="relative aspect-square overflow-hidden">
              <Cover src={second} />
            </div>
          </div>
          {third && (
            <div className="absolute bottom-0 right-[6%] w-[48%] -rotate-2 bg-white p-2 pb-6 shadow-[0_24px_44px_-24px_rgba(60,40,30,0.5)]">
              <div className="relative aspect-[4/3] overflow-hidden">
                <Cover src={third} />
              </div>
            </div>
          )}
          <span className="absolute left-[42%] top-[46%] flex h-16 w-16 rotate-12 items-center justify-center rounded-full bg-[var(--t-accent)] text-xl text-[var(--t-on-accent)] shadow-lg" aria-hidden="true">
            ✦
          </span>
          {!third && (
            <span className="absolute bottom-[10%] right-[10%] flex h-14 w-14 -rotate-6 items-center justify-center rounded-full border-2 border-dashed border-[var(--t-accent)] text-sm text-[var(--t-accent)]">
              fun
            </span>
          )}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Hearth — arched doorway and a golden key                            */
/* ------------------------------------------------------------------ */

function HeroHearth(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 pb-16 pt-16 sm:px-8 sm:pb-24 sm:pt-20">
      <div className="pointer-events-none absolute -left-24 bottom-0 -z-10 h-72 w-72 rounded-full bg-[var(--t-accent-soft)]/90 blur-3xl" aria-hidden="true" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
        <div className="t-stagger text-center lg:text-left">
          <MemoriesChip m={m} />
          <Eyebrow className="mt-4 text-[var(--t-accent)]">{m.occasion || "Housewarming"}</Eyebrow>
          <h1 className="t-display mt-4 font-[family-name:var(--t-display)] text-5xl leading-[1.04] text-[var(--t-ink)] sm:text-6xl lg:text-7xl">
            <Names m={m} amp="italic text-[var(--t-accent)]" />
          </h1>
          {hasText(m.tagline) && (
            <p className="mx-auto mt-5 max-w-md text-[15px] leading-relaxed text-[var(--t-muted)] lg:mx-0">{m.tagline}</p>
          )}
          <Meta m={m} className="mt-5" />
          <div className="mt-8 [&>div]:justify-center lg:[&>div]:justify-start">
            <Anchors m={m} />
          </div>
        </div>
        <div className="relative mx-auto w-[62%] max-w-[250px]">
          <div className="rounded-t-full border-[10px] border-[var(--t-accent)] border-b-0 bg-[var(--t-surface)] p-1.5 shadow-[0_34px_70px_-34px_rgba(150,100,25,0.55)]">
            <div className="relative aspect-[3/5] overflow-hidden rounded-t-full">
              <Cover src={m.cover} ken />
            </div>
          </div>
          <span className="absolute left-[14%] top-[58%] h-2.5 w-2.5 rounded-full bg-[var(--t-accent)] shadow" aria-hidden="true" />
          <KeyMark className="absolute -bottom-6 -left-8 h-16 w-16 -rotate-[28deg] text-[var(--t-accent)] drop-shadow sm:h-20 sm:w-20" />
          <span className="mx-auto mt-3 block h-1.5 w-3/4 rounded-full bg-[var(--t-accent)]/30" aria-hidden="true" />
          <Sparkle className="t-twinkle absolute -right-5 top-8 h-5 w-5 text-[var(--t-accent)]" />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Abode — gallery wall grid, sage & concrete                          */
/* ------------------------------------------------------------------ */

function HeroAbode(props: HeroProps) {
  const m = heroModel(props);
  const second = m.side[0];
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 pb-16 pt-16 sm:px-8 sm:pb-24 sm:pt-20">
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16">
        <div className="t-stagger text-center lg:text-left">
          <MemoriesChip m={m} />
          <Eyebrow className="mt-4 text-[var(--t-accent)]">{m.occasion || "Housewarming"}</Eyebrow>
          <h1 className="t-display mt-4 font-[family-name:var(--t-display)] text-[3rem] leading-[0.98] text-[var(--t-ink)] sm:text-6xl">
            <Names m={m} amp="text-[var(--t-accent)]" />
          </h1>
          {hasText(m.tagline) && (
            <p className="mx-auto mt-5 max-w-md text-[15px] leading-relaxed text-[var(--t-muted)] lg:mx-0">{m.tagline}</p>
          )}
          <Meta m={m} className="mt-5" />
          <div className="mt-8 [&>div]:justify-center lg:[&>div]:justify-start">
            <Anchors m={m} tone="outline" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:gap-5">
          <div className="col-span-2 overflow-hidden rounded-[1.2rem] border-[6px] border-[var(--t-surface)] shadow-[0_26px_50px_-30px_rgba(40,55,48,0.5)]">
            <div className="relative aspect-[16/9]">
              <Cover src={m.cover} ken />
            </div>
          </div>
          <div className="overflow-hidden rounded-[1.2rem] border-[6px] border-[var(--t-surface)] shadow-[0_22px_44px_-28px_rgba(40,55,48,0.5)]">
            <div className="relative aspect-square bg-[var(--t-accent-soft)]">
              {second ? <Cover src={second} /> : null}
            </div>
          </div>
          <div className="flex aspect-square flex-col items-center justify-center rounded-[1.2rem] bg-[var(--t-accent)] p-4 text-center text-[var(--t-on-accent)]">
            <span className="t-display font-[family-name:var(--t-display)] text-4xl sm:text-5xl">{m.monogram}</span>
            <span className="mt-2 text-[10px] font-semibold uppercase tracking-[0.22em] opacity-90">
              {m.dateText || m.occasion || "New home"}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Porch — house-shaped frame, sunny sun                               */
/* ------------------------------------------------------------------ */

function HeroPorch(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 pb-16 pt-16 text-center sm:px-8 sm:pb-24 sm:pt-20">
      <div className="pointer-events-none absolute -right-16 top-10 -z-10 h-64 w-64 rounded-full bg-[#ffe9a8]/80 blur-3xl" aria-hidden="true" />
      <div className="t-stagger relative mx-auto max-w-2xl">
        <MemoriesChip m={m} />
        <Eyebrow className="mt-4 text-[var(--t-accent)]">{m.occasion || "Housewarming"}</Eyebrow>
        <h1 className="t-display mt-4 font-[family-name:var(--t-display)] text-5xl leading-[1.04] text-[var(--t-ink)] sm:text-6xl">
          <Names m={m} amp="text-[var(--t-accent)]" />
        </h1>
        {hasText(m.tagline) && (
          <p className="mx-auto mt-5 max-w-md text-[15px] leading-relaxed text-[var(--t-muted)]">{m.tagline}</p>
        )}
        <Meta m={m} className="mt-5" />
        <div className="mt-8">
          <Anchors m={m} />
        </div>
        <div className="relative mx-auto mt-12 w-[64%] max-w-[250px]">
          <span className="pointer-events-none absolute -right-9 -top-5 h-16 w-16 rounded-full bg-[#ffd76a] shadow-[0_0_0_10px_rgba(255,215,106,0.35)] sm:-right-12 sm:h-20 sm:w-20" aria-hidden="true" />
          <svg viewBox="0 0 240 84" className="relative block w-full text-[#6f9a6a]" fill="currentColor" aria-hidden="true">
            <path d="M120 4 L236 80 H4 Z" />
          </svg>
          <div className="relative -mt-1 rounded-b-2xl border-x-4 border-b-4 border-[#6f9a6a] bg-[var(--t-surface)] p-2 shadow-[0_30px_60px_-34px_rgba(60,90,50,0.5)]">
            <div className="relative aspect-[4/5] overflow-hidden rounded-b-xl">
              <Cover src={m.cover} ken />
            </div>
          </div>
          <span className="absolute bottom-5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full border-2 border-[#6f9a6a] bg-[#ffd76a]" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Praise — royal blue sunburst, gold lyrics                           */
/* ------------------------------------------------------------------ */

function HeroPraise(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-ink)] px-5 py-16 text-center sm:px-8 sm:py-24">
      <div
        className="pointer-events-none absolute inset-x-0 -top-24 -z-0 h-[150%]"
        style={{ background: "repeating-conic-gradient(from -90deg at 50% 0%, rgba(224,162,28,0.22) 0deg 5deg, transparent 5deg 15deg)" }}
        aria-hidden="true"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-[var(--t-ink)]/35 to-[var(--t-ink)]" aria-hidden="true" />
      <div className="t-stagger relative mx-auto max-w-2xl">
        <MemoriesChip m={m} light />
        <div className="relative mx-auto mt-6 h-28 w-28 sm:h-32 sm:w-32">
          <div className="pointer-events-none absolute -inset-2 rounded-full border border-[var(--t-accent)]/60" aria-hidden="true" />
          <div className="relative h-full w-full overflow-hidden rounded-full border-4 border-[var(--t-accent)]">
            <Cover src={m.cover} ken />
          </div>
        </div>
        <Eyebrow className="mt-6 text-[var(--t-accent)]">{m.occasion || "Thanksgiving"}</Eyebrow>
        <h1 className="t-display mt-4 font-[family-name:var(--t-display)] text-5xl leading-[1.04] text-[var(--t-surface)] sm:text-6xl md:text-7xl">
          <Names m={m} amp="text-[var(--t-accent)]" />
        </h1>
        {hasText(m.tagline) && (
          <p className="mx-auto mt-5 max-w-lg text-[15px] leading-relaxed text-[var(--t-surface)]/80">{m.tagline}</p>
        )}
        <LightMeta m={m} className="mt-6" />
        <div className="mt-8">
          <Anchors m={m} tone="light" />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Sanctum — teal triptych with candles                                */
/* ------------------------------------------------------------------ */

function HeroSanctum(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 py-16 text-center sm:px-8 sm:py-24">
      <div className="pointer-events-none absolute left-1/2 top-0 -z-10 h-72 w-72 -translate-x-1/2 rounded-full bg-[var(--t-accent-soft)]/70 blur-3xl" aria-hidden="true" />
      <div className="t-stagger relative mx-auto max-w-2xl">
        <MemoriesChip m={m} />
        <Eyebrow className="mt-4 text-[var(--t-accent)]">{m.occasion || "Thanksgiving"}</Eyebrow>
        <h1 className="t-display mt-4 font-[family-name:var(--t-display)] text-5xl leading-[1.04] text-[var(--t-ink)] sm:text-6xl">
          <Names m={m} amp="text-[var(--t-accent)]" />
        </h1>
        {hasText(m.tagline) && (
          <p className="mx-auto mt-5 max-w-md text-[15px] leading-relaxed text-[var(--t-muted)]">{m.tagline}</p>
        )}
        <div className="mx-auto mt-10 flex max-w-2xl items-end justify-center gap-2 sm:gap-4">
          <div className="relative flex h-40 w-[24%] items-end justify-center bg-[var(--t-accent)]/70 p-[3px] pb-0 sm:h-60" style={{ clipPath: POINTED_ARCH }} aria-hidden="true">
            <div className="flex h-full w-full items-end justify-center bg-[var(--t-accent-soft)] pb-4" style={{ clipPath: POINTED_ARCH }}>
              <Candle className="h-10 w-5 text-[var(--t-accent)] sm:h-12 sm:w-6" />
            </div>
          </div>
          <div className="relative aspect-[3/4] w-[42%]">
            <div className="absolute -inset-2 bg-[var(--t-accent)]" style={{ clipPath: POINTED_ARCH }} aria-hidden="true" />
            <div className="relative h-full w-full overflow-hidden" style={{ clipPath: POINTED_ARCH }}>
              <Cover src={m.cover} ken />
            </div>
          </div>
          <div className="relative flex h-40 w-[24%] items-end justify-center bg-[var(--t-accent)]/70 p-[3px] pb-0 sm:h-60" style={{ clipPath: POINTED_ARCH }} aria-hidden="true">
            <div className="flex h-full w-full items-end justify-center bg-[var(--t-accent-soft)] pb-4" style={{ clipPath: POINTED_ARCH }}>
              <Candle className="h-10 w-5 text-[var(--t-accent)] sm:h-12 sm:w-6" />
            </div>
          </div>
        </div>
        <Meta m={m} className="mt-9" />
        <div className="mt-6">
          <Anchors m={m} tone="outline" />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Faith — lavender light, overlapping panels, dove                    */
/* ------------------------------------------------------------------ */

function HeroFaith(props: HeroProps) {
  const m = heroModel(props);
  const second = m.side[0] || m.cover;
  const third = m.side[1];
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 pb-16 pt-16 sm:px-8 sm:pb-24 sm:pt-20">
      <div className="pointer-events-none absolute -left-20 bottom-10 -z-10 h-72 w-72 rounded-full bg-[var(--t-accent-soft)]/80 blur-3xl" aria-hidden="true" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
        <div className="t-stagger text-center lg:text-left">
          <MemoriesChip m={m} />
          <Dove className="mx-auto mt-5 h-8 w-11 text-[var(--t-accent)] lg:mx-0" />
          <Eyebrow className="mt-3 text-[var(--t-accent)]">{m.occasion || "Thanksgiving"}</Eyebrow>
          <h1 className="t-display mt-4 font-[family-name:var(--t-display)] text-5xl leading-[1.05] text-[var(--t-ink)] sm:text-6xl">
            <Names m={m} amp="italic text-[var(--t-accent)]" />
          </h1>
          {hasText(m.tagline) && (
            <p className="mx-auto mt-5 max-w-md text-[15px] leading-relaxed text-[var(--t-muted)] lg:mx-0">{m.tagline}</p>
          )}
          <Meta m={m} className="mt-5" />
          <div className="mt-8 [&>div]:justify-center lg:[&>div]:justify-start">
            <Anchors m={m} />
          </div>
        </div>
        <div className="relative mx-auto aspect-[5/6] w-[86%] max-w-[350px]">
          <div className="absolute right-0 top-0 aspect-[4/5] w-[78%] overflow-hidden rounded-[1.8rem] border-4 border-[var(--t-surface)] shadow-[0_30px_60px_-32px_rgba(107,79,163,0.5)]">
            <Cover src={m.cover} ken />
          </div>
          <div className="absolute bottom-0 left-0 aspect-[4/5] w-[54%] overflow-hidden rounded-[1.5rem] border-4 border-[var(--t-surface)] shadow-[0_24px_44px_-26px_rgba(107,79,163,0.5)]">
            <Cover src={second} />
          </div>
          {third && (
            <div className="absolute left-[8%] top-0 aspect-square w-[30%] overflow-hidden rounded-full border-4 border-[var(--t-surface)] shadow-lg">
              <Cover src={third} />
            </div>
          )}
          <Sparkle className="t-twinkle absolute -right-2 top-[46%] h-5 w-5 text-[var(--t-accent)]" />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Remembrance — dove grey oval, lilies, calm                          */
/* ------------------------------------------------------------------ */

function HeroRemembrance(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 py-16 text-center sm:px-8 sm:py-24">
      <div className="pointer-events-none absolute left-1/2 top-16 -z-10 h-72 w-72 -translate-x-1/2 rounded-full bg-[var(--t-accent-soft)]/70 blur-3xl" aria-hidden="true" />
      <div className="t-stagger relative mx-auto max-w-2xl">
        <MemoriesChip m={m} />
        <div className="relative mx-auto mt-8 w-[54%] max-w-[210px]">
          <div className="pointer-events-none absolute -inset-3 rounded-[50%] border border-[var(--t-accent)]/40" aria-hidden="true" />
          <div className="relative aspect-[4/5] overflow-hidden rounded-[50%] border-[6px] border-[var(--t-surface)] shadow-[0_28px_60px_-32px_rgba(60,80,78,0.5)]">
            <Cover src={m.cover} ken />
          </div>
          <svg className="absolute -bottom-3 -left-6 h-14 w-12 text-[var(--t-surface)]" viewBox="0 0 48 56" fill="none" aria-hidden="true">
            <path d="M24 54 V22" stroke="var(--t-accent)" strokeWidth="2" />
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <ellipse key={deg} cx="24" cy="10" rx="6" ry="12" fill="currentColor" stroke="var(--t-accent)" strokeWidth="1.2" transform={`rotate(${deg} 24 22)`} />
            ))}
            <circle cx="24" cy="22" r="3" fill="var(--t-accent)" />
          </svg>
        </div>
        <Eyebrow className="mt-7 text-[var(--t-accent)]">{m.occasion || "In loving memory"}</Eyebrow>
        <h1 className="t-display mt-4 font-[family-name:var(--t-display)] text-5xl leading-[1.05] text-[var(--t-ink)] sm:text-6xl">
          <Names m={m} amp="italic text-[var(--t-accent)]" />
        </h1>
        {hasText(m.tagline) && (
          <p className="mx-auto mt-5 max-w-lg text-[15px] leading-relaxed text-[var(--t-muted)]">{m.tagline}</p>
        )}
        <Meta m={m} className="mt-5" />
        <div className="mt-8">
          <Anchors m={m} tone="outline" />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Eternal — midnight starfield, moonlit halo, candles                 */
/* ------------------------------------------------------------------ */

function HeroEternal(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 py-16 text-center sm:px-8 sm:py-24">
      <div className="t-stars pointer-events-none absolute inset-0" aria-hidden="true" />
      <div
        className="pointer-events-none absolute inset-0 -z-0"
        style={{ background: "radial-gradient(ellipse 48% 42% at 50% 34%, rgba(201,179,126,0.2) 0%, transparent 70%)" }}
        aria-hidden="true"
      />
      <div className="t-stagger relative mx-auto max-w-2xl">
        <MemoriesChip m={m} light />
        <div className="relative mx-auto mt-10 w-[54%] max-w-[210px]">
          <div className="pointer-events-none absolute -inset-4 rounded-[50%] border border-[var(--t-accent)]/40" aria-hidden="true" />
          <div className="pointer-events-none absolute -inset-8 rounded-[50%] border border-[var(--t-accent)]/20" aria-hidden="true" />
          <div className="relative aspect-[4/5] overflow-hidden rounded-[50%] border border-[var(--t-accent)]/70 shadow-[0_0_60px_-10px_rgba(201,179,126,0.35)]">
            <Cover src={m.cover} ken />
          </div>
          <Candle className="absolute -bottom-5 -left-7 h-14 w-6 text-[var(--t-accent)] sm:h-16 sm:w-7" />
          <Candle className="absolute -bottom-5 -right-7 h-14 w-6 text-[var(--t-accent)] sm:h-16 sm:w-7" />
          <Sparkle className="t-twinkle absolute -right-2 top-3 h-4 w-4 text-[var(--t-accent)]" />
        </div>
        <Eyebrow className="mt-10 text-[var(--t-accent)]">{m.occasion || "In loving memory"}</Eyebrow>
        <h1 className="t-display mt-4 font-[family-name:var(--t-display)] text-5xl leading-[1.05] text-[var(--t-ink)] sm:text-6xl">
          <Names m={m} amp="italic text-[var(--t-accent)]" />
        </h1>
        {hasText(m.tagline) && (
          <p className="mx-auto mt-5 max-w-lg text-[15px] leading-relaxed text-[var(--t-muted)]">{m.tagline}</p>
        )}
        <Meta m={m} className="mt-5" />
        <div className="mt-8">
          <Anchors m={m} tone="outline" />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Canvas — bento grid of rounded tiles                                */
/* ------------------------------------------------------------------ */

function HeroCanvas(props: HeroProps) {
  const m = heroModel(props);
  const second = m.side[0];
  return (
    <section className="t-hero relative isolate bg-[var(--t-bg)] px-4 py-6 sm:px-8 sm:py-10">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 lg:grid-rows-[repeat(3,8.6rem)]">
        <div className="t-stagger col-span-2 flex flex-col justify-center rounded-[1.75rem] bg-[var(--t-surface)] p-6 sm:p-8 lg:row-span-2 lg:p-10">
          <MemoriesChip m={m} />
          <Eyebrow className="mt-4 text-[var(--t-accent)]">{m.occasion || "A celebration"}</Eyebrow>
          <h1 className="t-display mt-3 font-[family-name:var(--t-display)] text-[2.6rem] leading-[0.98] text-[var(--t-ink)] sm:text-5xl lg:text-[3.4rem]">
            <Names m={m} amp="text-[var(--t-accent)]" />
          </h1>
          {hasText(m.tagline) && (
            <p className="mt-4 max-w-md text-[14px] leading-relaxed text-[var(--t-muted)] sm:text-[15px]">{m.tagline}</p>
          )}
          <div className="mt-6 [&>div]:justify-start">
            <Anchors m={m} />
          </div>
        </div>
        <div className="relative col-span-1 row-span-2 min-h-[220px] overflow-hidden rounded-[1.75rem] lg:col-start-4 lg:row-span-3 lg:row-start-1">
          <Cover src={m.cover} ken />
        </div>
        <div className="flex flex-col justify-between rounded-[1.75rem] bg-[var(--t-accent)] p-5 text-[var(--t-on-accent)] lg:col-start-3 lg:row-start-1">
          <span className="t-display font-[family-name:var(--t-display)] text-3xl sm:text-4xl">{m.monogram}</span>
          <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.22em] opacity-90">
            {m.occasion || "Celebration"}
          </p>
        </div>
        <div className="relative hidden overflow-hidden rounded-[1.75rem] bg-[var(--t-accent-soft)] lg:col-start-3 lg:row-span-2 lg:row-start-2 lg:block">
          {second ? <Cover src={second} /> : null}
        </div>
        <div className="col-span-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-[1.75rem] bg-[var(--t-accent-soft)] px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--t-ink)] sm:text-[11px] lg:col-span-2 lg:col-start-1 lg:row-start-3">
          <span>{m.dateText || "Save the date"}</span>
          <span className="text-[var(--t-muted)]">{m.c.location.trim() || "Details to follow"}</span>
        </div>
        {!second && (
          <div className="hidden rounded-[1.75rem] bg-[var(--t-surface)] lg:block" aria-hidden="true" />
        )}
      </div>
    </section>
  );
}

export const MILESTONE_HEROES = {
  scholar: HeroScholar,
  honours: HeroHonours,
  summit: HeroSummit,
  launchpad: HeroLaunchpad,
  accolade: HeroAccolade,
  emeritus: HeroEmeritus,
  legacy: HeroLegacy,
  encore: HeroEncore,
  homecoming: HeroHomecoming,
  alumni: HeroAlumni,
  gather: HeroGather,
  hearth: HeroHearth,
  abode: HeroAbode,
  porch: HeroPorch,
  praise: HeroPraise,
  sanctum: HeroSanctum,
  faith: HeroFaith,
  remembrance: HeroRemembrance,
  eternal: HeroEternal,
  canvas: HeroCanvas,
} satisfies Partial<Record<TemplateDef["hero"], (props: HeroProps) => ReactNode>>;
