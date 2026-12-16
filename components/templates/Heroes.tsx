import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import type { TemplateDef } from "@/lib/templates";
import type { SiteRenderData } from "@/lib/types";
import { formatEventDate } from "@/lib/format";
import { coverImageOf, displayNames, hasText, monogramOf, sideImagesOf } from "./utils";

export type HeroAnchors = { events: boolean; gallery: boolean; rsvp: boolean };

type HeroProps = {
  data: SiteRenderData;
  template: TemplateDef;
  memories: boolean;
  anchors: HeroAnchors;
};

function heroModel({ data, memories, anchors }: HeroProps) {
  const c = data.content;
  const names = displayNames(data);
  const cover = coverImageOf(data);
  const side = sideImagesOf(data, 2);
  const couple = Boolean(c.brideName.trim() || c.groomName.trim());
  const title = c.title.trim() || names.primary || "A Celebration";
  const primary = couple ? names.primary : title;
  const secondary = couple ? names.secondary : "";
  const dateText = formatEventDate(c.date);
  const meta = [dateText, c.location.trim()].filter(Boolean);
  const occasion = data.occasionName || "";
  const tagline = memories
    ? c.thankYouMessage.trim() || "A look back at the moments we will keep forever."
    : c.tagline.trim() || c.description.trim();
  const monogram = monogramOf(couple ? `${names.primary} ${names.secondary}` : title);
  return {
    c,
    couple,
    title,
    primary,
    secondary,
    cover,
    side,
    dateText,
    meta,
    occasion,
    tagline,
    monogram,
    anchors,
    memories,
    description: c.description.trim(),
  };
}

type Model = ReturnType<typeof heroModel>;

function Cover({ src, className = "", style, ken = false }: { src: string; className?: string; style?: CSSProperties; ken?: boolean }) {
  if (!src) {
    return (
      <div
        className={`flex items-center justify-center bg-[var(--t-accent-soft)] text-[var(--t-accent)] ${className}`}
        style={style}
      >
        <span className="t-display text-5xl opacity-60">✦</span>
      </div>
    );
  }
  return (
    <Image
      src={src}
      alt=""
      fill
      sizes="(max-width: 768px) 100vw, 50vw"
      priority
      className={`object-cover ${ken ? "t-kenburns" : ""} ${className}`}
      style={style}
    />
  );
}

/** Floating champagne light particles for cinematic luxury heroes. */
function Particles({ count = 7 }: { count?: number }) {
  const spots = [
    { left: "12%", top: "22%", size: 7, delay: "0s" },
    { left: "26%", top: "68%", size: 5, delay: "1.4s" },
    { left: "44%", top: "16%", size: 6, delay: "2.6s" },
    { left: "63%", top: "74%", size: 8, delay: "0.8s" },
    { left: "78%", top: "30%", size: 5, delay: "3.2s" },
    { left: "88%", top: "60%", size: 7, delay: "1.9s" },
    { left: "54%", top: "48%", size: 4, delay: "2.2s" },
    { left: "8%", top: "52%", size: 5, delay: "3.6s" },
    { left: "70%", top: "12%", size: 4, delay: "0.4s" },
  ];
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {spots.slice(0, count).map((s, i) => (
        <span
          key={i}
          className="t-particle"
          style={{ left: s.left, top: s.top, width: s.size, height: s.size, animationDelay: s.delay }}
        />
      ))}
    </div>
  );
}

/** Animated scroll cue for full-bleed heroes. */
function ScrollCue({ light = true }: { light?: boolean }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-5 flex justify-center" aria-hidden="true">
      <span
        className={`t-cue flex h-9 w-5 items-start justify-center rounded-full border pt-1.5 ${
          light ? "border-white/50" : "border-[var(--t-accent)]/60"
        }`}
      >
        <span className={`h-1.5 w-1 rounded-full ${light ? "bg-white/80" : "bg-[var(--t-accent)]"}`} />
      </span>
    </div>
  );
}

/** Shimmering gold hairline with a centre diamond. */
function GildDivider({ className = "" }: { className?: string }) {
  return (
    <div className={`mx-auto flex items-center justify-center gap-3 text-[var(--t-accent-soft)] ${className}`}>
      <span className="t-gild-line t-draw h-px w-16 sm:w-24" />
      <span className="t-twinkle text-xs">✦</span>
      <span className="t-gild-line t-draw h-px w-16 sm:w-24" />
    </div>
  );
}

function Anchors({ m, tone = "accent" }: { m: Model; tone?: "accent" | "light" | "outline" }) {
  const base =
    tone === "light"
      ? "border border-white/50 text-white hover:bg-white hover:text-black"
      : tone === "outline"
        ? "border border-[var(--t-accent)] text-[var(--t-accent)] hover:bg-[var(--t-accent)] hover:text-[var(--t-on-accent)]"
        : "bg-[var(--t-accent)] text-[var(--t-on-accent)] hover:opacity-90";
  const items: ReactNode[] = [];
  if (m.anchors.events) {
    items.push(
      <a key="events" href="#events" className={`inline-flex items-center justify-center rounded-full px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] transition ${base}`}>
        {m.memories ? "The celebration" : "View schedule"}
      </a>,
    );
  }
  if (m.anchors.gallery) {
    items.push(
      <a key="gallery" href="#gallery" className={`inline-flex items-center justify-center rounded-full px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] transition ${base}`}>
        {m.memories ? "View memories" : "View gallery"}
      </a>,
    );
  }
  if (m.anchors.rsvp && !m.memories) {
    items.push(
      <a key="rsvp" href="#rsvp" className={`inline-flex items-center justify-center rounded-full px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] transition ${base}`}>
        RSVP
      </a>,
    );
  }
  if (items.length === 0) return null;
  return <div className="flex flex-wrap items-center justify-center gap-3">{items}</div>;
}

function MemoriesChip({ m, light = false }: { m: Model; light?: boolean }) {
  if (!m.memories) return null;
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] ${
        light ? "bg-white/15 text-white backdrop-blur" : "bg-[var(--t-accent)] text-[var(--t-on-accent)]"
      }`}
    >
      Memories · {m.dateText || "With love"}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* 1. AURELIA — cinematic full-bleed cover with an ivory frame card    */
/* ------------------------------------------------------------------ */
function HeroAurelia(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate flex min-h-[100svh] items-center justify-center overflow-hidden px-4 py-16 sm:px-8">
      <div className="absolute -inset-[8%] -z-10" data-parallax="0.06">
        <Cover src={m.cover} ken />
        <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/30 to-black/60" />
      </div>
      <Particles count={6} />
      <div data-tilt className="relative w-full max-w-2xl border border-white/40 bg-[var(--t-bg)]/95 px-6 py-10 text-center shadow-[0_30px_80px_-30px_rgba(0,0,0,0.6)] backdrop-blur-sm sm:px-12 sm:py-14">
        <div className="pointer-events-none absolute inset-2 border border-[var(--t-accent)]/40" />
        <div className="t-stagger relative">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-[var(--t-accent)] font-[family-name:var(--t-display)] text-lg text-[var(--t-accent)]">
            {m.monogram}
          </div>
          <MemoriesChip m={m} />
          <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.34em] text-[var(--t-muted)]">
            {m.memories ? "With gratitude" : m.occasion ? `Together with joy · ${m.occasion}` : "Together with joy"}
          </p>
          <h1 className="t-display mt-4 font-[family-name:var(--t-display)] text-5xl leading-[1.02] text-[var(--t-ink)] sm:text-6xl md:text-7xl">
            {m.secondary ? (
              <>
                {m.primary}
                <span className="mx-2 block text-3xl text-[var(--t-accent)] sm:inline sm:text-4xl">&amp;</span>
                {m.secondary}
              </>
            ) : (
              m.primary
            )}
          </h1>
          <GildDivider className="my-6" />
          {hasText(m.tagline) && (
            <p className="mx-auto max-w-lg text-[15px] leading-relaxed text-[var(--t-muted)]">{m.tagline}</p>
          )}
          {m.meta.length > 0 && (
            <p className="mt-5 text-[12px] font-semibold uppercase tracking-[0.28em] text-[var(--t-ink)]">
              {m.meta.join("  ·  ")}
            </p>
          )}
          <div className="mt-8">
            <Anchors m={m} />
          </div>
        </div>
      </div>
      <ScrollCue />
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 2. LUMEN — split-screen minimalist editorial                        */
/* ------------------------------------------------------------------ */
function HeroLumen(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="grid min-h-[100svh] grid-cols-1 md:grid-cols-2">
      <div className="flex flex-col justify-between px-6 pb-10 pt-10 sm:px-12 md:px-16 lg:px-20">
        <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.3em] text-[var(--t-muted)]">
          <span>{m.occasion || "Invitation"}</span>
          <span className="hidden sm:inline">{m.monogram}</span>
        </div>
        <div className="t-stagger py-12">
          <MemoriesChip m={m} />
          <h1 className="t-display mt-4 font-[family-name:var(--t-display)] text-[2.7rem] leading-[1.05] tracking-tight text-[var(--t-ink)] sm:text-6xl lg:text-7xl">
            {m.secondary ? (
              <>
                {m.primary}
                <span className="block">
                  <span className="mr-3 text-[var(--t-accent)] italic">&amp;</span>
                  {m.secondary}
                </span>
              </>
            ) : (
              m.primary
            )}
          </h1>
          {hasText(m.tagline) && (
            <p className="mt-6 max-w-md text-[15px] leading-relaxed text-[var(--t-muted)]">{m.tagline}</p>
          )}
          {m.meta.length > 0 && (
            <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-3 border-t border-[var(--t-line)] pt-5 text-sm">
              {m.dateText && (
                <div>
                  <dt className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[var(--t-muted)]">When</dt>
                  <dd className="mt-1 font-medium text-[var(--t-ink)]">{m.dateText}</dd>
                </div>
              )}
              {m.c.location.trim() && (
                <div>
                  <dt className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[var(--t-muted)]">Where</dt>
                  <dd className="mt-1 font-medium text-[var(--t-ink)]">{m.c.location}</dd>
                </div>
              )}
            </dl>
          )}
          <div className="mt-9 [&>div]:justify-start">
            <Anchors m={m} tone="outline" />
          </div>
        </div>
        <p className="text-[10px] uppercase tracking-[0.3em] text-[var(--t-muted)]">
          {m.memories ? "Thank you for celebrating" : "You are warmly invited"}
        </p>
      </div>
      <div className="relative min-h-[55svh] md:min-h-0">
        <Cover src={m.cover} ken />
        {m.side[0] && (
          <div className="absolute bottom-6 left-6 hidden h-32 w-24 overflow-hidden rounded-sm border-4 border-[var(--t-bg)] shadow-xl md:block lg:h-40 lg:w-32">
            <Cover src={m.side[0]} />
          </div>
        )}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 3. ADAEZE — bold Ankara colour-block hero                           */
/* ------------------------------------------------------------------ */
function HeroAdaeze(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="relative overflow-hidden">
      <div className="t-diagonal h-5 bg-[var(--t-accent)] text-[var(--t-bg)] opacity-90 sm:h-7" />
      <div className="relative grid items-stretch gap-0 bg-[var(--t-accent)] text-[var(--t-on-accent)] md:grid-cols-[1.05fr_1fr]">
        <div className="t-dot-grid absolute inset-0 text-[var(--t-on-accent)] opacity-[0.08]" />
        <div className="t-stagger relative z-10 flex flex-col justify-center px-6 py-14 sm:px-12 md:px-14 md:py-20 lg:px-20">
          <MemoriesChip m={m} light />
          <p className="mt-3 inline-flex w-fit items-center gap-2 rounded-full bg-[var(--t-accent-soft)] px-4 py-1.5 text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--t-bg)]">
            {m.occasion || "Celebration"}
          </p>
          <h1 className="t-display mt-5 font-[family-name:var(--t-display)] text-5xl leading-[1.02] sm:text-6xl lg:text-7xl">
            {m.secondary ? (
              <>
                {m.primary}
                <span className="mx-2 inline-block text-[var(--t-accent-soft)]">&amp;</span>
                {m.secondary}
              </>
            ) : (
              m.primary
            )}
          </h1>
          {hasText(m.tagline) && (
            <p className="mt-5 max-w-md text-base leading-relaxed opacity-90">{m.tagline}</p>
          )}
          {m.meta.length > 0 && (
            <p className="mt-6 inline-flex w-fit items-center gap-2 rounded-full bg-[var(--t-on-accent)]/10 px-4 py-2 text-[11px] font-bold uppercase tracking-[0.2em]">
              {m.meta.join("  ·  ")}
            </p>
          )}
          <div className="mt-8 [&>div]:justify-start">
            <Anchors m={m} tone="light" />
          </div>
        </div>
        <div className="relative z-10 flex items-center justify-center px-6 pb-12 md:px-10 md:py-16">
          <div className="relative w-full max-w-sm">
            <div className="absolute -left-4 -top-4 h-full w-full rounded-[2rem] bg-[var(--t-accent-soft)]" />
            <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] border-4 border-[var(--t-bg)] shadow-2xl">
              <Cover src={m.cover} ken />
            </div>
            {m.side[0] && (
              <div className="absolute -bottom-6 -right-4 h-28 w-24 overflow-hidden rounded-2xl border-4 border-[var(--t-bg)] shadow-xl sm:h-36 sm:w-28">
                <Cover src={m.side[0]} />
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="t-diagonal h-5 rotate-180 bg-[var(--t-accent-soft)] text-[var(--t-bg)] opacity-90 sm:h-7" />
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 4. ROSALIE — arched romantic floral cover                           */
/* ------------------------------------------------------------------ */
function HeroRosalie(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="relative overflow-hidden px-5 pb-16 pt-12 sm:px-8 sm:pt-16">
      <Sprig className="pointer-events-none absolute left-2 top-6 h-28 w-28 text-[var(--t-accent-soft)] opacity-70 sm:left-8 sm:h-40 sm:w-40" flip />
      <Sprig className="t-float pointer-events-none absolute right-2 top-6 h-28 w-28 text-[var(--t-accent-soft)] opacity-70 sm:right-8 sm:h-40 sm:w-40" />
      <Sprig className="pointer-events-none absolute bottom-4 left-1/2 hidden h-24 w-24 -translate-x-1/2 rotate-180 text-[var(--t-accent)] opacity-40 sm:block" />
      <div className="t-stagger relative mx-auto max-w-4xl text-center">
        <MemoriesChip m={m} />
        <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.34em] text-[var(--t-muted)]">
          {m.occasion || "You are invited"}
        </p>
        <h1 className="t-script mt-2 font-[family-name:var(--t-script)] text-6xl leading-[1.1] text-[var(--t-accent)] sm:text-7xl md:text-8xl">
          {m.secondary ? (
            <>
              {m.primary} <span className="t-display text-4xl text-[var(--t-ink)] sm:text-5xl">&amp;</span> {m.secondary}
            </>
          ) : (
            m.primary
          )}
        </h1>
        <div className="relative mx-auto mt-8 w-full max-w-[290px] sm:max-w-sm">
          <div className="absolute -inset-2 rounded-t-full border border-[var(--t-accent)]/50" />
          <div className="relative aspect-[4/5] overflow-hidden rounded-t-full border-[6px] border-[var(--t-surface)] shadow-[0_30px_60px_-30px_rgba(120,60,70,0.5)]">
            <Cover src={m.cover} ken />
          </div>
          {m.side[1] && (
            <div className="absolute -right-8 bottom-8 hidden h-24 w-24 overflow-hidden rounded-full border-4 border-[var(--t-surface)] shadow-lg sm:block">
              <Cover src={m.side[1]} />
            </div>
          )}
        </div>
        {hasText(m.tagline) && (
          <p className="t-display mx-auto mt-7 max-w-lg text-lg italic leading-relaxed text-[var(--t-ink)] sm:text-xl">
            {m.tagline}
          </p>
        )}
        {m.meta.length > 0 && (
          <p className="mt-4 text-[12px] font-semibold uppercase tracking-[0.28em] text-[var(--t-muted)]">
            {m.meta.join("  ·  ")}
          </p>
        )}
        <div className="mt-8">
          <Anchors m={m} />
        </div>
      </div>
    </section>
  );
}

function Sprig({ className, flip = false }: { className?: string; flip?: boolean }) {
  return (
    <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" className={className} style={flip ? { transform: "scaleX(-1)" } : undefined} aria-hidden="true">
      <path d="M10 110C30 80 55 50 100 20" />
      <path d="M36 80c-14-4-18-16-14-26 12 2 20 12 14 26ZM52 62c-12-6-13-18-7-27 11 4 16 15 7 27ZM70 44c-10-7-9-19-2-27 10 6 13 18 2 27ZM46 88c4-12 16-17 26-14-2 12-12 20-26 14ZM64 70c6-11 19-14 28-9-4 11-15 17-28 9ZM84 52c7-9 19-10 27-4-6 10-17 13-27 4Z" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* 5. FÊTE — playful colour blocks, rotated photo card                 */
/* ------------------------------------------------------------------ */
function HeroFete(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="relative overflow-hidden px-5 pb-20 pt-12 sm:px-8 sm:pt-16">
      <div className="t-float pointer-events-none absolute -left-16 top-10 h-48 w-48 rounded-full bg-[var(--t-accent-soft)] opacity-20" />
      <div className="t-float pointer-events-none absolute -right-12 bottom-10 h-56 w-56 rounded-full bg-[var(--t-accent)] opacity-15" style={{ animationDelay: "1.6s" }} />
      <div className="t-dot-grid pointer-events-none absolute right-8 top-6 h-24 w-32 text-[var(--t-accent)] opacity-40" />
      <div className="relative mx-auto grid max-w-5xl items-center gap-10 md:grid-cols-[1.1fr_1fr]">
        <div className="t-stagger text-center md:text-left">
          <MemoriesChip m={m} />
          <p className="mt-3 inline-block -rotate-2 rounded-full bg-[var(--t-accent-soft)] px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-white">
            {m.occasion || "It's party time"}
          </p>
          <h1 className="t-display mt-4 font-[family-name:var(--t-display)] text-5xl font-bold leading-[0.98] tracking-tight text-[var(--t-ink)] sm:text-6xl lg:text-7xl">
            {m.secondary ? (
              <>
                {m.primary} <span className="text-[var(--t-accent)]">&amp;</span> {m.secondary}
              </>
            ) : (
              m.primary
            )}
          </h1>
          {hasText(m.tagline) && (
            <p className="mx-auto mt-5 max-w-md text-base font-medium leading-relaxed text-[var(--t-muted)] md:mx-0">
              {m.tagline}
            </p>
          )}
          {m.meta.length > 0 && (
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2 md:justify-start">
              {m.dateText && (
                <span className="rounded-2xl bg-[var(--t-ink)] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[var(--t-bg)]">
                  {m.dateText}
                </span>
              )}
              {m.c.location.trim() && (
                <span className="rounded-2xl border-2 border-[var(--t-ink)] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[var(--t-ink)]">
                  {m.c.location}
                </span>
              )}
            </div>
          )}
          <div className="mt-8 [&>div]:justify-center md:[&>div]:justify-start">
            <Anchors m={m} />
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-sm">
          <div className="absolute -left-4 -top-4 h-full w-full rotate-6 rounded-[2.2rem] bg-[var(--t-accent-soft)]" />
          <div className="relative rotate-[-3deg] overflow-hidden rounded-[2.2rem] border-[6px] border-white bg-white shadow-[0_30px_60px_-25px_rgba(0,0,0,0.35)]">
            <div className="aspect-[4/5] overflow-hidden rounded-[1.6rem]">
              <Cover src={m.cover} />
            </div>
          </div>
          <div className="absolute -bottom-5 -right-3 flex h-20 w-20 -rotate-6 items-center justify-center rounded-full bg-[var(--t-accent)] text-center text-[10px] font-extrabold uppercase leading-tight tracking-wider text-white shadow-lg sm:h-24 sm:w-24 sm:text-xs">
            {m.dateText ? m.dateText.split(" ").slice(0, 2).join(" ") : "Let's party"}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 6. LAUREL — classic stacked academic cover                          */
/* ------------------------------------------------------------------ */
function HeroLaurel(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="relative px-5 pb-16 pt-12 sm:px-8 sm:pt-16">
      <div className="t-stagger mx-auto max-w-4xl text-center">
        <div className="flex items-center justify-center gap-4 text-[var(--t-accent)]">
          <span className="h-px w-16 bg-[var(--t-accent)]/50 sm:w-28" />
          <LaurelMark className="h-6 w-6" />
          <span className="h-px w-16 bg-[var(--t-accent)]/50 sm:w-28" />
        </div>
        <div className="mt-4">
          <MemoriesChip m={m} />
        </div>
        <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.36em] text-[var(--t-muted)]">
          {m.occasion || "You are invited"}
        </p>
        <h1 className="t-display mt-4 font-[family-name:var(--t-display)] text-4xl font-semibold leading-[1.08] text-[var(--t-ink)] sm:text-5xl md:text-6xl">
          {m.secondary ? (
            <>
              {m.primary}
              <span className="mx-2 text-[var(--t-accent)]">&amp;</span>
              {m.secondary}
            </>
          ) : (
            m.primary
          )}
        </h1>
        {hasText(m.tagline) && (
          <p className="mx-auto mt-4 max-w-xl text-[15px] leading-relaxed text-[var(--t-muted)]">{m.tagline}</p>
        )}
        <div className="relative mx-auto mt-8 max-w-3xl border border-[var(--t-line)] bg-[var(--t-surface)] p-2.5 shadow-[0_25px_60px_-35px_rgba(31,43,38,0.5)] sm:p-3">
          <div className="relative aspect-[16/9] overflow-hidden">
            <Cover src={m.cover} ken />
          </div>
        </div>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[12px] font-bold uppercase tracking-[0.24em] text-[var(--t-ink)]">
          {m.dateText && <span>{m.dateText}</span>}
          {m.dateText && m.c.location.trim() && <span className="h-1 w-1 rounded-full bg-[var(--t-accent)]" />}
          {m.c.location.trim() && <span>{m.c.location}</span>}
        </div>
        <div className="mt-8">
          <Anchors m={m} />
        </div>
      </div>
    </section>
  );
}

function LaurelMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className={className} aria-hidden="true">
      <path d="M12 21c-4-3-6-7-6-12M12 21c4-3 6-7 6-12M12 21V9" />
      <path d="M6 9c1.5-.2 2.7.4 3.4 1.6M7.2 13c1.5-.3 2.8.2 3.6 1.3M18 9c-1.5-.2-2.7.4-3.4 1.6M16.8 13c-1.5-.3-2.8.2-3.6 1.3" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* 7. MERIDIAN — dark architectural corporate hero                     */
/* ------------------------------------------------------------------ */
function HeroMeridian(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="relative overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)",
          backgroundSize: "72px 72px",
          color: "var(--t-ink)",
        }}
      />
      <div className="relative mx-auto grid max-w-6xl gap-10 px-5 pb-16 pt-12 sm:px-8 sm:pt-16 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:gap-14 lg:pb-24 lg:pt-20">
        <div className="t-stagger">
          <div className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.3em] text-[var(--t-accent)]">
            <span className="t-gild-line h-px w-10" />
            <span>{m.occasion || "Event"}</span>
          </div>
          <div className="mt-4">
            <MemoriesChip m={m} />
          </div>
          <h1 className="t-display mt-4 font-[family-name:var(--t-display)] text-4xl font-semibold leading-[1.02] tracking-tight text-[var(--t-ink)] sm:text-6xl lg:text-7xl">
            {m.secondary ? (
              <>
                {m.primary}
                <span className="block text-[var(--t-accent)]">&amp; {m.secondary}</span>
              </>
            ) : (
              m.primary
            )}
          </h1>
          {hasText(m.tagline) && (
            <p className="mt-6 max-w-lg text-base leading-relaxed text-[var(--t-muted)]">{m.tagline}</p>
          )}
          <div className="mt-8 grid max-w-lg grid-cols-2 gap-px overflow-hidden border border-[var(--t-line)] bg-[var(--t-line)]">
            <div className="bg-[var(--t-surface)] px-5 py-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[var(--t-muted)]">Date</p>
              <p className="mt-1.5 font-[family-name:var(--t-display)] text-lg text-[var(--t-ink)]">{m.dateText || "To be announced"}</p>
            </div>
            <div className="bg-[var(--t-surface)] px-5 py-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[var(--t-muted)]">Location</p>
              <p className="mt-1.5 font-[family-name:var(--t-display)] text-lg text-[var(--t-ink)]">{m.c.location.trim() || "To be announced"}</p>
            </div>
          </div>
          <div className="mt-8 [&>div]:justify-start">
            <Anchors m={m} />
          </div>
        </div>
        <div className="relative">
          <div className="absolute -left-3 -top-3 h-full w-full rounded-sm border border-[var(--t-accent)]/60" />
          <div className="relative aspect-[4/5] overflow-hidden rounded-sm">
            <Cover src={m.cover} ken />
            <div className="absolute inset-0 bg-gradient-to-t from-[var(--t-bg)]/50 via-transparent to-transparent" />
          </div>
          {m.side[0] && (
            <div className="absolute -bottom-6 -left-6 hidden h-32 w-40 overflow-hidden rounded-sm border-2 border-[var(--t-accent)] shadow-2xl sm:block">
              <Cover src={m.side[0]} />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 8. HEIRLOOM — framed vintage keepsake cover                         */
/* ------------------------------------------------------------------ */
function HeroHeirloom(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="relative px-4 pb-16 pt-10 sm:px-8 sm:pt-14">
      <div className="relative mx-auto max-w-3xl border border-[var(--t-ink)]/25 bg-[var(--t-surface)] p-2 shadow-[0_30px_70px_-40px_rgba(58,44,30,0.6)] sm:p-3">
        <div className="t-stagger border border-[var(--t-ink)]/20 px-5 py-9 text-center sm:px-12 sm:py-12">
          <p className="text-[10px] font-semibold uppercase tracking-[0.4em] text-[var(--t-muted)]">
            {m.memories ? "In loving memory of the day" : "You are cordially invited"}
          </p>
          <div className="mx-auto mt-4 flex items-center justify-center gap-3 text-[var(--t-muted)]">
            <span className="h-px w-12 bg-[var(--t-muted)]/40" />
            <span className="text-xs">❦</span>
            <span className="h-px w-12 bg-[var(--t-muted)]/40" />
          </div>
          <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.3em] text-[var(--t-accent)]">
            {m.occasion || "A Celebration"}
          </p>
          <h1 className="t-display mt-3 font-[family-name:var(--t-display)] text-4xl leading-[1.1] text-[var(--t-ink)] sm:text-5xl md:text-6xl">
            {m.secondary ? (
              <>
                {m.primary}
                <span className="mx-2 text-[var(--t-accent)]">&amp;</span>
                {m.secondary}
              </>
            ) : (
              m.primary
            )}
          </h1>
          <div className="relative mx-auto mt-7 max-w-xl">
            <div className="border border-[var(--t-ink)]/20 bg-[var(--t-bg)] p-2">
              <div className="relative aspect-[4/3] overflow-hidden">
                <Cover src={m.cover} ken className="[filter:sepia(0.22)_contrast(0.96)]" />
              </div>
            </div>
            <div className="absolute -bottom-5 -right-3 flex h-16 w-16 items-center justify-center rounded-full border border-[var(--t-accent)]/60 bg-[var(--t-surface)] font-[family-name:var(--t-display)] text-sm tracking-widest text-[var(--t-accent)] shadow-md sm:-right-6 sm:h-20 sm:w-20">
              {m.monogram}
            </div>
          </div>
          {hasText(m.tagline) && (
            <p className="t-display mx-auto mt-7 max-w-lg text-base italic leading-relaxed text-[var(--t-ink)]/85 sm:text-lg">
              {m.tagline}
            </p>
          )}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] font-semibold uppercase tracking-[0.28em] text-[var(--t-muted)]">
            {m.dateText && <span>{m.dateText}</span>}
            {m.dateText && m.c.location.trim() && <span>·</span>}
            {m.c.location.trim() && <span>{m.c.location}</span>}
          </div>
          <div className="mt-8">
            <Anchors m={m} tone="outline" />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 9. MONARCH — symmetrical royal crest cover                          */
/* ------------------------------------------------------------------ */
function HeroMonarch(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate flex min-h-[100svh] items-center overflow-hidden px-4 py-16 sm:px-8">
      <div className="absolute -inset-[8%] -z-10" data-parallax="0.05">
        <Cover src={m.cover} ken className="[filter:blur(1px)_brightness(0.55)]" />
        <div className="absolute inset-0 bg-[var(--t-accent)]/85 mix-blend-multiply" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/40" />
      </div>
      <Particles count={7} />
      <div className="relative mx-auto w-full max-w-3xl border-2 border-[var(--t-accent-soft)]/80 p-2 text-center text-[var(--t-on-accent)] sm:p-3">
        <div className="t-stagger border border-[var(--t-accent-soft)]/50 px-5 py-10 sm:px-12 sm:py-14">
          <Crest className="mx-auto h-16 w-16 text-[var(--t-accent-soft)] sm:h-20 sm:w-20" monogram={m.monogram} />
          <div className="mt-4">
            <span className="inline-flex items-center gap-2 rounded-full bg-black/25 px-4 py-1.5 text-[10px] font-semibold uppercase tracking-[0.26em] text-[var(--t-accent-soft)]">
              {m.memories ? `Memories · ${m.dateText}` : m.occasion || "By royal invitation"}
            </span>
          </div>
          <h1 className="t-display mt-5 font-[family-name:var(--t-display)] text-4xl leading-[1.08] sm:text-6xl md:text-7xl">
            {m.secondary ? (
              <>
                {m.primary}
                <span className="t-gild mx-2 block text-2xl sm:inline sm:text-3xl">&amp;</span>
                {m.secondary}
              </>
            ) : (
              m.primary
            )}
          </h1>
          <GildDivider className="mt-6 max-w-xs" />
          {hasText(m.tagline) && (
            <p className="mx-auto mt-5 max-w-lg text-[15px] leading-relaxed text-white/85">{m.tagline}</p>
          )}
          {m.meta.length > 0 && (
            <p className="mt-5 text-[12px] font-semibold uppercase tracking-[0.3em] text-[var(--t-accent-soft)]">
              {m.meta.join("  ·  ")}
            </p>
          )}
          <div className="mt-8">
            <Anchors m={m} tone="light" />
          </div>
        </div>
      </div>
      <ScrollCue />
    </section>
  );
}

function Crest({ className, monogram }: { className?: string; monogram: string }) {
  return (
    <div className={`relative flex items-center justify-center ${className ?? ""}`}>
      <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1.3" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <path d="M50 4 88 18v30c0 22-16 38-38 48C28 86 12 70 12 48V18L50 4Z" />
        <path d="M50 11 81 23v25c0 18-13 31-31 40-18-9-31-22-31-40V23L50 11Z" opacity="0.6" />
        <path d="M50 2v6M34 8l4 5M66 8l-4 5" />
      </svg>
      <span className="t-display font-[family-name:var(--t-display)] text-xl tracking-[0.14em] sm:text-2xl">{monogram}</span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 10. VERVE — oversized editorial typography, overlapping photo        */
/* ------------------------------------------------------------------ */
function HeroVerve(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="relative overflow-hidden px-5 pb-20 pt-10 sm:px-8 sm:pt-14">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-center justify-between gap-3 text-[10px] font-bold uppercase tracking-[0.3em] text-[var(--t-muted)]">
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 bg-[var(--t-accent)]" />
            {m.occasion || "Invitation"}
          </span>
          <span>{m.memories ? "Memories" : m.dateText || "Save the date"}</span>
        </div>
        <h1 className="t-display t-rise relative z-10 mt-5 font-[family-name:var(--t-display)] text-[3.2rem] font-black uppercase leading-[0.88] tracking-[-0.03em] text-[var(--t-ink)] sm:text-[5.2rem] lg:text-[7rem]">
          {m.secondary ? (
            <>
              <span className="block">{m.primary}</span>
              <span className="block pl-[8%] text-[var(--t-accent)] sm:pl-[16%]">
                <span className="t-script mr-3 font-[family-name:var(--t-script)] text-[0.55em] font-normal normal-case italic tracking-normal text-[var(--t-accent-soft)]">&amp;</span>
                {m.secondary}
              </span>
            </>
          ) : (
            m.title
          )}
        </h1>
        <div className="relative mt-6 grid gap-6 sm:mt-2 md:grid-cols-[1fr_1.05fr] md:items-start">
          <div className="t-stagger relative z-20 order-2 rounded-2xl bg-[var(--t-surface)] p-6 shadow-[0_25px_60px_-30px_rgba(21,21,28,0.4)] md:order-1 md:mt-16">
            <MemoriesChip m={m} />
            {hasText(m.tagline) && (
              <p className="mt-3 text-base leading-relaxed text-[var(--t-ink)]/80">{m.tagline}</p>
            )}
            {m.meta.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2 text-[11px] font-bold uppercase tracking-[0.16em]">
                {m.dateText && (
                  <span className="rounded-full bg-[var(--t-accent-soft)] px-4 py-2 text-white">{m.dateText}</span>
                )}
                {m.c.location.trim() && (
                  <span className="rounded-full border border-[var(--t-ink)]/20 px-4 py-2 text-[var(--t-ink)]">
                    {m.c.location}
                  </span>
                )}
              </div>
            )}
            <div className="mt-6 [&>div]:justify-start">
              <Anchors m={m} />
            </div>
          </div>
          <div className="relative order-1 md:order-2">
            <div className="absolute -right-4 -top-6 hidden h-40 w-40 rounded-full bg-[var(--t-accent-soft)] md:block" />
            <div className="relative aspect-[5/4] overflow-hidden rounded-2xl sm:aspect-[4/3]">
              <Cover src={m.cover} ken />
            </div>
            {m.side[0] && (
              <div className="absolute -bottom-8 left-4 hidden h-36 w-28 -rotate-3 overflow-hidden rounded-xl border-4 border-[var(--t-bg)] shadow-xl sm:block md:left-[-2.5rem]">
                <Cover src={m.side[0]} />
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 11. SOLEIL — golden-hour sunburst with an arched editorial cover    */
/* ------------------------------------------------------------------ */
function HeroSoleil(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative overflow-hidden px-5 pb-20 pt-12 sm:px-8 sm:pt-16">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-gradient-to-b from-[var(--t-accent-soft)]/30 to-transparent" />
      <div className="relative mx-auto grid max-w-5xl items-center gap-12 md:grid-cols-[1.05fr_1fr]">
        <div className="t-stagger text-center md:text-left">
          <MemoriesChip m={m} />
          <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.34em] text-[var(--t-accent)]">
            {m.occasion || "You are invited"}
          </p>
          <h1 className="t-display mt-4 font-[family-name:var(--t-display)] text-5xl leading-[1.04] text-[var(--t-ink)] sm:text-6xl lg:text-7xl">
            {m.secondary ? (
              <>
                {m.primary}
                <span className="mx-2 block text-3xl italic text-[var(--t-accent)] sm:inline sm:text-4xl">&amp;</span>
                {m.secondary}
              </>
            ) : (
              m.primary
            )}
          </h1>
          {hasText(m.tagline) && (
            <p className="mx-auto mt-5 max-w-md text-[15px] leading-relaxed text-[var(--t-muted)] md:mx-0">{m.tagline}</p>
          )}
          {m.meta.length > 0 && (
            <p className="mt-6 text-[12px] font-semibold uppercase tracking-[0.26em] text-[var(--t-ink)]">
              {m.meta.join("  ·  ")}
            </p>
          )}
          <div className="mt-8 [&>div]:justify-center md:[&>div]:justify-start">
            <Anchors m={m} />
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-sm">
          <div
            className="t-rays pointer-events-none absolute left-1/2 top-1/2 h-[130%] w-[130%] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-40"
            style={{
              backgroundImage:
                "repeating-conic-gradient(from 0deg, var(--t-accent-soft) 0deg 5deg, transparent 5deg 16deg)",
              maskImage: "radial-gradient(circle, black 28%, transparent 68%)",
              WebkitMaskImage: "radial-gradient(circle, black 28%, transparent 68%)",
            }}
            aria-hidden="true"
          />
          <div className="relative aspect-[4/5] overflow-hidden rounded-t-full border-[6px] border-[var(--t-surface)] shadow-[0_30px_70px_-35px_rgba(120,80,20,0.55)]">
            <Cover src={m.cover} ken />
          </div>
          {m.side[0] && (
            <div className="absolute -bottom-6 -left-4 hidden h-28 w-24 overflow-hidden rounded-2xl border-4 border-[var(--t-surface)] shadow-xl sm:block">
              <Cover src={m.side[0]} />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 12. ZURI — bold magenta & tangerine, floating stickers, photo stack */
/* ------------------------------------------------------------------ */
function HeroZuri(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative overflow-hidden px-5 pb-20 pt-12 sm:px-8 sm:pt-16">
      <div className="t-float pointer-events-none absolute -left-10 top-16 h-40 w-40 rounded-full bg-[var(--t-accent)] opacity-15" />
      <div className="t-float pointer-events-none absolute -right-8 bottom-16 h-52 w-52 rounded-[40%_60%_55%_45%] bg-[var(--t-accent-soft)] opacity-25" style={{ animationDelay: "1.8s" }} />
      <div className="t-dot-grid pointer-events-none absolute right-10 top-8 h-24 w-32 text-[var(--t-accent)] opacity-30" />
      <div className="relative mx-auto max-w-6xl">
        <div className="t-stagger flex flex-wrap items-center justify-between gap-3 text-[10px] font-bold uppercase tracking-[0.3em] text-[var(--t-muted)]">
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--t-accent)]" />
            {m.occasion || "Invitation"}
          </span>
          <span>{m.memories ? "Memories" : m.dateText || "Save the date"}</span>
        </div>
        <h1 className="t-display t-rise mt-5 font-[family-name:var(--t-display)] text-[3rem] font-bold uppercase leading-[0.9] tracking-[-0.02em] text-[var(--t-ink)] sm:text-[5rem] lg:text-[6.4rem]">
          {m.secondary ? (
            <>
              <span className="block">{m.primary}</span>
              <span className="block text-[var(--t-accent)]">
                <span className="mr-3 text-[0.5em] text-[var(--t-accent-soft)]">&amp;</span>
                {m.secondary}
              </span>
            </>
          ) : (
            m.title
          )}
        </h1>
        <div className="mt-8 grid gap-8 md:grid-cols-[1fr_1.05fr] md:items-center">
          <div className="t-stagger rounded-3xl bg-[var(--t-surface)] p-6 shadow-[0_25px_60px_-32px_rgba(36,26,46,0.45)]">
            <MemoriesChip m={m} />
            {hasText(m.tagline) && (
              <p className="mt-3 text-base leading-relaxed text-[var(--t-ink)]/80">{m.tagline}</p>
            )}
            {m.meta.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2 text-[11px] font-bold uppercase tracking-[0.16em]">
                {m.dateText && (
                  <span className="rounded-full bg-[var(--t-accent)] px-4 py-2 text-[var(--t-on-accent)]">{m.dateText}</span>
                )}
                {m.c.location.trim() && (
                  <span className="rounded-full bg-[var(--t-accent-soft)] px-4 py-2 text-white">{m.c.location}</span>
                )}
              </div>
            )}
            <div className="mt-6 [&>div]:justify-start">
              <Anchors m={m} />
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-sm">
            <div className="absolute -left-4 -top-4 h-full w-full rotate-6 rounded-[2.4rem] bg-[var(--t-accent-soft)]" />
            <div className="relative rotate-[-3deg] overflow-hidden rounded-[2.4rem] border-[6px] border-white bg-white shadow-[0_30px_60px_-25px_rgba(0,0,0,0.35)]">
              <div className="aspect-[4/5] overflow-hidden rounded-[1.8rem]">
                <Cover src={m.cover} ken />
              </div>
            </div>
            <div className="t-float absolute -bottom-5 -right-3 flex h-20 w-20 -rotate-6 items-center justify-center rounded-full bg-[var(--t-accent)] text-center text-[10px] font-extrabold uppercase leading-tight tracking-wider text-white shadow-lg sm:h-24 sm:w-24 sm:text-xs">
              {m.dateText ? m.dateText.split(" ").slice(0, 2).join(" ") : "Celebrate"}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 13. NOCTURNE — cinematic noir, drifting cover, champagne shimmer    */
/* ------------------------------------------------------------------ */
function HeroNocturne(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate flex min-h-[100svh] items-center justify-center overflow-hidden px-4 py-20 sm:px-8">
      <div className="absolute -inset-[8%] -z-10" data-parallax="0.07">
        <Cover src={m.cover} ken className="[filter:brightness(0.5)_contrast(1.05)]" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/45 to-black/85" />
        <div className="absolute inset-0 bg-[var(--t-accent)]/10 mix-blend-overlay" />
      </div>
      <Particles count={9} />
      <div className="pointer-events-none absolute inset-4 border border-[var(--t-accent)]/25 sm:inset-7" aria-hidden="true" />
      <div className="t-stagger relative mx-auto max-w-3xl text-center">
        <span className="t-gild-line t-draw mx-auto block h-px w-24" />
        <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.42em] text-[var(--t-accent)]">
          {m.memories ? "With gratitude" : m.occasion || "Together with joy"}
        </p>
        <div className="mt-4">
          <MemoriesChip m={m} light />
        </div>
        <h1 className="t-display t-gild mt-5 font-[family-name:var(--t-display)] text-5xl leading-[1.04] sm:text-7xl md:text-8xl">
          {m.secondary ? (
            <>
              {m.primary}
              <span className="mx-3 block text-3xl sm:inline sm:text-5xl">&amp;</span>
              {m.secondary}
            </>
          ) : (
            m.primary
          )}
        </h1>
        <GildDivider className="mt-7" />
        {hasText(m.tagline) && (
          <p className="mx-auto mt-6 max-w-xl text-[15px] leading-relaxed text-white/75">{m.tagline}</p>
        )}
        {m.meta.length > 0 && (
          <p className="mt-6 text-[12px] font-semibold uppercase tracking-[0.32em] text-[var(--t-accent)]">
            {m.meta.join("  ·  ")}
          </p>
        )}
        <div className="mt-9">
          <Anchors m={m} tone="light" />
        </div>
      </div>
      <ScrollCue />
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 14. CELESTE — midnight starfield, crescent arch, graceful script    */
/* ------------------------------------------------------------------ */
function HeroCeleste(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate flex min-h-[100svh] items-center overflow-hidden px-5 py-20 sm:px-8">
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-[#0b1220] via-[#111c33] to-[#0b1220]" />
      <div className="t-stars pointer-events-none absolute inset-0 -z-10 opacity-70" aria-hidden="true" />
      <div className="t-stars pointer-events-none absolute inset-0 -z-10 opacity-40" style={{ backgroundSize: "340px 340px", animationDelay: "2.4s" }} aria-hidden="true" />
      <div className="pointer-events-none absolute -top-24 left-1/2 -z-10 h-72 w-72 -translate-x-1/2 rounded-full bg-[var(--t-accent)]/15 blur-[120px]" aria-hidden="true" />
      <Particles count={6} />
      <div className="relative mx-auto grid w-full max-w-5xl items-center gap-12 md:grid-cols-[1.05fr_1fr]">
        <div className="t-stagger text-center md:text-left">
          <MemoriesChip m={m} light />
          <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.4em] text-[var(--t-accent)]">
            {m.occasion || "Written in the stars"}
          </p>
          <h1 className="t-script mt-3 font-[family-name:var(--t-script)] text-6xl leading-[1.1] text-[var(--t-accent)] sm:text-7xl md:text-8xl">
            {m.secondary ? (
              <>
                {m.primary} <span className="t-display text-4xl text-[var(--t-ink)] sm:text-5xl">&amp;</span> {m.secondary}
              </>
            ) : (
              m.primary
            )}
          </h1>
          <GildDivider className="mt-6 md:mx-0" />
          {hasText(m.tagline) && (
            <p className="mx-auto mt-6 max-w-md text-[15px] leading-relaxed text-[var(--t-muted)] md:mx-0">{m.tagline}</p>
          )}
          {m.meta.length > 0 && (
            <p className="mt-5 text-[12px] font-semibold uppercase tracking-[0.3em] text-[var(--t-ink)]">
              {m.meta.join("  ·  ")}
            </p>
          )}
          <div className="mt-8 [&>div]:justify-center md:[&>div]:justify-start">
            <Anchors m={m} tone="light" />
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-[300px] sm:max-w-sm">
          <svg viewBox="0 0 200 200" className="t-twinkle pointer-events-none absolute -left-10 -top-10 h-32 w-32 text-[var(--t-accent)] opacity-60" fill="none" stroke="currentColor" strokeWidth="0.8" aria-hidden="true">
            <path d="M20 60 60 30 110 55 160 25M60 30 75 90 110 55M75 90 130 120 160 25" />
            <circle cx="20" cy="60" r="2.4" fill="currentColor" />
            <circle cx="60" cy="30" r="2.4" fill="currentColor" />
            <circle cx="110" cy="55" r="2.4" fill="currentColor" />
            <circle cx="160" cy="25" r="2.4" fill="currentColor" />
            <circle cx="75" cy="90" r="2.4" fill="currentColor" />
            <circle cx="130" cy="120" r="2.4" fill="currentColor" />
          </svg>
          <div className="absolute -inset-3 rounded-t-full border border-[var(--t-accent)]/40" aria-hidden="true" />
          <div className="relative aspect-[4/5] overflow-hidden rounded-t-full border-[6px] border-[var(--t-surface)] shadow-[0_30px_80px_-30px_rgba(232,200,119,0.35)]">
            <Cover src={m.cover} ken />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0b1220]/40 to-transparent" />
          </div>
          {m.side[0] && (
            <div className="absolute -bottom-6 -right-5 hidden h-24 w-24 overflow-hidden rounded-full border-4 border-[var(--t-surface)] shadow-lg sm:block">
              <Cover src={m.side[0]} />
            </div>
          )}
        </div>
      </div>
      <ScrollCue />
    </section>
  );
}

const HEROES: Record<TemplateDef["hero"], (props: HeroProps) => ReactNode> = {
  aurelia: HeroAurelia,
  lumen: HeroLumen,
  adaeze: HeroAdaeze,
  rosalie: HeroRosalie,
  fete: HeroFete,
  laurel: HeroLaurel,
  meridian: HeroMeridian,
  heirloom: HeroHeirloom,
  monarch: HeroMonarch,
  verve: HeroVerve,
  soleil: HeroSoleil,
  zuri: HeroZuri,
  nocturne: HeroNocturne,
  celeste: HeroCeleste,
};

export function Hero(props: HeroProps) {
  const Component = HEROES[props.template.hero] ?? HeroAurelia;
  return <Component {...props} />;
}
