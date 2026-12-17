import type { ReactNode } from "react";
import type { TemplateDef } from "@/lib/templates";
import { Anchors, Cover, MemoriesChip, Particles, heroModel, type HeroProps } from "./hero-kit";
import { Eyebrow, Meta, Names } from "./hero-occasions-kit";
import { hasText } from "./utils";

/* ------------------------------------------------------------------ */
/* Decorative marks                                                    */
/* ------------------------------------------------------------------ */

function Botanical({ className = "" }: { className?: string }) {
  const leaves: Array<[number, number, number]> = [
    [30, 204, -28], [43, 176, 24], [55, 148, -26], [67, 119, 22], [79, 91, -24], [89, 62, 20], [98, 36, -18],
  ];
  return (
    <svg viewBox="0 0 140 240" className={className} fill="none" aria-hidden="true">
      <path d="M14 236 C 44 176 76 100 104 12" stroke="currentColor" strokeWidth="1.4" />
      {leaves.map(([cx, cy, rot], i) => (
        <ellipse key={i} cx={cx} cy={cy} rx="6.5" ry="17" stroke="currentColor" strokeWidth="1.2" transform={`rotate(${rot} ${cx} ${cy})`} />
      ))}
      <circle cx="104" cy="12" r="4" fill="currentColor" opacity="0.55" />
    </svg>
  );
}

function Sparkle({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M12 0c.9 6.8 4.3 10.2 12 12-7.7 1.8-11.1 5.2-12 12-.9-6.8-4.3-10.2-12-12C7.7 10.2 11.1 6.8 12 0z" />
    </svg>
  );
}

function Rings({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 64" className={className} fill="none" aria-hidden="true">
      <circle cx="46" cy="36" r="24" stroke="currentColor" strokeWidth="2.4" />
      <circle cx="74" cy="36" r="24" stroke="currentColor" strokeWidth="2.4" opacity="0.75" />
      <path d="M46 8l-6-6 6 3 6-3-6 6z" fill="currentColor" />
      <path d="M74 8l-5-5 5 2.4L79 3l-5 5z" fill="currentColor" opacity="0.8" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Reverie — lavender haze, tall arch, botanicals                      */
/* ------------------------------------------------------------------ */

function HeroReverie(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 pb-16 pt-20 sm:px-8 sm:pb-24 sm:pt-24">
      <div className="pointer-events-none absolute -left-24 top-8 -z-10 h-72 w-72 rounded-full bg-[var(--t-accent-soft)] blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -right-20 bottom-0 -z-10 h-80 w-80 rounded-full bg-[var(--t-accent-soft)]/80 blur-3xl" aria-hidden="true" />
      <Particles count={6} />
      <Botanical className="pointer-events-none absolute -left-3 top-6 h-40 w-28 text-[var(--t-accent)]/40 sm:h-60 sm:w-44" />
      <Botanical className="pointer-events-none absolute -right-3 bottom-6 h-36 w-24 rotate-180 text-[var(--t-accent)]/35 sm:h-56 sm:w-40" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
        <div className="t-stagger text-center lg:text-left">
          <MemoriesChip m={m} />
          <Eyebrow className="mt-4 text-[var(--t-accent)]">{m.occasion || "Together with joy"}</Eyebrow>
          <h1 className="t-display mt-4 font-[family-name:var(--t-display)] text-5xl leading-[1.02] text-[var(--t-ink)] sm:text-6xl lg:text-7xl">
            <Names m={m} amp="italic text-[var(--t-accent)]" />
          </h1>
          <div className="mx-auto mt-6 flex max-w-[240px] items-center gap-3 text-[var(--t-accent)] lg:mx-0">
            <span className="h-px flex-1 bg-current opacity-50" />
            <Sparkle className="h-3 w-3" />
            <span className="h-px flex-1 bg-current opacity-50" />
          </div>
          {hasText(m.tagline) && (
            <p className="mx-auto mt-5 max-w-md text-[15px] leading-relaxed text-[var(--t-muted)] lg:mx-0">{m.tagline}</p>
          )}
          <Meta m={m} className="mt-5" />
          <div className="mt-8 [&>div]:justify-center lg:[&>div]:justify-start">
            <Anchors m={m} />
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-[290px] sm:max-w-sm">
          <div className="pointer-events-none absolute -inset-3 rounded-t-full border border-[var(--t-accent)]/50" aria-hidden="true" />
          <div className="pointer-events-none absolute -inset-6 rounded-t-full border border-[var(--t-accent)]/25" aria-hidden="true" />
          <div className="relative aspect-[4/5] overflow-hidden rounded-t-full border-[6px] border-[var(--t-surface)] shadow-[0_34px_80px_-36px_rgba(70,45,105,0.55)]">
            <Cover src={m.cover} ken />
          </div>
          {m.side[0] && (
            <div className="absolute -bottom-6 -left-5 hidden h-24 w-24 overflow-hidden rounded-full border-4 border-[var(--t-surface)] shadow-lg sm:block">
              <div className="relative h-full w-full">
                <Cover src={m.side[0]} />
              </div>
            </div>
          )}
          <Sparkle className="t-twinkle absolute -right-4 top-8 h-5 w-5 text-[var(--t-accent)]" />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Atelier — magazine cover, vermilion rules, oversized serif          */
/* ------------------------------------------------------------------ */

function HeroAtelier(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 pb-16 pt-6 sm:px-8 sm:pb-20 sm:pt-8">
      <div className="mx-auto max-w-6xl">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--t-ink)]/20 pb-4 text-[10px] font-semibold uppercase tracking-[0.28em] text-[var(--t-ink)]/70">
          <span className="truncate">{m.occasion || "The celebration issue"}</span>
          <span className="hidden sm:inline">The Celebration Issue</span>
          <span className="whitespace-nowrap">{m.dateText || "Save the date"}</span>
        </div>
        <div className="mt-8 grid gap-8 sm:mt-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:gap-12">
          <div className="t-stagger">
            <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-[var(--t-accent)]">The cover story</p>
            <h1 className="t-display mt-3 font-[family-name:var(--t-display)] text-[3.1rem] leading-[0.94] tracking-[-0.03em] text-[var(--t-ink)] sm:text-7xl lg:text-[5.4rem]">
              <Names m={m} amp="text-[var(--t-accent)]" />
            </h1>
            <div className="mt-6 h-1.5 w-24 bg-[var(--t-accent)]" />
            {hasText(m.tagline) && (
              <p className="mt-6 max-w-lg text-[15px] leading-relaxed text-[var(--t-muted)]">{m.tagline}</p>
            )}
            <Meta m={m} className="mt-5" />
            <div className="mt-8 [&>div]:justify-start">
              <Anchors m={m} tone="outline" />
            </div>
          </div>
          <div className="relative sm:pl-6 lg:pl-0">
            <div className="pointer-events-none absolute bottom-6 left-0 hidden h-[70%] w-[66%] bg-[var(--t-accent)] sm:block" aria-hidden="true" />
            <div className="relative aspect-[4/5] overflow-hidden bg-[var(--t-accent-soft)]">
              <Cover src={m.cover} ken />
            </div>
            <p className="absolute -bottom-3 right-2 bg-[var(--t-bg)] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.24em] text-[var(--t-ink)]">
              {m.dateText || "The big day"}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Cascade — diagonal split, full-bleed photo + bronze panel           */
/* ------------------------------------------------------------------ */

function HeroCascade(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)]">
      <div className="grid lg:min-h-[100svh] lg:grid-cols-[1.05fr_0.95fr]">
        <div className="relative h-[54svh] min-h-[340px] overflow-hidden [clip-path:polygon(0_0,100%_0,100%_92%,0_100%)] lg:h-auto lg:[clip-path:polygon(0_0,100%_0,84%_100%,0_100%)]">
          <Cover src={m.cover} ken />
          <div className="absolute inset-0 bg-gradient-to-t from-black/25 to-transparent" aria-hidden="true" />
        </div>
        <div className="relative flex items-center px-5 pb-14 pt-8 sm:px-10 lg:-ml-10 lg:py-16 lg:pl-4 lg:pr-12">
          <div className="t-stagger w-full max-w-md">
            <Eyebrow className="text-[var(--t-accent)]">{m.occasion || "With joy"}</Eyebrow>
            <h1 className="t-display mt-4 font-[family-name:var(--t-display)] text-5xl leading-[1.02] text-[var(--t-ink)] sm:text-6xl">
              <Names m={m} amp="italic text-[var(--t-accent)]" />
            </h1>
            <span className="mt-6 block h-px w-20 bg-[var(--t-accent)]/70" aria-hidden="true" />
            {hasText(m.tagline) && (
              <p className="mt-5 text-[15px] leading-relaxed text-[var(--t-muted)]">{m.tagline}</p>
            )}
            <Meta m={m} className="mt-5" />
            <div className="mt-8 [&>div]:justify-start">
              <Anchors m={m} tone="outline" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Vows — centred invitation card, double gold rule                    */
/* ------------------------------------------------------------------ */

function HeroVows(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-4 py-12 sm:px-8 sm:py-20">
      <div className="pointer-events-none absolute inset-0 t-dot-grid opacity-[0.35] text-[var(--t-accent)]" aria-hidden="true" />
      <div className="relative mx-auto max-w-2xl">
        <div className="relative border border-[var(--t-accent)]/60 bg-[var(--t-surface)] px-6 py-12 text-center shadow-[0_30px_70px_-45px_rgba(60,40,10,0.45)] sm:px-14 sm:py-16">
          <div className="pointer-events-none absolute inset-2 border border-[var(--t-accent)]/30" aria-hidden="true" />
          <div className="pointer-events-none absolute left-1/2 top-3 h-2.5 w-2.5 -translate-x-1/2 rotate-45 bg-[var(--t-surface)]" aria-hidden="true">
            <span className="block h-full w-full border border-[var(--t-accent)]/60 bg-[var(--t-bg)]" />
          </div>
          <MemoriesChip m={m} />
          <Eyebrow className="mt-4 text-[var(--t-accent)]">{m.occasion || "Together with their families"}</Eyebrow>
          <h1 className="t-display mt-5 font-[family-name:var(--t-display)] text-[2.75rem] leading-[1.05] text-[var(--t-ink)] sm:text-6xl">
            <Names m={m} amp="italic text-[var(--t-accent)]" />
          </h1>
          <p className="mt-4 font-[family-name:var(--t-display)] text-lg italic text-[var(--t-accent)]" aria-hidden="true">
            ❦
          </p>
          {hasText(m.tagline) && (
            <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-[var(--t-muted)]">{m.tagline}</p>
          )}
          <div className="mx-auto my-6 flex max-w-[200px] items-center gap-3 text-[var(--t-accent)]" aria-hidden="true">
            <span className="h-px flex-1 bg-current opacity-50" />
            <span className="h-1.5 w-1.5 rotate-45 bg-current" />
            <span className="h-px flex-1 bg-current opacity-50" />
          </div>
          <Meta m={m} />
          <div className="mt-7 [&>div]:justify-center">
            <Anchors m={m} />
          </div>
          {(m.side[0] || m.side[1]) && (
            <div className="mt-9 flex items-center justify-center gap-4">
              {[m.side[0], m.side[1]].filter(Boolean).map((src, i) => (
                <div key={i} className="relative h-16 w-16 overflow-hidden rounded-full border border-[var(--t-accent)]/50 bg-[var(--t-accent-soft)] p-1 sm:h-20 sm:w-20">
                  <div className="relative h-full w-full overflow-hidden rounded-full">
                    <Cover src={src} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Gilded — milestone noir, giant numeral, champagne shimmer           */
/* ------------------------------------------------------------------ */

function HeroGilded(props: HeroProps) {
  const m = heroModel(props);
  const numeral = m.c.age.trim();
  return (
    <section className="t-hero relative isolate flex min-h-[100svh] flex-col items-center justify-center overflow-hidden bg-[var(--t-bg)] px-5 pb-20 pt-20 text-center sm:px-8">
      <div
        className="pointer-events-none absolute inset-0 -z-10 opacity-90"
        style={{ background: "radial-gradient(ellipse 60% 50% at 50% 38%, var(--t-accent-soft) 0%, transparent 70%)" }}
        aria-hidden="true"
      />
      <Particles count={8} />
      {numeral && (
        <span
          className="t-gild pointer-events-none absolute left-1/2 top-1/2 -z-10 -translate-x-1/2 -translate-y-[58%] select-none whitespace-nowrap font-[family-name:var(--t-display)] text-[46vw] leading-none opacity-[0.32] lg:text-[28rem]"
          aria-hidden="true"
        >
          {numeral}
        </span>
      )}
      <div className="t-stagger relative flex flex-col items-center">
        <MemoriesChip m={m} light />
        <Eyebrow className="mt-4 text-[var(--t-accent)]">{m.occasion || "A milestone celebration"}</Eyebrow>
        <div className="relative mt-6 w-[62%] max-w-[260px] sm:max-w-[300px]">
          <div className="pointer-events-none absolute -inset-2 rounded-[999px_999px_28px_28px] border border-[var(--t-accent)]/50" aria-hidden="true" />
          <div className="relative aspect-[3/4] overflow-hidden rounded-[999px_999px_24px_24px] border border-[var(--t-accent)]/70 shadow-[0_40px_90px_-40px_rgba(0,0,0,0.8)]">
            <Cover src={m.cover} ken />
          </div>
          <Sparkle className="t-twinkle absolute -right-5 top-10 h-5 w-5 text-[var(--t-accent)]" />
        </div>
        <h1 className="t-display mt-8 font-[family-name:var(--t-display)] text-4xl leading-[1.05] text-[var(--t-ink)] sm:text-5xl lg:text-6xl">
          <Names m={m} amp="italic text-[var(--t-accent)]" />
        </h1>
        {hasText(m.tagline) && (
          <p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-[var(--t-muted)]">{m.tagline}</p>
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
/* Muse — berry editorial masthead, sweeping name, stamp               */
/* ------------------------------------------------------------------ */

function HeroMuse(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 pb-16 pt-14 sm:px-8 sm:pb-24 sm:pt-16">
      <div className="pointer-events-none absolute -right-24 top-10 -z-10 h-72 w-72 rounded-full bg-[var(--t-accent-soft)] blur-3xl" aria-hidden="true" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[1.08fr_0.92fr] lg:gap-14">
        <div className="t-stagger order-2 text-center lg:order-1 lg:text-left">
          <div className="flex items-center justify-center gap-3 lg:justify-start">
            <span className="h-px w-8 bg-[var(--t-accent)]" aria-hidden="true" />
            <Eyebrow className="text-[var(--t-accent)]">{m.occasion || "The celebration issue"}</Eyebrow>
          </div>
          <h1 className="t-display mt-5 font-[family-name:var(--t-display)] text-[3.3rem] leading-[0.95] tracking-[-0.02em] text-[var(--t-ink)] sm:text-7xl lg:text-[5.2rem]">
            <span className="block italic text-[var(--t-accent)]">{m.primary}</span>
            {m.secondary && <span className="mt-1 block">{m.secondary}</span>}
          </h1>
          {hasText(m.tagline) && (
            <p className="mx-auto mt-6 max-w-md text-[15px] leading-relaxed text-[var(--t-muted)] lg:mx-0">{m.tagline}</p>
          )}
          <Meta m={m} className="mt-5" />
          <div className="mt-8 [&>div]:justify-center lg:[&>div]:justify-start">
            <Anchors m={m} tone="outline" />
          </div>
        </div>
        <div className="relative order-1 mx-auto w-full max-w-[320px] sm:max-w-sm lg:order-2">
          <div className="relative ml-3 aspect-[4/5] overflow-hidden rounded-[1.6rem] sm:ml-6">
            <Cover src={m.cover} ken />
          </div>
          <div className="pointer-events-none absolute -left-1 -top-3 h-[104%] w-[104%] rounded-[1.6rem] border border-[var(--t-accent)]/45" aria-hidden="true" />
          <div className="absolute -bottom-4 -left-2 flex h-20 w-20 rotate-[-8deg] items-center justify-center rounded-full border border-[var(--t-accent)] bg-[var(--t-bg)] font-[family-name:var(--t-display)] text-lg text-[var(--t-accent)] shadow-md sm:h-24 sm:w-24 sm:text-xl">
            {m.monogram}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Onyx — dark split screen, amber date block                          */
/* ------------------------------------------------------------------ */

function HeroOnyx(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)]">
      <div className="grid lg:min-h-[100svh] lg:grid-cols-[1.05fr_0.95fr]">
        <div className="relative z-10 flex items-center px-5 pb-4 pt-16 sm:px-10 lg:py-16 lg:pl-14 lg:pr-8">
          <div className="t-stagger w-full max-w-lg">
            <div className="flex items-center gap-3">
              <span className="h-2.5 w-2.5 bg-[var(--t-accent)]" aria-hidden="true" />
              <Eyebrow className="text-[var(--t-muted)]">{m.occasion || "Celebration"}</Eyebrow>
            </div>
            <h1 className="t-display mt-5 font-[family-name:var(--t-display)] text-5xl font-semibold uppercase leading-[0.95] tracking-[-0.01em] text-[var(--t-ink)] sm:text-6xl lg:text-7xl">
              <Names m={m} amp="text-[var(--t-accent)]" />
            </h1>
            {hasText(m.tagline) && (
              <p className="mt-6 max-w-md text-[15px] leading-relaxed text-[var(--t-muted)]">{m.tagline}</p>
            )}
            <div className="mt-8 flex flex-wrap items-center gap-4">
              {m.dateText && (
                <div className="border border-[var(--t-accent)]/60 bg-[var(--t-accent)] px-5 py-3 text-[var(--t-on-accent)]">
                  <p className="text-[10px] font-bold uppercase tracking-[0.24em] opacity-80">The date</p>
                  <p className="mt-1 font-[family-name:var(--t-display)] text-xl leading-none">{m.dateText}</p>
                </div>
              )}
              {m.c.location.trim() && (
                <div className="max-w-[180px] border-l-2 border-[var(--t-accent)] pl-4 text-[12px] font-semibold uppercase tracking-[0.2em] text-[var(--t-ink)]">
                  {m.c.location.trim()}
                </div>
              )}
            </div>
            <div className="mt-8 [&>div]:justify-start">
              <Anchors m={m} />
            </div>
          </div>
        </div>
        <div className="relative min-h-[340px] overflow-hidden lg:min-h-full">
          <Cover src={m.cover} ken />
          <div className="absolute inset-0 bg-gradient-to-t from-[var(--t-bg)]/60 via-transparent to-transparent lg:bg-gradient-to-r lg:from-[var(--t-bg)]/50" aria-hidden="true" />
          <div className="absolute bottom-6 right-5 flex items-center gap-2 bg-[var(--t-bg)]/85 px-4 py-2 backdrop-blur sm:right-8">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--t-accent)]" aria-hidden="true" />
            <span className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[var(--t-ink)]">
              {m.monogram} · {m.occasion || "Celebration"}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Evermore — then-and-now diptych                                     */
/* ------------------------------------------------------------------ */

function HeroEvermore(props: HeroProps) {
  const m = heroModel(props);
  const second = m.side[0] || m.cover;
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 py-16 text-center sm:px-8 sm:py-24">
      <div className="pointer-events-none absolute left-1/2 top-10 -z-10 h-72 w-72 -translate-x-1/2 rounded-full bg-[var(--t-accent-soft)]/70 blur-3xl" aria-hidden="true" />
      <div className="t-stagger relative mx-auto max-w-4xl">
        <MemoriesChip m={m} />
        <Eyebrow className="mt-4 text-[var(--t-accent)]">{m.occasion || "Still choosing each other"}</Eyebrow>
        <h1 className="t-display mt-4 font-[family-name:var(--t-display)] text-5xl leading-[1.02] text-[var(--t-ink)] sm:text-6xl md:text-7xl">
          <Names m={m} amp="italic text-[var(--t-accent)]" />
        </h1>
        {hasText(m.tagline) && (
          <p className="mx-auto mt-5 max-w-lg text-[15px] leading-relaxed text-[var(--t-muted)]">{m.tagline}</p>
        )}
        <div className="mt-10 flex items-end justify-center gap-3 sm:gap-6">
          <div className="relative w-[44%] max-w-[250px] -rotate-2 bg-[var(--t-surface)] p-2 pb-7 shadow-[0_24px_50px_-30px_rgba(80,40,30,0.55)] sm:p-3 sm:pb-9">
            <div className="relative aspect-[4/5] overflow-hidden">
              <Cover src={m.cover} ken />
            </div>
            <p className="mt-3 font-[family-name:var(--t-display)] text-[11px] italic text-[var(--t-muted)] sm:text-sm">Then</p>
          </div>
          <Sparkle className="mb-[28%] h-5 w-5 shrink-0 text-[var(--t-accent)]" />
          <div className="relative w-[44%] max-w-[250px] rotate-2 bg-[var(--t-surface)] p-2 pb-7 shadow-[0_24px_50px_-30px_rgba(80,40,30,0.55)] sm:p-3 sm:pb-9">
            <div className="relative aspect-[4/5] overflow-hidden">
              <Cover src={second} ken />
            </div>
            <p className="mt-3 font-[family-name:var(--t-display)] text-[11px] italic text-[var(--t-muted)] sm:text-sm">Now</p>
          </div>
        </div>
        <Meta m={m} className="mt-9" />
        <div className="mt-7">
          <Anchors m={m} />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Jubilee — royal blue band, gold arch straddling the fold            */
/* ------------------------------------------------------------------ */

function HeroJubilee(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] pb-16 sm:pb-20">
      <div className="relative bg-[var(--t-ink)] px-5 pb-32 pt-16 text-center sm:px-8 sm:pb-36 sm:pt-20">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-[var(--t-accent)]" aria-hidden="true" />
        <div className="t-stagger relative mx-auto max-w-3xl">
          <Eyebrow className="text-[var(--t-accent)]">{m.occasion || "A golden milestone"}</Eyebrow>
          <h1 className="t-display mt-4 font-[family-name:var(--t-display)] text-5xl leading-[1.04] text-[var(--t-surface)] sm:text-6xl md:text-7xl">
            <Names m={m} amp="text-[var(--t-accent)]" />
          </h1>
          {hasText(m.tagline) && (
            <p className="mx-auto mt-4 max-w-lg text-[15px] leading-relaxed text-[var(--t-surface)]/75">{m.tagline}</p>
          )}
        </div>
      </div>
      <div className="relative mx-auto -mt-28 w-[58%] max-w-[290px] sm:-mt-32 sm:max-w-[320px]">
        <div className="pointer-events-none absolute -inset-2 rounded-t-full border border-[var(--t-accent)]/60" aria-hidden="true" />
        <div className="relative aspect-[4/5] overflow-hidden rounded-t-full border-4 border-[var(--t-accent)] bg-[var(--t-accent-soft)] shadow-[0_34px_70px_-32px_rgba(20,20,40,0.6)]">
          <Cover src={m.cover} ken />
        </div>
        <div className="absolute -left-5 top-10 flex h-16 w-16 items-center justify-center rounded-full border border-[var(--t-accent)] bg-[var(--t-bg)] font-[family-name:var(--t-display)] text-base text-[var(--t-ink)] shadow-md sm:-left-9 sm:h-20 sm:w-20 sm:text-xl">
          {m.monogram}
        </div>
      </div>
      <div className="mt-9 px-5 text-center sm:px-8">
        <Meta m={m} />
        <div className="mt-7">
          <Anchors m={m} tone="outline" />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Promise — ruby & ivory, interlocking rings                          */
/* ------------------------------------------------------------------ */

function HeroPromise(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 pb-16 pt-14 sm:px-8 sm:pb-24 sm:pt-20">
      <Rings className="pointer-events-none absolute -bottom-10 -left-12 -z-10 h-auto w-72 text-[var(--t-accent)] opacity-[0.12] sm:w-[26rem]" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
        <div className="t-stagger">
          <Rings className="h-11 w-auto text-[var(--t-accent)]" />
          <Eyebrow className="mt-5 text-[var(--t-accent)]">{m.occasion || "Will you marry me"}</Eyebrow>
          <h1 className="t-display mt-4 font-[family-name:var(--t-display)] text-5xl leading-[1.02] text-[var(--t-ink)] sm:text-6xl lg:text-7xl">
            <Names m={m} amp="italic text-[var(--t-accent)]" />
          </h1>
          {hasText(m.tagline) && (
            <p className="mt-5 max-w-md text-[15px] leading-relaxed text-[var(--t-muted)]">{m.tagline}</p>
          )}
          <Meta m={m} className="mt-5" />
          <div className="mt-8 [&>div]:justify-start">
            <Anchors m={m} />
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-[330px] lg:max-w-sm">
          <div className="pointer-events-none absolute -bottom-5 -right-5 h-[78%] w-[78%] rounded-[2rem] bg-[var(--t-accent-soft)]" aria-hidden="true" />
          <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] shadow-[0_34px_80px_-38px_rgba(120,40,50,0.55)]">
            <Cover src={m.cover} ken />
          </div>
          <div className="absolute -left-4 top-6 -rotate-3 rounded-full bg-[var(--t-surface)] px-4 py-2 font-[family-name:var(--t-display)] text-sm italic text-[var(--t-accent)] shadow-md">
            Just engaged
          </div>
        </div>
      </div>
    </section>
  );
}

export const LUXE_HEROES = {
  reverie: HeroReverie,
  atelier: HeroAtelier,
  cascade: HeroCascade,
  vows: HeroVows,
  gilded: HeroGilded,
  muse: HeroMuse,
  onyx: HeroOnyx,
  evermore: HeroEvermore,
  jubilee: HeroJubilee,
  promise: HeroPromise,
} satisfies Partial<Record<TemplateDef["hero"], (props: HeroProps) => ReactNode>>;
