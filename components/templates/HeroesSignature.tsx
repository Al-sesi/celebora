import type { ReactNode } from "react";
import type { TemplateDef } from "@/lib/templates";
import {
  Anchors,
  Cover,
  GildDivider,
  MemoriesChip,
  Particles,
  ScrollCue,
  heroModel,
  type HeroProps,
  type Model,
} from "./hero-kit";
import { hasText } from "./utils";

function Names({ m, amp = "text-[var(--t-accent)]" }: { m: Model; amp?: string }) {
  if (!m.secondary) return <>{m.primary}</>;
  return (
    <>
      {m.primary} <span className={amp}>&amp;</span> {m.secondary}
    </>
  );
}

/** Leaf ring with a gap at the bottom — a wreath for monograms, a laurel for crests. */
function Wreath({ className = "", open = 28, count = 22 }: { className?: string; open?: number; count?: number }) {
  const span = 360 - open * 2;
  return (
    <svg viewBox="0 0 200 200" className={className} fill="none" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => {
        const angle = 180 + open + (i / (count - 1)) * span;
        return (
          <ellipse
            key={i}
            cx="100"
            cy="20"
            rx="4.5"
            ry="10"
            fill="currentColor"
            opacity="0.7"
            transform={`rotate(${angle} 100 100) rotate(25 100 20)`}
          />
        );
      })}
    </svg>
  );
}

function Meta({ m, className = "" }: { m: Model; className?: string }) {
  if (m.meta.length === 0) return null;
  return (
    <p className={`text-[12px] font-semibold uppercase tracking-[0.28em] text-[var(--t-ink)] ${className}`}>
      {m.meta.join("  ·  ")}
    </p>
  );
}

/* ------------------------------------------------------------------ */
/* Classic                                                             */
/* ------------------------------------------------------------------ */

function HeroMarigold(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 py-16 sm:px-8 sm:py-24">
      <div
        className="pointer-events-none absolute -top-28 left-1/2 -z-10 h-[26rem] w-[26rem] -translate-x-1/2 rounded-full bg-[var(--t-accent-soft)]/60 blur-3xl"
        aria-hidden="true"
      />
      <div className="mx-auto grid max-w-5xl items-center gap-12 lg:grid-cols-[1fr_0.85fr]">
        <div className="t-stagger text-center lg:text-left">
          <MemoriesChip m={m} />
          <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-[var(--t-accent)]/15 px-4 py-1.5 text-[10px] font-bold uppercase tracking-[0.24em] text-[var(--t-accent)]">
            {m.occasion || "You are invited"}
          </p>
          <h1 className="t-display mt-5 font-[family-name:var(--t-display)] text-5xl leading-[1.03] text-[var(--t-ink)] sm:text-6xl md:text-7xl">
            <Names m={m} />
          </h1>
          {hasText(m.tagline) && (
            <p className="mx-auto mt-5 max-w-md text-[15px] leading-relaxed text-[var(--t-muted)] lg:mx-0">{m.tagline}</p>
          )}
          <Meta m={m} className="mt-6" />
          <div className="mt-8 [&>div]:justify-center lg:[&>div]:justify-start">
            <Anchors m={m} />
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-[320px] sm:max-w-sm">
          <div className="absolute -inset-4 rounded-t-full bg-[var(--t-accent)]/20" aria-hidden="true" />
          <div className="relative aspect-[4/5] overflow-hidden rounded-t-full border-8 border-[var(--t-surface)] shadow-[0_30px_70px_-35px_rgba(0,0,0,0.45)]">
            <Cover src={m.cover} ken />
          </div>
          {m.side[0] && (
            <div className="absolute -bottom-6 -left-6 hidden h-28 w-28 overflow-hidden rounded-full border-4 border-[var(--t-surface)] shadow-lg sm:block">
              <Cover src={m.side[0]} />
            </div>
          )}
          {m.side[1] && (
            <div className="absolute -right-4 top-10 hidden h-20 w-20 overflow-hidden rounded-full border-4 border-[var(--t-surface)] shadow-lg sm:block">
              <Cover src={m.side[1]} />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function HeroHarbour(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate flex min-h-[100svh] items-end overflow-hidden">
      <div className="absolute inset-0 -z-10" data-parallax="0.05">
        <Cover src={m.cover} ken />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0c1c24]/85 via-[#0c1c24]/35 to-[#0c1c24]/30" />
      </div>
      <div className="relative w-full">
        <div className="t-stagger mx-auto max-w-3xl px-5 pb-12 text-center text-white sm:px-8 sm:pb-16">
          <MemoriesChip m={m} light />
          <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.34em] text-white/80">
            {m.occasion || "By the water"}
          </p>
          <h1 className="t-display mt-3 font-[family-name:var(--t-display)] text-5xl leading-[1.04] sm:text-6xl md:text-7xl">
            <Names m={m} amp="text-[var(--t-accent-soft)] italic" />
          </h1>
          {hasText(m.tagline) && (
            <p className="mx-auto mt-5 max-w-lg text-[15px] leading-relaxed text-white/85">{m.tagline}</p>
          )}
          <div className="mt-8 [&>div]:justify-center">
            <Anchors m={m} tone="light" />
          </div>
        </div>
        <div className="relative">
          <svg viewBox="0 0 1440 90" preserveAspectRatio="none" className="block h-10 w-full text-[var(--t-bg)] sm:h-16" aria-hidden="true">
            <path d="M0 40 C 180 0 360 80 560 44 S 960 0 1180 40 S 1440 70 1440 70 V90 H0 Z" fill="currentColor" />
          </svg>
          <div className="bg-[var(--t-bg)] px-5 pb-8 sm:px-8">
            <dl className="mx-auto flex max-w-3xl flex-wrap items-center justify-center gap-x-10 gap-y-3 text-center">
              {m.dateText && (
                <div>
                  <dt className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[var(--t-muted)]">When</dt>
                  <dd className="mt-1 font-medium text-[var(--t-ink)]">{m.dateText}</dd>
                </div>
              )}
              {m.c.location.trim() && (
                <div>
                  <dt className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[var(--t-muted)]">Where</dt>
                  <dd className="mt-1 font-medium text-[var(--t-ink)]">{m.c.location}</dd>
                </div>
              )}
              <div>
                <dt className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[var(--t-muted)]">Invitation</dt>
                <dd className="mt-1 font-medium text-[var(--t-ink)]">{m.memories ? "With gratitude" : "You are warmly invited"}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}

function HeroSankofa(props: HeroProps) {
  const m = heroModel(props);
  const band = {
    backgroundImage:
      "repeating-linear-gradient(90deg, var(--t-accent) 0 28px, var(--t-accent-soft) 28px 56px, #f7f1e3 56px 64px, var(--t-accent) 64px 92px, #0f3d2b 92px 120px)",
  };
  return (
    <section className="t-hero relative overflow-hidden bg-[var(--t-bg)]">
      <div className="h-4 w-full sm:h-6" style={band} aria-hidden="true" />
      <div className="relative grid items-center gap-10 bg-[var(--t-accent)] px-5 py-14 text-[var(--t-on-accent)] sm:px-8 md:grid-cols-[1.05fr_0.95fr] md:gap-12 md:py-20 lg:px-16">
        <div className="t-stagger relative z-10">
          <MemoriesChip m={m} light />
          <p className="mt-4 inline-flex w-fit items-center gap-2 rounded-full bg-[var(--t-accent-soft)] px-4 py-1.5 text-[10px] font-bold uppercase tracking-[0.22em] text-[#1d2a22]">
            {m.occasion || "Celebration"}
          </p>
          <h1 className="t-display mt-5 font-[family-name:var(--t-display)] text-5xl leading-[1.02] sm:text-6xl lg:text-7xl">
            <Names m={m} amp="text-[var(--t-accent-soft)]" />
          </h1>
          {hasText(m.tagline) && (
            <p className="mt-5 max-w-md text-[15px] leading-relaxed opacity-85">{m.tagline}</p>
          )}
          {m.meta.length > 0 && (
            <p className="mt-6 text-[12px] font-semibold uppercase tracking-[0.26em] text-[var(--t-accent-soft)]">
              {m.meta.join("  ·  ")}
            </p>
          )}
          <div className="mt-8 [&>div]:justify-start">
            <Anchors m={m} tone="light" />
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-sm">
          <div className="relative aspect-[4/5] overflow-hidden rounded-3xl border-4 border-[var(--t-accent-soft)] shadow-2xl">
            <Cover src={m.cover} ken />
          </div>
          {m.side[0] && (
            <div className="absolute -bottom-8 -left-6 hidden h-36 w-28 overflow-hidden rounded-2xl border-4 border-[var(--t-bg)] shadow-xl sm:block">
              <Cover src={m.side[0]} />
            </div>
          )}
          {m.side[1] && (
            <div className="absolute -right-4 -top-6 hidden h-28 w-24 overflow-hidden rounded-2xl border-4 border-[var(--t-bg)] shadow-xl sm:block">
              <Cover src={m.side[1]} />
            </div>
          )}
        </div>
      </div>
      <div className="h-4 w-full sm:h-6" style={band} aria-hidden="true" />
    </section>
  );
}

function HeroPaperbark(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 py-16 sm:px-8 sm:py-24">
      <div className="mx-auto flex max-w-6xl items-center justify-center gap-8 lg:gap-12">
        {m.side[0] && (
          <div className="relative hidden aspect-[3/4] w-56 overflow-hidden rounded-t-full border-4 border-[var(--t-surface)] shadow-lg lg:block">
            <Cover src={m.side[0]} />
          </div>
        )}
        <div className="t-stagger max-w-xl text-center">
          <div className="relative mx-auto flex h-40 w-40 items-center justify-center">
            <Wreath className="absolute inset-0 h-full w-full text-[var(--t-accent)]" open={22} count={26} />
            <span className="t-display font-[family-name:var(--t-display)] text-4xl text-[var(--t-accent)]">{m.monogram}</span>
          </div>
          <MemoriesChip m={m} />
          <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.34em] text-[var(--t-muted)]">
            {m.occasion || "Together with their families"}
          </p>
          <h1 className="t-display mt-3 font-[family-name:var(--t-display)] text-4xl leading-[1.1] tracking-[0.06em] text-[var(--t-ink)] sm:text-5xl md:text-6xl">
            <Names m={m} amp="font-[family-name:var(--t-script)] text-[var(--t-accent)]" />
          </h1>
          {hasText(m.tagline) && (
            <p className="mx-auto mt-5 max-w-md text-[15px] leading-relaxed text-[var(--t-muted)]">{m.tagline}</p>
          )}
          <Meta m={m} className="mt-6" />
          <div className="mt-8 [&>div]:justify-center">
            <Anchors m={m} tone="outline" />
          </div>
        </div>
        {m.side[1] && (
          <div className="relative hidden aspect-[3/4] w-56 overflow-hidden rounded-t-full border-4 border-[var(--t-surface)] shadow-lg lg:block">
            <Cover src={m.side[1]} />
          </div>
        )}
      </div>
    </section>
  );
}

function HeroGazette(props: HeroProps) {
  const m = heroModel(props);
  const index = [
    m.anchors.events ? { href: "#events", label: m.memories ? "The celebration" : "The schedule" } : null,
    m.anchors.gallery ? { href: "#gallery", label: m.memories ? "The photographs" : "The gallery" } : null,
    m.anchors.rsvp && !m.memories ? { href: "#rsvp", label: "Your reply" } : null,
  ].filter((item): item is { href: string; label: string } => item !== null);

  return (
    <section className="t-hero relative overflow-hidden bg-[var(--t-bg)] px-5 py-10 sm:px-8 sm:py-14">
      <div className="mx-auto max-w-6xl">
        <div className="border-y-2 border-[var(--t-ink)] py-2 text-center">
          <p className="text-[10px] font-bold uppercase tracking-[0.4em] text-[var(--t-ink)]">
            {m.occasion || "Special edition"}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--t-line)] py-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-[var(--t-muted)]">
          <span>{m.dateText || "Dateline"}</span>
          <span>{m.c.location.trim() || "The celebration"}</span>
          <span>No. {m.monogram}</span>
        </div>
        <div className="mt-8 grid items-start gap-8 md:grid-cols-[1.1fr_1fr]">
          <div className="t-stagger">
            <MemoriesChip m={m} />
            <h1 className="t-display mt-4 font-[family-name:var(--t-display)] text-5xl leading-[1.02] text-[var(--t-ink)] sm:text-6xl md:text-7xl">
              <Names m={m} amp="text-[var(--t-accent)] italic" />
            </h1>
            {hasText(m.tagline) && (
              <p className="mt-5 max-w-lg border-l-2 border-[var(--t-accent)] pl-4 text-[15px] leading-relaxed text-[var(--t-muted)]">
                {m.tagline}
              </p>
            )}
            {index.length > 0 && (
              <div className="mt-8">
                <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-[var(--t-ink)]">In this issue</p>
                <ul className="mt-3 divide-y divide-[var(--t-line)] border-y border-[var(--t-line)]">
                  {index.map((item) => (
                    <li key={item.href}>
                      <a href={item.href} className="flex items-center justify-between py-3 text-sm font-semibold text-[var(--t-ink)] transition hover:text-[var(--t-accent)]">
                        {item.label}
                        <span aria-hidden="true">→</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <figure className="relative">
            <div className="relative aspect-[4/3] overflow-hidden border border-[var(--t-ink)]">
              <Cover src={m.cover} ken />
            </div>
            <figcaption className="mt-2 text-[11px] uppercase tracking-[0.2em] text-[var(--t-muted)]">
              {m.title} — {m.c.location.trim() || "the celebration"}
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Premium                                                             */
/* ------------------------------------------------------------------ */

function HeroPalais(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 py-16 sm:px-8 sm:py-24">
      <div className="mx-auto grid max-w-5xl items-center gap-12 md:grid-cols-[1fr_1.05fr]">
        <div className="t-stagger text-center md:text-left">
          <div className="relative mx-auto flex h-24 w-24 items-center justify-center md:mx-0">
            <Wreath className="absolute inset-0 h-full w-full text-[var(--t-accent-soft)]" open={34} count={18} />
            <span className="t-display font-[family-name:var(--t-display)] text-2xl text-[var(--t-accent)]">{m.monogram}</span>
          </div>
          <MemoriesChip m={m} />
          <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.34em] text-[var(--t-muted)]">
            {m.occasion || "Invitation"}
          </p>
          <h1 className="t-display mt-3 font-[family-name:var(--t-display)] text-5xl leading-[1.04] text-[var(--t-ink)] sm:text-6xl">
            <Names m={m} amp="text-[var(--t-accent-soft)] italic" />
          </h1>
          <GildDivider className="my-6 md:mx-0" />
          {hasText(m.tagline) && (
            <p className="mx-auto max-w-md text-[15px] leading-relaxed text-[var(--t-muted)] md:mx-0">{m.tagline}</p>
          )}
          <Meta m={m} className="mt-6" />
          <div className="mt-8 [&>div]:justify-center md:[&>div]:justify-start">
            <Anchors m={m} tone="outline" />
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-sm">
          <div className="absolute -inset-6 rounded-[2rem] bg-[var(--t-accent)]/15" aria-hidden="true" />
          <div className="relative rounded-[1.6rem] border-2 border-[var(--t-accent-soft)] p-3">
            <div className="relative aspect-[4/5] overflow-hidden rounded-[1.1rem]">
              <Cover src={m.cover} ken />
            </div>
            <div className="pointer-events-none absolute inset-1 rounded-[1.4rem] border border-[var(--t-accent-soft)]/60" aria-hidden="true" />
          </div>
          {m.side[0] && (
            <div className="absolute -bottom-6 -left-6 hidden h-28 w-28 overflow-hidden rounded-full border-4 border-[var(--t-surface)] shadow-lg sm:block">
              <Cover src={m.side[0]} />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function HeroTerra(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 py-16 sm:px-8 sm:py-24">
      <div
        className="pointer-events-none absolute left-1/2 top-8 -z-10 h-72 w-72 -translate-x-1/2 rounded-full bg-gradient-to-b from-[var(--t-accent)]/35 to-transparent blur-2xl"
        aria-hidden="true"
      />
      <div className="mx-auto max-w-5xl">
        <div className="t-stagger text-center">
          <MemoriesChip m={m} />
          <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.34em] text-[var(--t-accent-soft)]">
            {m.occasion || "Under the sun"}
          </p>
          <h1 className="t-display mt-3 font-[family-name:var(--t-display)] text-5xl leading-[1.03] text-[var(--t-ink)] sm:text-6xl md:text-7xl">
            <Names m={m} amp="italic text-[var(--t-accent)]" />
          </h1>
          {hasText(m.tagline) && (
            <p className="mx-auto mt-5 max-w-lg text-[15px] leading-relaxed text-[var(--t-muted)]">{m.tagline}</p>
          )}
          <Meta m={m} className="mt-6" />
          <div className="mt-8 [&>div]:justify-center">
            <Anchors m={m} />
          </div>
        </div>
        <div className="mt-12 grid grid-cols-3 items-end gap-3 sm:gap-6">
          <div className="relative aspect-[3/4] overflow-hidden rounded-t-full border-4 border-[var(--t-surface)] shadow-lg">
            <Cover src={m.side[0] || m.cover} />
          </div>
          <div className="relative aspect-[3/4] translate-y-0 overflow-hidden rounded-t-full border-4 border-[var(--t-surface)] shadow-xl sm:-translate-y-6">
            <Cover src={m.cover} ken />
          </div>
          <div className="relative aspect-[3/4] overflow-hidden rounded-t-full border-4 border-[var(--t-surface)] shadow-lg">
            <Cover src={m.side[1] || m.cover} />
          </div>
        </div>
      </div>
    </section>
  );
}

function HeroSoiree(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate flex min-h-[100svh] items-center overflow-hidden bg-[var(--t-bg)] px-5 py-16 sm:px-8">
      <div
        className="t-rays pointer-events-none absolute -inset-[40%] -z-10"
        style={{
          backgroundImage:
            "repeating-conic-gradient(from 0deg at 50% 50%, rgba(217,179,108,0.14) 0deg 4deg, transparent 4deg 14deg)",
        }}
        aria-hidden="true"
      />
      <Particles count={5} />
      <div className="mx-auto grid w-full max-w-5xl items-center gap-12 md:grid-cols-[1.05fr_0.95fr]">
        <div className="t-stagger text-center md:text-left">
          <MemoriesChip m={m} light />
          <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.42em] text-[var(--t-accent)]">
            {m.occasion || "An evening to remember"}
          </p>
          <h1 className="t-display mt-4 font-[family-name:var(--t-display)] text-4xl uppercase leading-[1.08] tracking-[0.14em] text-[var(--t-ink)] sm:text-5xl md:text-6xl">
            <Names m={m} amp="text-[var(--t-accent)]" />
          </h1>
          <div className="mx-auto my-6 flex items-center justify-center gap-3 text-[var(--t-accent)] md:mx-0">
            <span className="h-px w-16 bg-current opacity-50" />
            <span className="h-2.5 w-2.5 rotate-45 border border-current" />
            <span className="h-px w-16 bg-current opacity-50" />
          </div>
          {hasText(m.tagline) && (
            <p className="mx-auto max-w-md text-[15px] leading-relaxed text-[var(--t-muted)] md:mx-0">{m.tagline}</p>
          )}
          {m.meta.length > 0 && (
            <p className="mt-6 text-[12px] font-semibold uppercase tracking-[0.3em] text-[var(--t-ink)]">{m.meta.join("  ·  ")}</p>
          )}
          <div className="mt-8 [&>div]:justify-center md:[&>div]:justify-start">
            <Anchors m={m} tone="light" />
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-sm">
          <div className="relative border-2 border-[var(--t-accent)] p-2">
            <div className="border border-[var(--t-accent)]/50 p-2">
              <div className="relative aspect-[4/5] overflow-hidden">
                <Cover src={m.cover} ken />
              </div>
            </div>
            <div className="pointer-events-none absolute inset-1 border border-[var(--t-accent)]/30" aria-hidden="true" />
          </div>
          <span className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 bg-[var(--t-bg)] px-3 font-[family-name:var(--t-display)] text-sm text-[var(--t-accent)]">
            {m.monogram}
          </span>
        </div>
      </div>
    </section>
  );
}

function HeroHanami(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 py-16 sm:px-8 sm:py-24">
      <div className="mx-auto grid max-w-5xl items-center gap-10 md:grid-cols-[auto_1fr_auto]">
        <p
          className="hidden text-[11px] font-semibold uppercase tracking-[0.4em] text-[var(--t-muted)] md:block"
          style={{ writingMode: "vertical-rl" }}
        >
          {m.occasion || "Invitation"}
        </p>
        <div className="relative mx-auto w-full max-w-[300px] sm:max-w-sm">
          <div className="relative aspect-square overflow-hidden rounded-full">
            <Cover src={m.cover} ken />
          </div>
          <svg viewBox="0 0 200 200" className="pointer-events-none absolute -inset-5 h-[calc(100%+2.5rem)] w-[calc(100%+2.5rem)] text-[var(--t-ink)]" fill="none" aria-hidden="true">
            <circle cx="100" cy="100" r="93" pathLength={1} stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="t-stroke" />
          </svg>
        </div>
        <div className="t-stagger text-center md:text-left">
          <MemoriesChip m={m} />
          <h1 className="t-display mt-4 font-[family-name:var(--t-display)] text-4xl uppercase leading-[1.12] tracking-[0.2em] text-[var(--t-ink)] sm:text-5xl">
            <Names m={m} amp="text-[var(--t-accent)]" />
          </h1>
          {hasText(m.tagline) && (
            <p className="mx-auto mt-5 max-w-sm text-[15px] leading-relaxed text-[var(--t-muted)] md:mx-0">{m.tagline}</p>
          )}
          <Meta m={m} className="mt-6" />
          <div className="mt-7 flex items-center justify-center gap-4 md:justify-start">
            <span className="flex h-14 w-14 items-center justify-center bg-[var(--t-accent)] font-[family-name:var(--t-display)] text-lg text-[var(--t-on-accent)]">
              {m.monogram}
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[var(--t-muted)]">
              {m.memories ? "With gratitude" : "You are invited"}
            </span>
          </div>
          <div className="mt-8 [&>div]:justify-center md:[&>div]:justify-start">
            <Anchors m={m} tone="outline" />
          </div>
        </div>
      </div>
    </section>
  );
}

function HeroMarble(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate min-h-[100svh] overflow-hidden">
      <div className="absolute inset-0 -z-10" data-parallax="0.05">
        <Cover src={m.cover} ken />
        <div className="absolute inset-0 bg-gradient-to-r from-[#14171c]/80 via-[#14171c]/40 to-transparent" />
      </div>
      <div className="mx-auto flex min-h-[100svh] max-w-6xl items-end px-5 py-12 sm:px-8 sm:py-20">
        <div data-tilt className="t-stagger w-full max-w-xl rounded-3xl border border-white/50 bg-[var(--t-surface)]/90 p-7 shadow-[0_30px_80px_-40px_rgba(0,0,0,0.6)] backdrop-blur-md sm:p-10">
          <MemoriesChip m={m} />
          <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.32em] text-[var(--t-accent)]">
            {m.occasion || "Event"}
          </p>
          <h1 className="t-display mt-3 font-[family-name:var(--t-display)] text-4xl leading-[1.06] text-[var(--t-ink)] sm:text-5xl">
            <Names m={m} amp="text-[var(--t-accent)]" />
          </h1>
          {hasText(m.tagline) && (
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-[var(--t-muted)]">{m.tagline}</p>
          )}
          <dl className="mt-6 grid gap-4 border-t border-[var(--t-line)] pt-5 sm:grid-cols-2">
            {m.dateText && (
              <div>
                <dt className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[var(--t-muted)]">When</dt>
                <dd className="mt-1 text-sm font-medium text-[var(--t-ink)]">{m.dateText}</dd>
              </div>
            )}
            {m.c.location.trim() && (
              <div>
                <dt className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[var(--t-muted)]">Where</dt>
                <dd className="mt-1 text-sm font-medium text-[var(--t-ink)]">{m.c.location}</dd>
              </div>
            )}
          </dl>
          <div className="mt-7 [&>div]:justify-start">
            <Anchors m={m} />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Luxury                                                              */
/* ------------------------------------------------------------------ */

function HeroAurora(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate flex min-h-[100svh] items-center overflow-hidden bg-[var(--t-bg)] px-5 py-20 sm:px-8">
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
        <div className="t-aurora absolute -left-24 top-0 h-[30rem] w-[38rem] rounded-full bg-[var(--t-accent)]/35 blur-[120px]" />
        <div
          className="t-aurora absolute -right-24 top-1/3 h-[26rem] w-[34rem] rounded-full bg-[var(--t-accent-soft)]/45 blur-[130px]"
          style={{ animationDelay: "-6s" }}
        />
        <div
          className="t-aurora absolute bottom-0 left-1/3 h-[22rem] w-[30rem] rounded-full bg-[#2f7d8f]/40 blur-[120px]"
          style={{ animationDelay: "-11s" }}
        />
      </div>
      <Particles count={8} />
      <div className="relative mx-auto grid w-full max-w-5xl items-center gap-12 md:grid-cols-[1.05fr_0.95fr]">
        <div data-tilt className="t-stagger rounded-[2rem] border border-white/15 bg-white/[0.06] p-7 text-center backdrop-blur-xl sm:p-10 md:text-left">
          <MemoriesChip m={m} light />
          <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.4em] text-[var(--t-accent)]">
            {m.occasion || "Written in the sky"}
          </p>
          <h1 className="t-display mt-3 font-[family-name:var(--t-display)] text-5xl leading-[1.05] text-[var(--t-ink)] sm:text-6xl md:text-7xl">
            <Names m={m} amp="font-[family-name:var(--t-script)] text-[var(--t-accent)]" />
          </h1>
          <GildDivider className="my-6 md:mx-0" />
          {hasText(m.tagline) && (
            <p className="mx-auto max-w-md text-[15px] leading-relaxed text-[var(--t-muted)] md:mx-0">{m.tagline}</p>
          )}
          {m.meta.length > 0 && (
            <p className="mt-5 text-[12px] font-semibold uppercase tracking-[0.3em] text-[var(--t-ink)]">{m.meta.join("  ·  ")}</p>
          )}
          <div className="mt-8 [&>div]:justify-center md:[&>div]:justify-start">
            <Anchors m={m} tone="light" />
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-[300px] sm:max-w-sm" data-parallax="0.08">
          <div className="absolute -inset-6 rounded-t-full bg-[var(--t-accent)]/20 blur-2xl" aria-hidden="true" />
          <div className="relative aspect-[4/5] overflow-hidden rounded-t-full border border-white/20 shadow-[0_30px_90px_-30px_rgba(127,224,196,0.45)]">
            <Cover src={m.cover} ken />
            <div className="absolute inset-0 bg-gradient-to-t from-[#071018]/50 to-transparent" />
          </div>
          {m.side[0] && (
            <div className="absolute -bottom-6 -right-5 hidden h-24 w-24 overflow-hidden rounded-full border-2 border-white/30 shadow-lg sm:block">
              <Cover src={m.side[0]} />
            </div>
          )}
        </div>
      </div>
      <ScrollCue />
    </section>
  );
}

function HeroSovereign(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate flex min-h-[100svh] items-center overflow-hidden bg-[var(--t-bg)] px-5 py-20 sm:px-8">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_50%_0%,rgba(212,178,106,0.22),transparent_60%)]" aria-hidden="true" />
      <Particles count={7} />
      <div className="mx-auto grid w-full max-w-5xl items-center gap-12 md:grid-cols-[1.1fr_0.9fr]">
        <div className="t-stagger text-center md:text-left">
          <div className="relative mx-auto flex h-28 w-28 items-center justify-center md:mx-0">
            <Wreath className="absolute inset-0 h-full w-full text-[var(--t-accent)]" open={38} count={20} />
            <span className="t-display font-[family-name:var(--t-display)] text-3xl text-[var(--t-accent)]">{m.monogram}</span>
          </div>
          <MemoriesChip m={m} light />
          <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.4em] text-[var(--t-accent)]">
            {m.occasion || "A formal invitation"}
          </p>
          <h1 className="t-gild t-display mt-3 font-[family-name:var(--t-display)] text-5xl leading-[1.05] sm:text-6xl md:text-7xl">
            <Names m={m} amp="text-[var(--t-ink)]" />
          </h1>
          <GildDivider className="my-6 md:mx-0" />
          {hasText(m.tagline) && (
            <p className="mx-auto max-w-md text-[15px] leading-relaxed text-[var(--t-muted)] md:mx-0">{m.tagline}</p>
          )}
          {m.meta.length > 0 && (
            <p className="mt-5 text-[12px] font-semibold uppercase tracking-[0.3em] text-[var(--t-ink)]">{m.meta.join("  ·  ")}</p>
          )}
          <div className="mt-8 [&>div]:justify-center md:[&>div]:justify-start">
            <Anchors m={m} tone="light" />
          </div>
        </div>
        <div data-tilt className="relative mx-auto w-full max-w-sm">
          <div className="relative border-2 border-[var(--t-accent)] p-2">
            <div className="relative aspect-[4/5] overflow-hidden">
              <Cover src={m.cover} ken />
            </div>
            <div className="pointer-events-none absolute inset-1 border border-[var(--t-accent)]/50" aria-hidden="true" />
            <span className="pointer-events-none absolute -left-3 -top-3 h-6 w-6 border-l-2 border-t-2 border-[var(--t-accent)]" aria-hidden="true" />
            <span className="pointer-events-none absolute -right-3 -top-3 h-6 w-6 border-r-2 border-t-2 border-[var(--t-accent)]" aria-hidden="true" />
            <span className="pointer-events-none absolute -bottom-3 -left-3 h-6 w-6 border-b-2 border-l-2 border-[var(--t-accent)]" aria-hidden="true" />
            <span className="pointer-events-none absolute -bottom-3 -right-3 h-6 w-6 border-b-2 border-r-2 border-[var(--t-accent)]" aria-hidden="true" />
          </div>
          {m.side[0] && (
            <div className="absolute -bottom-7 -left-7 hidden h-24 w-24 overflow-hidden rounded-full border-2 border-[var(--t-accent)] shadow-lg sm:block">
              <Cover src={m.side[0]} />
            </div>
          )}
        </div>
      </div>
      <ScrollCue />
    </section>
  );
}

function HeroSeraphina(props: HeroProps) {
  const m = heroModel(props);
  const orbs = [
    { left: "8%", top: "18%", size: "h-32 w-32", tone: "bg-[var(--t-accent)]/25", delay: "0s" },
    { left: "78%", top: "12%", size: "h-24 w-24", tone: "bg-[var(--t-accent-soft)]/70", delay: "-2.5s" },
    { left: "16%", top: "70%", size: "h-20 w-20", tone: "bg-[var(--t-accent-soft)]/60", delay: "-4s" },
    { left: "84%", top: "66%", size: "h-36 w-36", tone: "bg-[var(--t-accent)]/15", delay: "-1.5s" },
  ];
  return (
    <section className="t-hero relative isolate flex min-h-[100svh] items-center overflow-hidden bg-gradient-to-b from-white via-[var(--t-bg)] to-[var(--t-accent-soft)]/45 px-5 py-20 sm:px-8">
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
        {orbs.map((orb, i) => (
          <span
            key={i}
            className={`t-float absolute rounded-full blur-2xl ${orb.size} ${orb.tone}`}
            style={{ left: orb.left, top: orb.top, animationDelay: orb.delay }}
          />
        ))}
      </div>
      <div className="mx-auto grid w-full max-w-5xl items-center gap-12 md:grid-cols-[1.05fr_0.95fr]">
        <div className="t-stagger text-center md:text-left">
          <MemoriesChip m={m} />
          <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.4em] text-[var(--t-accent)]">
            {m.occasion || "With all our love"}
          </p>
          <h1 className="t-script mt-3 font-[family-name:var(--t-script)] text-6xl leading-[1.1] text-[var(--t-accent)] sm:text-7xl md:text-8xl">
            <Names m={m} amp="t-display text-4xl text-[var(--t-ink)] sm:text-5xl" />
          </h1>
          <div className="mx-auto my-6 flex items-center justify-center gap-3 text-[var(--t-accent)] md:mx-0">
            <span className="h-px w-12 bg-current opacity-40" />
            <span className="t-twinkle text-xs">✦</span>
            <span className="h-px w-12 bg-current opacity-40" />
          </div>
          {hasText(m.tagline) && (
            <p className="mx-auto max-w-md text-[15px] leading-relaxed text-[var(--t-muted)] md:mx-0">{m.tagline}</p>
          )}
          <Meta m={m} className="mt-6" />
          <div className="mt-8 [&>div]:justify-center md:[&>div]:justify-start">
            <Anchors m={m} />
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-[300px] sm:max-w-sm" data-parallax="0.06">
          <div className="t-rays pointer-events-none absolute -inset-8 rounded-full border border-dashed border-[var(--t-accent)]/40" aria-hidden="true" />
          <div className="relative aspect-[4/5] overflow-hidden rounded-t-full border-[6px] border-white shadow-[0_30px_80px_-35px_rgba(201,138,148,0.6)]">
            <Cover src={m.cover} ken />
          </div>
          {m.side[0] && (
            <div className="absolute -bottom-6 -left-6 hidden h-24 w-24 overflow-hidden rounded-full border-4 border-white shadow-lg sm:block">
              <Cover src={m.side[0]} />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function HeroElysian(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate flex min-h-[100svh] items-center overflow-hidden bg-[var(--t-bg)] px-5 py-20 sm:px-8">
      <div className="pointer-events-none absolute -top-32 left-1/2 -z-10 h-[30rem] w-[44rem] -translate-x-1/2 rounded-full bg-[var(--t-accent-soft)]/55 blur-[130px]" aria-hidden="true" />
      <Particles count={6} />
      <div className="mx-auto grid w-full max-w-5xl items-center gap-12 md:grid-cols-[1.05fr_0.95fr]">
        <div className="t-stagger text-center md:text-left">
          <MemoriesChip m={m} />
          <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.4em] text-[var(--t-accent)]">
            {m.occasion || "An invitation"}
          </p>
          <h1 className="t-display mt-3 font-[family-name:var(--t-display)] text-5xl leading-[1.04] text-[var(--t-ink)] sm:text-6xl md:text-7xl">
            <Names m={m} amp="italic text-[var(--t-accent)]" />
          </h1>
          <div className="mx-auto mt-5 h-px w-40 md:mx-0">
            <span className="t-gild-line t-draw block h-px w-full" />
          </div>
          {hasText(m.tagline) && (
            <p className="mx-auto mt-6 max-w-md text-[15px] leading-relaxed text-[var(--t-muted)] md:mx-0">{m.tagline}</p>
          )}
          <Meta m={m} className="mt-6" />
          <div className="mt-8 [&>div]:justify-center md:[&>div]:justify-start">
            <Anchors m={m} tone="outline" />
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-[300px] sm:max-w-sm" data-parallax="0.07">
          <div className="absolute -right-5 -top-5 h-full w-full rounded-[2.5rem] border border-[var(--t-accent)]/50" aria-hidden="true" />
          <div data-tilt className="relative aspect-[4/5] overflow-hidden rounded-[2.5rem] border-4 border-white shadow-[0_35px_80px_-40px_rgba(0,0,0,0.4)]">
            <Cover src={m.cover} ken />
          </div>
          {m.side[0] && (
            <div className="absolute -bottom-8 -left-8 hidden h-28 w-24 rotate-[-4deg] overflow-hidden rounded-2xl border-4 border-white shadow-xl sm:block">
              <Cover src={m.side[0]} />
            </div>
          )}
        </div>
      </div>
      <ScrollCue light={false} />
    </section>
  );
}

function HeroMirage(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate flex min-h-[100svh] items-center overflow-hidden px-5 py-20 sm:px-8">
      <div
        className="absolute inset-0 -z-10"
        style={{ backgroundImage: "linear-gradient(180deg, #1b1210 0%, #33201a 42%, #7a3f2a 76%, #c9744a 100%)" }}
        aria-hidden="true"
      />
      <div className="t-twinkle pointer-events-none absolute bottom-24 left-1/2 -z-10 h-72 w-72 -translate-x-1/2 rounded-full bg-[#f0a968]/45 blur-[90px]" aria-hidden="true" />
      <Particles count={5} />
      <div className="mx-auto grid w-full max-w-5xl items-center gap-12 pb-16 md:grid-cols-[1.05fr_0.95fr]">
        <div className="t-stagger text-center md:text-left">
          <MemoriesChip m={m} light />
          <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.4em] text-[var(--t-accent)]">
            {m.occasion || "As the sun goes down"}
          </p>
          <h1 className="t-display mt-3 font-[family-name:var(--t-display)] text-5xl italic leading-[1.05] text-[var(--t-ink)] sm:text-6xl md:text-7xl">
            <Names m={m} amp="not-italic text-[var(--t-accent)]" />
          </h1>
          <GildDivider className="my-6 md:mx-0" />
          {hasText(m.tagline) && (
            <p className="mx-auto max-w-md text-[15px] leading-relaxed text-[var(--t-muted)] md:mx-0">{m.tagline}</p>
          )}
          {m.meta.length > 0 && (
            <p className="mt-5 text-[12px] font-semibold uppercase tracking-[0.3em] text-[var(--t-ink)]">{m.meta.join("  ·  ")}</p>
          )}
          <div className="mt-8 [&>div]:justify-center md:[&>div]:justify-start">
            <Anchors m={m} tone="light" />
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-[300px] sm:max-w-sm" data-parallax="0.07">
          <div className="absolute -inset-4 rounded-t-full bg-[#f0a968]/25 blur-2xl" aria-hidden="true" />
          <div className="relative aspect-[4/5] overflow-hidden rounded-t-full border-2 border-[#f0a968]/50 shadow-[0_30px_90px_-35px_rgba(240,169,104,0.55)]">
            <Cover src={m.cover} ken />
            <div className="absolute inset-0 bg-gradient-to-t from-[#1b1210]/45 to-transparent" />
          </div>
        </div>
      </div>
      <svg viewBox="0 0 1440 200" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-32 w-full sm:h-44" aria-hidden="true">
        <path d="M0 120 C 240 40 420 160 720 110 S 1200 40 1440 120 V200 H0 Z" fill="#2a1a14" />
        <path d="M0 160 C 300 110 520 190 820 150 S 1240 110 1440 170 V200 H0 Z" fill="#1b1210" />
      </svg>
      <ScrollCue />
    </section>
  );
}

export const SIGNATURE_HEROES = {
  marigold: HeroMarigold,
  harbour: HeroHarbour,
  sankofa: HeroSankofa,
  paperbark: HeroPaperbark,
  gazette: HeroGazette,
  palais: HeroPalais,
  terra: HeroTerra,
  soiree: HeroSoiree,
  hanami: HeroHanami,
  marble: HeroMarble,
  aurora: HeroAurora,
  sovereign: HeroSovereign,
  seraphina: HeroSeraphina,
  elysian: HeroElysian,
  mirage: HeroMirage,
} satisfies Partial<Record<TemplateDef["hero"], (props: HeroProps) => ReactNode>>;
