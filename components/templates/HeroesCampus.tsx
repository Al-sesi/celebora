import type { ReactNode } from "react";
import type { TemplateDef } from "@/lib/templates";
import { Anchors, Cover, MemoriesChip, Particles, heroModel, type HeroProps } from "./hero-kit";
import { Eyebrow, Meta, Names } from "./hero-occasions-kit";
import { hasText } from "./utils";

/* ------------------------------------------------------------------ */
/* Shared marks                                                        */
/* ------------------------------------------------------------------ */

function ShieldCrest({ className = "", monogram = "" }: { className?: string; monogram?: string }) {
  return (
    <span className={`relative inline-flex items-center justify-center ${className}`} aria-hidden="true">
      <svg viewBox="0 0 72 84" className="h-full w-full text-[var(--t-accent)]" fill="none">
        <path d="M8 6 H64 V42 C64 60 50 72 36 78 C22 72 8 60 8 42 Z" fill="var(--t-accent-soft)" stroke="currentColor" strokeWidth="2.4" />
        <path d="M14 12 H58 V41 C58 55 47 64 36 69 C25 64 14 55 14 41 Z" stroke="currentColor" strokeWidth="1" opacity="0.6" />
        <path d="M20 20 H52" stroke="currentColor" strokeWidth="1.4" opacity="0.6" />
      </svg>
      <span className="t-display absolute top-[14%] font-[family-name:var(--t-display)] text-sm font-semibold text-[var(--t-accent)]">
        {monogram}
      </span>
    </span>
  );
}

function ArchwayMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <path d="M8 60 V28 C8 14 18 4 32 4 C46 4 56 14 56 28 V60" stroke="currentColor" strokeWidth="3" />
      <path d="M18 60 V30 C18 20 24 14 32 14 C40 14 46 20 46 30 V60" stroke="currentColor" strokeWidth="1.4" opacity="0.6" />
      <path d="M4 60 H60" stroke="currentColor" strokeWidth="3" />
    </svg>
  );
}

function CrownMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 48" className={className} fill="currentColor" aria-hidden="true">
      <path d="M6 40 L2 14 L18 26 L32 4 L46 26 L62 14 L58 40 Z" />
      <rect x="6" y="42" width="52" height="4" rx="1" />
    </svg>
  );
}

function StarBurst({ className = "", children }: { className?: string; children?: ReactNode }) {
  return (
    <span className={`relative inline-flex items-center justify-center ${className}`}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full text-[var(--t-accent)]" fill="currentColor" aria-hidden="true">
        <path d="M50 0l7 18 16-12-3 20 20-3-12 16 18 7-18 7 12 16-20-3 3 20-16-12-7 18-7-18-16 12 3-20-20 3 12-16L0 50l18-7-12-16 20 3-3-20 16 12z" />
      </svg>
      <span className="relative">{children}</span>
    </span>
  );
}

function StageMedallion({ className = "", monogram = "" }: { className?: string; monogram?: string }) {
  return (
    <span className={`relative inline-flex items-center justify-center ${className}`} aria-hidden="true">
      <svg viewBox="0 0 120 120" className="h-full w-full text-[var(--t-accent)]" fill="none">
        <circle cx="60" cy="60" r="54" stroke="currentColor" strokeWidth="1.4" opacity="0.7" />
        <circle cx="60" cy="60" r="44" stroke="currentColor" strokeWidth="2.2" />
        <circle cx="60" cy="60" r="36" stroke="currentColor" strokeWidth="1" strokeDasharray="2 5" />
      </svg>
      <span className="t-display absolute font-[family-name:var(--t-display)] text-2xl text-[var(--t-accent)]">{monogram}</span>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Quadrangle — collegiate triptych of arches                          */
/* ------------------------------------------------------------------ */

function HeroQuadrangle(props: HeroProps) {
  const m = heroModel(props);
  const institution = m.c.institution.trim();
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 pb-16 pt-12 sm:px-8 sm:pb-24 sm:pt-16">
      <div className="t-dot-grid pointer-events-none absolute inset-0 -z-10 opacity-[0.35]" aria-hidden="true" />
      <div className="mx-auto max-w-5xl text-center">
        <div className="t-stagger">
          <MemoriesChip m={m} />
          <div className="mt-5 flex items-center justify-center gap-4">
            <span className="h-px w-10 bg-[var(--t-accent)]/50 sm:w-16" aria-hidden="true" />
            <ShieldCrest className="h-16 w-14 sm:h-20 sm:w-16" monogram={m.monogram} />
            <span className="h-px w-10 bg-[var(--t-accent)]/50 sm:w-16" aria-hidden="true" />
          </div>
          <Eyebrow className="mt-4 text-[var(--t-accent)]">{m.occasion || "Academic ceremony"}</Eyebrow>
          <h1 className="t-display mx-auto mt-4 max-w-3xl font-[family-name:var(--t-display)] text-[2.65rem] leading-[1.02] text-[var(--t-ink)] sm:text-6xl lg:text-[4.1rem]">
            <Names m={m} amp="italic text-[var(--t-accent)]" />
          </h1>
          {institution && (
            <p className="mt-4 text-[12px] font-semibold uppercase tracking-[0.26em] text-[var(--t-muted)]">{institution}</p>
          )}
        </div>

        <div className="relative mx-auto mt-10 flex max-w-3xl items-end justify-center gap-2 sm:gap-4">
          <div className="hidden w-[24%] sm:block">
            <div className="relative aspect-[3/4] overflow-hidden rounded-t-[999px] border border-[var(--t-accent)]/35 bg-[var(--t-accent-soft)] shadow-[0_20px_40px_-28px_rgba(27,46,38,0.5)]">
              {m.side[1] ? <Cover src={m.side[1]} /> : null}
            </div>
          </div>
          <div className="relative w-[62%] sm:w-[46%]">
            <div className="pointer-events-none absolute -inset-2 rounded-t-[999px] border border-[var(--t-accent)]/40" aria-hidden="true" />
            <div className="relative aspect-[3/4.1] overflow-hidden rounded-t-[999px] border-4 border-[var(--t-surface)] bg-[var(--t-accent-soft)] shadow-[0_34px_70px_-36px_rgba(27,46,38,0.6)]">
              <Cover src={m.cover} ken />
            </div>
          </div>
          <div className="hidden w-[24%] sm:block">
            <div className="relative aspect-[3/4] overflow-hidden rounded-t-[999px] border border-[var(--t-accent)]/35 bg-[var(--t-accent-soft)] shadow-[0_20px_40px_-28px_rgba(27,46,38,0.5)]">
              {m.side[0] ? <Cover src={m.side[0]} /> : null}
            </div>
          </div>
        </div>

        {hasText(m.tagline) && (
          <p className="mx-auto mt-8 max-w-xl text-[15px] leading-relaxed text-[var(--t-muted)]">{m.tagline}</p>
        )}
        <Meta m={m} className="mt-5" />
        <div className="mt-7 [&>div]:justify-center">
          <Anchors m={m} tone="outline" />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Archway — split panel with an arched cover                          */
/* ------------------------------------------------------------------ */

function HeroArchway(props: HeroProps) {
  const m = heroModel(props);
  const institution = m.c.institution.trim();
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-4 py-8 sm:px-8 sm:py-12">
      <div className="mx-auto max-w-6xl overflow-hidden rounded-[1.8rem] border border-[var(--t-line)] bg-[var(--t-surface)] shadow-[0_30px_70px_-44px_rgba(28,36,51,0.5)] lg:grid lg:min-h-[560px] lg:grid-cols-[0.92fr_1.08fr]">
        <div className="relative min-h-[280px] bg-[var(--t-accent)] sm:min-h-[360px] lg:min-h-full">
          <Cover src={m.cover} ken className="opacity-90" />
          <div className="absolute inset-0 bg-gradient-to-t from-[var(--t-accent)]/70 via-transparent to-[var(--t-accent)]/20" aria-hidden="true" />
          <div className="pointer-events-none absolute inset-x-6 bottom-0 top-6 rounded-t-full border border-[var(--t-surface)]/50 sm:inset-x-12" aria-hidden="true" />
          <span className="absolute left-6 top-6 inline-flex items-center gap-2 rounded-full bg-[var(--t-surface)]/90 px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--t-accent)] backdrop-blur">
            {m.occasion || "Institutional event"}
          </span>
          <ArchwayMark className="absolute bottom-5 right-5 h-10 w-10 text-[var(--t-surface)]/85" />
        </div>
        <div className="t-stagger flex flex-col justify-center px-6 py-10 sm:px-10 lg:px-12 lg:py-14">
          <MemoriesChip m={m} />
          <div className="mt-5 flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--t-accent-soft)] text-xs font-bold text-[var(--t-accent)]">
              {m.monogram}
            </span>
            <span className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--t-muted)]">
              {institution || m.occasion || "Host institution"}
            </span>
          </div>
          <h1 className="t-display mt-5 font-[family-name:var(--t-display)] text-[2.35rem] leading-[1.06] text-[var(--t-ink)] sm:text-5xl">
            <Names m={m} amp="text-[var(--t-accent)]" />
          </h1>
          {hasText(m.tagline) && (
            <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-[var(--t-muted)]">{m.tagline}</p>
          )}
          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[var(--t-line)] pt-5 text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--t-ink)]">
            {m.meta.map((item) => (
              <span key={item}>{item}</span>
            ))}
          </div>
          <div className="mt-8 [&>div]:justify-start">
            <Anchors m={m} />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Keynote — editorial masthead, wide cover, keynote line-up           */
/* ------------------------------------------------------------------ */

function HeroKeynote(props: HeroProps) {
  const m = heroModel(props);
  const speakers = m.c.speakers.slice(0, 3);
  const host = m.c.institution.trim() || m.c.hostName.trim();
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 pb-16 pt-6 sm:px-8 sm:pb-20 sm:pt-8">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-y border-[var(--t-ink)]/25 py-3.5">
          <span className="text-[11px] font-bold uppercase tracking-[0.26em] text-[var(--t-ink)]">
            {host || m.occasion || "Academic conference"}
          </span>
          <span className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--t-accent)]">
            {m.dateText || m.occasion || "2026"}
          </span>
        </div>
        <div className="t-stagger py-8 sm:py-12">
          <MemoriesChip m={m} />
          <Eyebrow className="mt-4 text-[var(--t-accent)]">{m.occasion || "Conference"}</Eyebrow>
          <h1 className="t-display mt-4 max-w-5xl font-[family-name:var(--t-display)] text-[2.75rem] leading-[0.98] tracking-[-0.02em] text-[var(--t-ink)] sm:text-6xl lg:text-[5rem]">
            <Names m={m} amp="italic text-[var(--t-accent)]" />
          </h1>
        </div>
        <div className="grid gap-8 border-t border-[var(--t-ink)]/15 pt-8 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12">
          <div className="relative">
            <div className="relative aspect-[16/10] overflow-hidden rounded-[1.2rem] bg-[var(--t-accent-soft)] sm:aspect-[16/9]">
              <Cover src={m.cover} ken />
            </div>
            <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2">
              {m.meta.map((item) => (
                <span key={item} className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--t-ink)]">
                  {item}
                </span>
              ))}
            </div>
            {hasText(m.tagline) && (
              <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-[var(--t-muted)]">{m.tagline}</p>
            )}
            <div className="mt-7 [&>div]:justify-start">
              <Anchors m={m} />
            </div>
          </div>
          {speakers.length > 0 && (
            <aside className="border-t border-[var(--t-ink)]/15 pt-6 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-[var(--t-accent)]">Keynote line-up</p>
              <ul className="mt-5 space-y-5">
                {speakers.map((s, index) => (
                  <li key={s.id || s.name} className="border-b border-[var(--t-line)] pb-5 last:border-0 last:pb-0">
                    <div className="flex items-baseline gap-3">
                      <span className="t-display font-[family-name:var(--t-display)] text-lg text-[var(--t-accent)]">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[15px] font-semibold leading-snug text-[var(--t-ink)]">{s.name}</p>
                        {s.role && <p className="mt-1 text-xs leading-relaxed text-[var(--t-muted)]">{s.role}</p>}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </aside>
          )}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Colloquium — research journal sidebar & abstract                    */
/* ------------------------------------------------------------------ */

function HeroColloquium(props: HeroProps) {
  const m = heroModel(props);
  const host = m.c.institution.trim();
  const people = m.c.speakers.slice(0, 4);
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 pb-16 pt-10 sm:px-8 sm:pb-20 sm:pt-12">
      <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[minmax(0,260px)_1fr] lg:gap-0">
        <aside className="flex flex-col gap-6 border-b border-[var(--t-ink)]/15 pb-8 lg:border-b-0 lg:border-r lg:pb-0 lg:pr-8">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-[var(--t-accent)]">Research week</p>
            <p className="t-display mt-2 font-[family-name:var(--t-display)] text-3xl leading-tight text-[var(--t-ink)]">
              {m.dateText || "Programme"}
            </p>
          </div>
          <dl className="space-y-4 text-[13px]">
            {host && (
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--t-muted)]">Hosted by</dt>
                <dd className="mt-1 font-semibold leading-snug text-[var(--t-ink)]">{host}</dd>
              </div>
            )}
            {m.c.location.trim() && (
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--t-muted)]">Location</dt>
                <dd className="mt-1 font-semibold leading-snug text-[var(--t-ink)]">{m.c.location.trim()}</dd>
              </div>
            )}
            {people.length > 0 && (
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--t-muted)]">Presenters</dt>
                <dd className="mt-1.5 space-y-1 font-medium leading-snug text-[var(--t-ink)]">
                  {people.map((s) => (
                    <span key={s.id || s.name} className="block">{s.name}</span>
                  ))}
                </dd>
              </div>
            )}
          </dl>
        </aside>

        <div className="t-stagger lg:pl-10">
          <MemoriesChip m={m} />
          <Eyebrow className="mt-4 text-[var(--t-accent)]">{m.occasion || "Research presentation"}</Eyebrow>
          <h1 className="t-display mt-4 font-[family-name:var(--t-display)] text-[2.35rem] leading-[1.04] tracking-[-0.01em] text-[var(--t-ink)] sm:text-5xl">
            <Names m={m} amp="italic text-[var(--t-accent)]" />
          </h1>
          <div className="mt-7 grid gap-6 sm:grid-cols-[1.1fr_0.9fr] sm:items-start">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[0.6rem] bg-[var(--t-accent-soft)]">
              <Cover src={m.cover} ken />
            </div>
            <div className="border-t-2 border-[var(--t-accent)] pt-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-[var(--t-accent)]">Abstract</p>
              {hasText(m.tagline) && (
                <p className="mt-3 text-[14px] leading-relaxed text-[var(--t-muted)]">{m.tagline}</p>
              )}
              <div className="mt-5 [&>div]:justify-start">
                <Anchors m={m} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Chancellor — full-bleed regal curtain with crest medallion          */
/* ------------------------------------------------------------------ */

function HeroChancellor(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate flex min-h-[88svh] items-center justify-center overflow-hidden px-5 py-20 text-center sm:px-8 sm:py-28">
      <div className="absolute -inset-[6%] -z-10" data-parallax="0.05">
        <Cover src={m.cover} ken />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--t-accent) 82%, black) 0%, color-mix(in srgb, var(--t-accent) 62%, transparent) 45%, color-mix(in srgb, var(--t-accent) 88%, black) 100%)",
          }}
        />
      </div>
      <div className="pointer-events-none absolute inset-4 -z-10 border border-[var(--t-accent-soft)]/45 sm:inset-6" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-6 -z-10 border border-[var(--t-accent-soft)]/20 sm:inset-8" aria-hidden="true" />
      <Particles count={7} />
      <div className="t-stagger relative mx-auto max-w-3xl">
        <MemoriesChip m={m} light />
        <div className="mt-6 inline-flex h-24 w-24 items-center justify-center rounded-full border border-[var(--t-accent-soft)]/60 bg-black/20 backdrop-blur sm:h-28 sm:w-28">
          <div className="text-center">
            <CrownMark className="mx-auto h-6 w-8 text-[var(--t-accent-soft)] sm:h-7 sm:w-9" />
            <span className="t-display mt-1 block font-[family-name:var(--t-display)] text-lg text-[var(--t-accent-soft)]">
              {m.monogram}
            </span>
          </div>
        </div>
        <Eyebrow className="mt-6 text-[var(--t-accent-soft)]">{m.occasion || "Academic awards"}</Eyebrow>
        <h1 className="t-display mt-4 font-[family-name:var(--t-display)] text-[2.9rem] leading-[1.02] text-white sm:text-6xl lg:text-7xl">
          <Names m={m} amp="text-[var(--t-accent-soft)]" />
        </h1>
        <span className="t-gild-line t-draw mx-auto mt-6 block h-px w-28 bg-[var(--t-accent-soft)]/70" aria-hidden="true" />
        {hasText(m.tagline) && (
          <p className="mx-auto mt-5 max-w-xl text-[15px] leading-relaxed text-white/85">{m.tagline}</p>
        )}
        {m.meta.length > 0 && (
          <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.3em] text-[var(--t-accent-soft)]">
            {m.meta.join("  ·  ")}
          </p>
        )}
        <div className="mt-9 [&>div]:justify-center">
          <Anchors m={m} tone="light" />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Rally — tilted sticker photo & diagonal banners                     */
/* ------------------------------------------------------------------ */

function HeroRally(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 pb-16 pt-12 sm:px-8 sm:pb-24 sm:pt-16">
      <div
        className="pointer-events-none absolute -left-24 top-10 -z-10 h-14 w-[130%] -rotate-6 bg-[var(--t-accent-soft)]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -right-24 bottom-16 -z-10 h-8 w-[130%] -rotate-3 bg-[var(--t-accent)]/15"
        aria-hidden="true"
      />
      <div className="relative mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14">
        <div className="t-stagger">
          <MemoriesChip m={m} />
          <span className="mt-4 inline-flex -rotate-2 items-center gap-2 rounded-full bg-[var(--t-accent)] px-4 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[var(--t-on-accent)]">
            {m.occasion || "Campus event"}
          </span>
          <h1 className="t-display mt-5 font-[family-name:var(--t-display)] text-[3rem] font-bold uppercase leading-[0.9] tracking-[-0.03em] text-[var(--t-ink)] sm:text-6xl lg:text-7xl">
            <Names m={m} amp="text-[var(--t-accent)]" />
          </h1>
          {hasText(m.tagline) && (
            <p className="mt-5 max-w-md text-[15px] font-medium leading-relaxed text-[var(--t-muted)]">{m.tagline}</p>
          )}
          <Meta m={m} className="mt-6" />
          <div className="mt-8 [&>div]:justify-start">
            <Anchors m={m} />
          </div>
        </div>
        <div className="relative mx-auto w-[78%] max-w-[320px] lg:w-full">
          <div className="pointer-events-none absolute -inset-2 rotate-3 rounded-[1.6rem] bg-[var(--t-accent-soft)]" aria-hidden="true" />
          <div className="relative aspect-[4/5] rotate-2 overflow-hidden rounded-[1.6rem] border-4 border-[var(--t-surface)] shadow-[0_30px_60px_-30px_rgba(31,26,23,0.55)]">
            <Cover src={m.cover} ken />
          </div>
          <StarBurst className="absolute -right-6 -top-6 h-24 w-24 rotate-12 sm:-right-8 sm:h-28 sm:w-28">
            <span className="t-display -rotate-12 font-[family-name:var(--t-display)] text-sm font-bold uppercase text-[var(--t-on-accent)]">
              {m.dateText ? m.dateText.split(" ").slice(0, 2).join(" ") : "Live"}
            </span>
          </StarBurst>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Guild — association badge & tile strip                              */
/* ------------------------------------------------------------------ */

function HeroGuild(props: HeroProps) {
  const m = heroModel(props);
  const host = m.c.hostName.trim() || m.c.institution.trim();
  const tiles = [m.cover, m.side[0], m.side[1]].filter(Boolean);
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 pb-16 pt-12 sm:px-8 sm:pb-24 sm:pt-16">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[48%]"
        style={{
          background:
            "radial-gradient(ellipse 70% 90% at 50% 0%, color-mix(in srgb, var(--t-accent) 26%, transparent) 0%, transparent 72%)",
        }}
        aria-hidden="true"
      />
      <div className="mx-auto max-w-5xl text-center">
        <div className="t-stagger">
          <MemoriesChip m={m} />
          <div className="mt-5 inline-flex items-center gap-3 rounded-full border border-[var(--t-accent)]/30 bg-[var(--t-surface)] py-2 pl-2 pr-5 shadow-[0_18px_40px_-26px_rgba(29,26,58,0.55)]">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--t-accent)] text-sm font-bold text-[var(--t-on-accent)]">
              {m.monogram}
            </span>
            <span className="text-left">
              <span className="block text-[10px] font-bold uppercase tracking-[0.24em] text-[var(--t-accent)]">
                {m.occasion || "Student association"}
              </span>
              {host && <span className="block text-xs font-semibold text-[var(--t-ink)]">{host}</span>}
            </span>
          </div>
          <h1 className="t-display mx-auto mt-6 max-w-3xl font-[family-name:var(--t-display)] text-[2.7rem] font-semibold leading-[0.98] tracking-[-0.025em] text-[var(--t-ink)] sm:text-6xl">
            <Names m={m} amp="text-[var(--t-accent)]" />
          </h1>
          {hasText(m.tagline) && (
            <p className="mx-auto mt-5 max-w-lg text-[15px] leading-relaxed text-[var(--t-muted)]">{m.tagline}</p>
          )}
        </div>

        {tiles.length > 0 && (
          <div className={`mx-auto mt-10 grid max-w-4xl gap-3 sm:gap-4 ${tiles.length === 1 ? "max-w-sm" : tiles.length === 2 ? "grid-cols-2" : "grid-cols-3"}`}>
            {tiles.map((src, index) => (
              <div
                key={src}
                className={`relative overflow-hidden rounded-[1.4rem] border-4 border-[var(--t-surface)] bg-[var(--t-accent-soft)] shadow-[0_26px_50px_-32px_rgba(29,26,58,0.6)] ${
                  index === 0 ? "aspect-[4/5] sm:-translate-y-2" : "aspect-[4/5] sm:translate-y-3"
                }`}
              >
                <Cover src={src} ken={index === 0} />
              </div>
            ))}
          </div>
        )}

        <Meta m={m} className="mt-8" />
        <div className="mt-6 [&>div]:justify-center">
          <Anchors m={m} />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Jolt — neo-brutalist sticker cards                                  */
/* ------------------------------------------------------------------ */

function HeroJolt(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 pb-16 pt-12 sm:px-8 sm:pb-24 sm:pt-16">
      <div className="t-dot-grid pointer-events-none absolute inset-0 -z-10 opacity-40" aria-hidden="true" />
      <div
        className="pointer-events-none absolute -right-16 top-8 -z-10 h-56 w-56 rounded-full bg-[var(--t-accent-soft)] blur-sm"
        aria-hidden="true"
      />
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
        <div className="t-stagger">
          <div className="flex flex-wrap items-center gap-2.5">
            <MemoriesChip m={m} />
            <span className="inline-flex -rotate-2 items-center rounded-full border-2 border-[var(--t-ink)] bg-[var(--t-surface)] px-3.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[var(--t-ink)] shadow-[3px_3px_0_var(--t-ink)]">
              {m.occasion || "Student night"}
            </span>
          </div>
          <h1 className="t-display mt-6 font-[family-name:var(--t-display)] text-[3.1rem] font-bold leading-[0.92] tracking-[-0.035em] text-[var(--t-ink)] sm:text-6xl lg:text-7xl">
            <Names m={m} amp="text-[var(--t-accent)]" />
            <span className="ml-1 inline-block h-3 w-3 rounded-full bg-[var(--t-accent)] align-baseline sm:h-4 sm:w-4" aria-hidden="true" />
          </h1>
          {hasText(m.tagline) && (
            <p className="mt-5 max-w-md rounded-2xl border-2 border-[var(--t-ink)] bg-[var(--t-surface)] px-4 py-3 text-[14px] font-medium leading-relaxed text-[var(--t-muted)] shadow-[4px_4px_0_var(--t-ink)]">
              {m.tagline}
            </p>
          )}
          <div className="mt-6 flex flex-wrap gap-2">
            {m.meta.map((item, i) => (
              <span
                key={item}
                className={`inline-flex items-center rounded-full border-2 border-[var(--t-ink)] px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--t-ink)] shadow-[3px_3px_0_var(--t-ink)] ${
                  i === 0 ? "bg-[var(--t-accent-soft)]" : "bg-[var(--t-surface)]"
                }`}
              >
                {item}
              </span>
            ))}
          </div>
          <div className="mt-8 [&>div]:justify-start [&_a]:rounded-xl [&_a]:border-2 [&_a]:border-[var(--t-ink)] [&_a]:shadow-[3px_3px_0_var(--t-ink)]">
            <Anchors m={m} />
          </div>
        </div>
        <div className="relative mx-auto w-[80%] max-w-[330px] lg:w-full">
          <div className="pointer-events-none absolute -inset-3 -rotate-2 rounded-[1.8rem] bg-[var(--t-accent-soft)]" aria-hidden="true" />
          <div className="relative aspect-[4/5] rotate-1 overflow-hidden rounded-[1.8rem] border-[3px] border-[var(--t-ink)] bg-[var(--t-accent-soft)] shadow-[8px_8px_0_var(--t-ink)]">
            <Cover src={m.cover} ken />
          </div>
          <span className="absolute -left-4 top-6 inline-flex -rotate-6 items-center gap-1.5 rounded-xl border-2 border-[var(--t-ink)] bg-[var(--t-accent)] px-3 py-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[var(--t-on-accent)] shadow-[3px_3px_0_var(--t-ink)]">
            ★ {m.monogram}
          </span>
          <span className="absolute -bottom-4 right-2 inline-flex rotate-3 items-center rounded-xl border-2 border-[var(--t-ink)] bg-[var(--t-surface)] px-3.5 py-2 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[var(--t-ink)] shadow-[3px_3px_0_var(--t-ink)]">
            {m.dateText || "Save the date"}
          </span>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Afterglow — sunset gradient, layered photo panels, glass card       */
/* ------------------------------------------------------------------ */

function HeroAfterglow(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate flex min-h-[88svh] items-center overflow-hidden bg-[var(--t-bg)] px-5 py-16 sm:px-8 sm:py-24">
      <div
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(ellipse 60% 55% at 82% 12%, color-mix(in srgb, var(--t-accent) 42%, transparent) 0%, transparent 70%), radial-gradient(ellipse 55% 50% at 8% 88%, color-mix(in srgb, var(--t-accent-soft) 85%, transparent) 0%, transparent 72%)",
        }}
        aria-hidden="true"
      />
      <Particles count={6} />
      <div className="relative mx-auto grid w-full max-w-6xl items-center gap-14 lg:grid-cols-[1fr_1.02fr] lg:gap-12">
        <div className="relative order-2 mx-auto h-[330px] w-[86%] max-w-[360px] sm:h-[420px] lg:order-1 lg:h-[460px] lg:w-full lg:max-w-none">
          <div className="absolute left-0 top-4 h-[78%] w-[62%] -rotate-3 overflow-hidden rounded-[1.9rem] border border-white/20 bg-[var(--t-surface)] shadow-[0_40px_80px_-36px_rgba(0,0,0,0.75)]">
            {m.side[0] ? <Cover src={m.side[0]} /> : m.cover ? <Cover src={m.cover} /> : null}
          </div>
          <div className="absolute bottom-0 right-0 h-[82%] w-[68%] rotate-2 overflow-hidden rounded-[1.9rem] border border-white/25 bg-[var(--t-surface)] shadow-[0_44px_90px_-36px_rgba(0,0,0,0.8)]">
            <Cover src={m.cover} ken />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" aria-hidden="true" />
          </div>
          <span className="absolute left-2 top-0 inline-flex -rotate-2 items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-[10px] font-bold uppercase tracking-[0.22em] text-white backdrop-blur">
            {m.occasion || "Afterglow"}
          </span>
        </div>
        <div className="t-stagger order-1 lg:order-2">
          <MemoriesChip m={m} light />
          <h1 className="t-display mt-5 font-[family-name:var(--t-display)] text-[2.9rem] leading-[1.02] text-[var(--t-ink)] sm:text-6xl">
            <Names m={m} amp="italic text-[var(--t-accent)]" />
          </h1>
          {hasText(m.tagline) && (
            <p className="mt-5 max-w-md text-[15px] leading-relaxed text-[var(--t-muted)]">{m.tagline}</p>
          )}
          <div className="mt-6 inline-flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl border border-white/15 bg-white/[0.07] px-5 py-3.5 backdrop-blur">
            {m.meta.map((item) => (
              <span key={item} className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--t-ink)]">
                {item}
              </span>
            ))}
          </div>
          <div className="mt-8 [&>div]:justify-start">
            <Anchors m={m} />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Limelight — stage spotlights & gold medallion                       */
/* ------------------------------------------------------------------ */

function HeroLimelight(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate flex min-h-[92svh] items-center justify-center overflow-hidden bg-[var(--t-bg)] px-5 py-20 text-center sm:px-8 sm:py-28">
      <div
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(ellipse 46% 38% at 50% 0%, color-mix(in srgb, var(--t-accent) 34%, transparent) 0%, transparent 70%), radial-gradient(ellipse 26% 60% at 20% 100%, color-mix(in srgb, var(--t-accent) 14%, transparent) 0%, transparent 70%), radial-gradient(ellipse 26% 60% at 80% 100%, color-mix(in srgb, var(--t-accent) 14%, transparent) 0%, transparent 70%)",
        }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute left-1/2 top-0 -z-10 h-[120%] w-[70%] -translate-x-1/2 opacity-40"
        style={{
          background:
            "conic-gradient(from 180deg at 50% 0%, transparent 0deg, color-mix(in srgb, var(--t-accent) 26%, transparent) 16deg, transparent 32deg, transparent 148deg, color-mix(in srgb, var(--t-accent) 26%, transparent) 164deg, transparent 180deg)",
          maskImage: "linear-gradient(to bottom, black, transparent 78%)",
          WebkitMaskImage: "linear-gradient(to bottom, black, transparent 78%)",
        }}
        aria-hidden="true"
      />
      <Particles count={8} />
      <div className="t-stagger relative mx-auto max-w-3xl">
        <MemoriesChip m={m} light />
        <div className="mt-6 flex items-center justify-center gap-4">
          <span className="hidden h-px w-16 bg-[var(--t-accent)]/50 sm:block" aria-hidden="true" />
          <StageMedallion className="h-24 w-24 sm:h-28 sm:w-28" monogram={m.monogram} />
          <span className="hidden h-px w-16 bg-[var(--t-accent)]/50 sm:block" aria-hidden="true" />
        </div>
        <Eyebrow className="mt-5 text-[var(--t-accent)]">{m.occasion || "Awards night"}</Eyebrow>
        <h1 className="t-display mt-4 font-[family-name:var(--t-display)] text-[2.9rem] leading-[1.02] text-[var(--t-ink)] sm:text-6xl lg:text-7xl">
          <Names m={m} amp="italic text-[var(--t-accent)]" />
        </h1>
        <div className="relative mx-auto mt-8 h-36 w-36 sm:h-44 sm:w-44">
          <div className="pointer-events-none absolute -inset-2 rounded-full border border-[var(--t-accent)]/45" aria-hidden="true" />
          <div className="relative h-full w-full overflow-hidden rounded-full border-2 border-[var(--t-accent)] bg-[var(--t-surface)] shadow-[0_0_60px_-10px_var(--t-accent)]">
            <Cover src={m.cover} ken />
          </div>
        </div>
        {hasText(m.tagline) && (
          <p className="mx-auto mt-7 max-w-lg text-[15px] leading-relaxed text-[var(--t-muted)]">{m.tagline}</p>
        )}
        {m.meta.length > 0 && (
          <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.3em] text-[var(--t-accent)]">
            {m.meta.join("  ·  ")}
          </p>
        )}
        <div className="mt-8 [&>div]:justify-center">
          <Anchors m={m} />
        </div>
      </div>
    </section>
  );
}

export const CAMPUS_HEROES = {
  quadrangle: HeroQuadrangle,
  archway: HeroArchway,
  keynote: HeroKeynote,
  colloquium: HeroColloquium,
  chancellor: HeroChancellor,
  rally: HeroRally,
  guild: HeroGuild,
  jolt: HeroJolt,
  afterglow: HeroAfterglow,
  limelight: HeroLimelight,
} satisfies Partial<Record<TemplateDef["hero"], (props: HeroProps) => ReactNode>>;
