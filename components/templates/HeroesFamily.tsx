import type { CSSProperties, ReactNode } from "react";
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

function Star8({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M23 12l-6.75 1.76 3.53 6.02-6.02-3.53L12 23l-1.76-6.75-6.02 3.53 3.53-6.02L1 12l6.75-1.76L4.22 4.22l6.02 3.53L12 1l1.76 6.75 6.02-3.53-3.53 6.02z" />
    </svg>
  );
}

function Crescent({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="currentColor" aria-hidden="true">
      <path d="M40 5a27 27 0 1 0 18 44A23 23 0 0 1 40 5z" />
      <path d="M46 16l2.2 5.2 5.3 2.3-5.3 2.2L46 31l-2.2-5.3-5.3-2.2 5.3-2.3z" />
    </svg>
  );
}

function Lantern({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 40 120" className={className} style={style} fill="none" aria-hidden="true">
      <path d="M20 0 V26" stroke="currentColor" strokeWidth="1.4" />
      <path d="M12 30 H28 L31 44 V76 L28 90 H12 L9 76 V44 Z" stroke="currentColor" strokeWidth="1.6" fill="currentColor" fillOpacity="0.14" />
      <path d="M14 34 H26 M14 86 H26" stroke="currentColor" strokeWidth="1.2" />
      <path d="M13 52 Q20 46 27 52 V72 Q20 78 13 72 Z" fill="currentColor" fillOpacity="0.4" />
      <path d="M20 90 V104 M16 104 H24" stroke="currentColor" strokeWidth="1.6" />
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

/* ------------------------------------------------------------------ */
/* Sprinkle — kids' pop, blob photo, balloons, confetti                */
/* ------------------------------------------------------------------ */

const CONFETTI = [
  { left: "5%", top: "12%", size: 9, color: "var(--t-accent)", rot: 24 },
  { left: "90%", top: "18%", size: 7, color: "#ffcf5c", rot: -18 },
  { left: "8%", top: "58%", size: 6, color: "#4cb8f5", rot: 12 },
  { left: "93%", top: "66%", size: 9, color: "var(--t-accent)", rot: 40 },
  { left: "78%", top: "8%", size: 5, color: "#4cb8f5", rot: 0 },
  { left: "20%", top: "88%", size: 7, color: "#ffcf5c", rot: -30 },
];

function Balloon({ className = "", color }: { className?: string; color: string }) {
  return (
    <span className={`pointer-events-none absolute block ${className}`} aria-hidden="true">
      <span className="block h-[78%] w-full rounded-[50%_50%_50%_50%/58%_58%_42%_42%]" style={{ background: color }} />
      <span className="mx-auto block h-[22%] w-px bg-[var(--t-ink)]/25" />
    </span>
  );
}

function HeroSprinkle(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 pb-16 pt-16 sm:px-8 sm:pb-24 sm:pt-20">
      {CONFETTI.map((c, i) => (
        <span
          key={i}
          className="pointer-events-none absolute rounded-sm"
          style={{ left: c.left, top: c.top, width: c.size, height: c.size * 1.8, background: c.color, transform: `rotate(${c.rot}deg)` }}
          aria-hidden="true"
        />
      ))}
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
        <div className="t-stagger text-center lg:text-left">
          <MemoriesChip m={m} />
          <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-[var(--t-accent-soft)] px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--t-accent)]">
            {m.occasion || "Happy birthday"}
          </span>
          <h1 className="t-display mt-5 font-[family-name:var(--t-display)] text-[3rem] leading-[0.98] text-[var(--t-ink)] sm:text-6xl lg:text-7xl">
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
        <div className="relative mx-auto w-[76%] max-w-[330px] sm:w-[70%]">
          <Balloon className="right-0 top-0 h-24 w-16 sm:-right-6 sm:h-28 sm:w-20" color="#ff8fab" />
          <Balloon className="bottom-2 left-0 h-20 w-14 sm:-left-6 sm:h-24 sm:w-16" color="#ffcf5c" />
          <div className="relative aspect-square overflow-hidden rounded-[46%_54%_60%_40%/48%_42%_58%_52%] border-[6px] border-[var(--t-surface)] shadow-[0_34px_70px_-34px_rgba(255,95,135,0.55)]">
            <Cover src={m.cover} ken />
          </div>
          <span className="t-twinkle absolute -left-2 top-8 text-2xl text-[var(--t-accent)]" aria-hidden="true">✦</span>
          <span className="t-twinkle absolute bottom-10 right-0 text-xl text-[#ffcf5c]" style={{ animationDelay: "1.2s" }} aria-hidden="true">✦</span>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Oriki — indigo adire band, gold arch, bead trim                     */
/* ------------------------------------------------------------------ */

function AdireBand({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 240 24" preserveAspectRatio="none" fill="none" aria-hidden="true">
      {Array.from({ length: 12 }, (_, i) => (
        <g key={i} transform={`translate(${i * 20} 0)`}>
          <path d="M10 2 L18 12 L10 22 L2 12 Z" stroke="currentColor" strokeWidth="1.3" />
          <circle cx="10" cy="12" r="2" fill="currentColor" />
        </g>
      ))}
    </svg>
  );
}

function HeroOriki(props: HeroProps) {
  const m = heroModel(props);
  const parents = m.c.parentsNames.trim();
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)]">
      <AdireBand className="h-5 w-full text-[var(--t-accent)] sm:h-6" />
      <div className="relative px-5 py-12 text-center sm:px-8 sm:py-16">
        <div className="t-stagger relative mx-auto max-w-2xl">
          <Eyebrow className="text-[var(--t-accent)]">{m.occasion || "A naming celebration"}</Eyebrow>
          <h1 className="t-display mt-4 font-[family-name:var(--t-display)] text-[3.2rem] leading-[1.02] text-[var(--t-ink)] sm:text-6xl lg:text-7xl">
            <Names m={m} amp="text-[var(--t-accent)]" />
          </h1>
          {parents && (
            <p className="mt-3 font-[family-name:var(--t-display)] text-lg italic text-[var(--t-muted)]">
              Beloved child of {parents}
            </p>
          )}
          <span className="mx-auto mt-5 block text-[var(--t-accent)]" aria-hidden="true">◆</span>
          {hasText(m.tagline) && (
            <p className="mx-auto mt-3 max-w-lg text-[15px] leading-relaxed text-[var(--t-muted)]">{m.tagline}</p>
          )}
        </div>
        <div className="relative mx-auto mt-9 w-[64%] max-w-[260px]">
          <div className="pointer-events-none absolute -inset-3 rounded-t-full border border-[var(--t-accent)]/50" aria-hidden="true" />
          <div className="relative aspect-[4/5] overflow-hidden rounded-t-full border-2 border-[var(--t-accent)] shadow-[0_30px_60px_-32px_rgba(30,40,90,0.5)]">
            <Cover src={m.cover} ken />
          </div>
          <span className="absolute -left-7 top-1/2 hidden -translate-y-1/2 flex-col gap-2 text-[var(--t-accent)] sm:flex" aria-hidden="true">
            <span className="h-2 w-2 rotate-45 bg-current" />
            <span className="h-2 w-2 rotate-45 bg-current opacity-60" />
            <span className="h-2 w-2 rotate-45 bg-current" />
          </span>
          <span className="absolute -right-7 top-1/2 hidden -translate-y-1/2 flex-col gap-2 text-[var(--t-accent)] sm:flex" aria-hidden="true">
            <span className="h-2 w-2 rotate-45 bg-current" />
            <span className="h-2 w-2 rotate-45 bg-current opacity-60" />
            <span className="h-2 w-2 rotate-45 bg-current" />
          </span>
        </div>
        <Meta m={m} className="mt-8" />
        <div className="mt-6">
          <Anchors m={m} />
        </div>
      </div>
      <AdireBand className="h-5 w-full rotate-180 text-[var(--t-accent)] sm:h-6" />
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Lullaby — pastel moon and stars, soft circle                        */
/* ------------------------------------------------------------------ */

function HeroLullaby(props: HeroProps) {
  const m = heroModel(props);
  const name = m.c.babyName.trim() || m.primary;
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 py-16 text-center sm:px-8 sm:py-24">
      <div className="pointer-events-none absolute -left-20 top-16 -z-10 h-64 w-64 rounded-full bg-[var(--t-accent-soft)]/70 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -right-16 bottom-10 -z-10 h-72 w-72 rounded-full bg-[#f7dfe6]/70 blur-3xl" aria-hidden="true" />
      <Crescent className="absolute right-[10%] top-10 h-10 w-10 text-[var(--t-accent)]/70 sm:h-14 sm:w-14" />
      <Sparkle className="t-twinkle absolute left-[12%] top-16 h-4 w-4 text-[#e0b25a]" />
      <Sparkle className="t-twinkle absolute left-[22%] top-8 h-2.5 w-2.5 text-[var(--t-accent)]" />
      <Sparkle className="t-twinkle absolute right-[24%] top-24 h-3 w-3 text-[#e0b25a]" />
      <div className="t-stagger relative mx-auto max-w-2xl">
        <MemoriesChip m={m} />
        <Eyebrow className="mt-4 text-[var(--t-accent)]">{m.occasion || "Welcome, little one"}</Eyebrow>
        <h1 className="mt-3 font-[family-name:var(--t-script,var(--t-display))] text-6xl leading-[1.05] text-[var(--t-accent)] sm:text-7xl">
          {name}
        </h1>
        {name !== m.title && (
          <p className="t-display mt-2 font-[family-name:var(--t-display)] text-2xl text-[var(--t-ink)] sm:text-3xl">{m.title}</p>
        )}
        {hasText(m.tagline) && (
          <p className="mx-auto mt-5 max-w-md text-[15px] leading-relaxed text-[var(--t-muted)]">{m.tagline}</p>
        )}
        <div className="relative mx-auto mt-9 w-[62%] max-w-[230px]">
          <div className="pointer-events-none absolute -inset-4 rounded-full border border-dashed border-[var(--t-accent)]/45" aria-hidden="true" />
          <div className="relative aspect-square overflow-hidden rounded-full border-[6px] border-[var(--t-surface)] bg-[var(--t-accent-soft)] shadow-[0_28px_60px_-30px_rgba(95,134,173,0.55)]">
            <Cover src={m.cover} ken />
          </div>
        </div>
        <Meta m={m} className="mt-8" />
        <div className="mt-6">
          <Anchors m={m} />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Blossom — coral petal wreath, script name                           */
/* ------------------------------------------------------------------ */

function PetalRing({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 200" className={className} fill="currentColor" aria-hidden="true">
      {Array.from({ length: 20 }, (_, i) => (
        <ellipse key={i} cx="100" cy="15" rx="9.5" ry="17" opacity={i % 2 ? 0.5 : 0.85} transform={`rotate(${i * 18} 100 100)`} />
      ))}
    </svg>
  );
}

function HeroBlossom(props: HeroProps) {
  const m = heroModel(props);
  const name = m.c.babyName.trim();
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 py-16 text-center sm:px-8 sm:py-24">
      <div className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[30rem] w-[30rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--t-accent-soft)]/60 blur-3xl" aria-hidden="true" />
      <div className="t-stagger relative mx-auto max-w-2xl">
        <MemoriesChip m={m} />
        <Eyebrow className="mt-4 text-[var(--t-accent)]">{m.occasion || "A new blossom in our family"}</Eyebrow>
        {name && (
          <p className="mt-3 font-[family-name:var(--t-script,var(--t-display))] text-6xl leading-none text-[var(--t-accent)] sm:text-7xl">{name}</p>
        )}
        <h1 className="t-display mt-3 font-[family-name:var(--t-display)] text-4xl leading-[1.08] text-[var(--t-ink)] sm:text-5xl">
          <Names m={m} amp="italic text-[var(--t-accent)]" />
        </h1>
        {hasText(m.tagline) && (
          <p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-[var(--t-muted)]">{m.tagline}</p>
        )}
        <div className="relative mx-auto mt-4 w-[70%] max-w-[270px] sm:mt-2">
          <PetalRing className="pointer-events-none absolute -inset-[17%] h-[134%] w-[134%] text-[var(--t-accent)]" />
          <div className="relative aspect-square overflow-hidden rounded-full border-[6px] border-[var(--t-surface)] shadow-[0_30px_60px_-32px_rgba(217,105,76,0.55)]">
            <Cover src={m.cover} ken />
          </div>
        </div>
        <Meta m={m} className="mt-10" />
        <div className="mt-6">
          <Anchors m={m} />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Halo — gold halo ring around the portrait                           */
/* ------------------------------------------------------------------ */

function Halo({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 240" className={className} fill="none" aria-hidden="true">
      <ellipse cx="120" cy="120" rx="116" ry="114" stroke="currentColor" strokeWidth="1.6" opacity="0.85" />
      <ellipse cx="120" cy="120" rx="106" ry="104" stroke="currentColor" strokeWidth="0.8" opacity="0.45" />
      {Array.from({ length: 24 }, (_, i) => {
        const a = (i / 24) * Math.PI * 2;
        return <circle key={i} cx={120 + Math.cos(a) * 111} cy={120 + Math.sin(a) * 109} r="1.6" fill="currentColor" opacity="0.7" />;
      })}
    </svg>
  );
}

function HeroHalo(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 py-16 text-center sm:px-8 sm:py-24">
      <div className="pointer-events-none absolute left-1/2 top-24 -z-10 h-80 w-80 -translate-x-1/2 rounded-full bg-[var(--t-accent-soft)]/70 blur-3xl" aria-hidden="true" />
      <Particles count={5} />
      <div className="t-stagger relative mx-auto max-w-2xl">
        <MemoriesChip m={m} />
        <Eyebrow className="mt-4 text-[var(--t-accent)]">{m.occasion || "A blessing dedicated"}</Eyebrow>
        <h1 className="t-display mt-4 font-[family-name:var(--t-display)] text-5xl leading-[1.04] text-[var(--t-ink)] sm:text-6xl">
          <Names m={m} amp="italic text-[var(--t-accent)]" />
        </h1>
        {hasText(m.tagline) && (
          <p className="mx-auto mt-5 max-w-md text-[15px] leading-relaxed text-[var(--t-muted)]">{m.tagline}</p>
        )}
        <div className="relative mx-auto mt-10 w-[58%] max-w-[230px]">
          <Halo className="pointer-events-none absolute -inset-[17%] h-[134%] w-[134%] text-[var(--t-accent)]" />
          <div className="relative aspect-square overflow-hidden rounded-full border-[6px] border-[var(--t-surface)] shadow-[0_30px_70px_-32px_rgba(185,143,79,0.6)]">
            <Cover src={m.cover} ken />
          </div>
          <Sparkle className="t-twinkle absolute -right-4 top-2 h-5 w-5 text-[var(--t-accent)]" />
        </div>
        <Meta m={m} className="mt-12" />
        <div className="mt-6">
          <Anchors m={m} />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Nest — honey scrapbook with taped polaroids                         */
/* ------------------------------------------------------------------ */

function HeroNest(props: HeroProps) {
  const m = heroModel(props);
  const second = m.side[0] || m.cover;
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 py-16 sm:px-8 sm:py-24">
      <div className="pointer-events-none absolute inset-0 t-dot-grid text-[var(--t-accent)] opacity-25" aria-hidden="true" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1fr_1fr] lg:gap-16">
        <div className="t-stagger text-center lg:text-left">
          <MemoriesChip m={m} />
          <label className="mt-4 inline-block -rotate-1 rounded-sm bg-[var(--t-accent-soft)] px-3 py-1 font-[family-name:var(--t-display)] text-sm italic text-[var(--t-accent)]">
            our little blessing
          </label>
          <h1 className="t-display mt-4 font-[family-name:var(--t-display)] text-5xl leading-[1.04] text-[var(--t-ink)] sm:text-6xl">
            <Names m={m} amp="italic text-[var(--t-accent)]" />
          </h1>
          <Eyebrow className="mt-4 text-[var(--t-accent)]">{m.occasion || "A baby dedication"}</Eyebrow>
          {hasText(m.tagline) && (
            <p className="mx-auto mt-5 max-w-md text-[15px] leading-relaxed text-[var(--t-muted)] lg:mx-0">{m.tagline}</p>
          )}
          <Meta m={m} className="mt-5" />
          <div className="mt-8 [&>div]:justify-center lg:[&>div]:justify-start">
            <Anchors m={m} />
          </div>
        </div>
        <div className="flex items-start justify-center gap-4 sm:gap-6">
          <figure className="relative w-[46%] max-w-[220px] -rotate-3 bg-[var(--t-surface)] p-2 pb-8 shadow-[0_26px_50px_-30px_rgba(120,80,20,0.55)] sm:p-3 sm:pb-10">
            <span className="absolute -top-3 left-1/2 h-5 w-16 -translate-x-1/2 -rotate-2 bg-[var(--t-accent)]/30" aria-hidden="true" />
            <div className="relative aspect-[4/5] overflow-hidden">
              <Cover src={m.cover} ken />
            </div>
            <figcaption className="mt-2 text-center font-[family-name:var(--t-display)] text-xs italic text-[var(--t-muted)] sm:text-sm">
              Hello, world
            </figcaption>
          </figure>
          <figure className="relative mt-8 w-[46%] max-w-[220px] rotate-2 bg-[var(--t-surface)] p-2 pb-8 shadow-[0_26px_50px_-30px_rgba(120,80,20,0.55)] sm:p-3 sm:pb-10">
            <span className="absolute -top-3 left-1/2 h-5 w-16 -translate-x-1/2 rotate-3 bg-[var(--t-accent)]/25" aria-hidden="true" />
            <div className="relative aspect-[4/5] overflow-hidden">
              <Cover src={second} ken />
            </div>
            <figcaption className="mt-2 text-center font-[family-name:var(--t-display)] text-xs italic text-[var(--t-muted)] sm:text-sm">
              So loved
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Grace — dusty blue, slim double rules, wide portrait                */
/* ------------------------------------------------------------------ */

function HeroGrace(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 pb-16 pt-16 text-center sm:px-8 sm:pb-24 sm:pt-20">
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-64 bg-gradient-to-b from-[var(--t-accent-soft)] to-transparent" aria-hidden="true" />
      <div className="t-stagger relative mx-auto max-w-3xl">
        <div className="mx-auto flex max-w-xs items-center gap-3 text-[var(--t-accent)]" aria-hidden="true">
          <span className="h-px flex-1 bg-current opacity-60" />
          <span className="text-[10px]">✦</span>
          <span className="h-px flex-1 bg-current opacity-60" />
        </div>
        <Eyebrow className="mt-5 text-[var(--t-accent)]">{m.occasion || "By grace, dedicated"}</Eyebrow>
        <h1 className="t-display mt-4 font-[family-name:var(--t-display)] text-5xl italic leading-[1.05] text-[var(--t-ink)] sm:text-6xl">
          <Names m={m} amp="text-[var(--t-accent)]" />
        </h1>
        {hasText(m.tagline) && (
          <p className="mx-auto mt-5 max-w-md text-[15px] leading-relaxed text-[var(--t-muted)]">{m.tagline}</p>
        )}
        <div className="relative mx-auto mt-10 max-w-3xl overflow-hidden rounded-[2rem] border-[6px] border-[var(--t-surface)] shadow-[0_34px_70px_-38px_rgba(70,100,140,0.55)]">
          <div className="relative aspect-[16/10]">
            <Cover src={m.cover} ken />
          </div>
        </div>
        <Meta m={m} className="mt-8" />
        <div className="mt-6">
          <Anchors m={m} />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Sanctuary — three pointed arches, cathedral calm                    */
/* ------------------------------------------------------------------ */

function SideArch({ className = "" }: { className?: string }) {
  return (
    <div className={`relative bg-[var(--t-accent)]/60 p-[3px] ${className}`} style={{ clipPath: POINTED_ARCH }} aria-hidden="true">
      <div className="h-full w-full bg-[var(--t-accent-soft)]" style={{ clipPath: POINTED_ARCH }}>
        <div className="h-full w-full t-dot-grid opacity-60" />
      </div>
    </div>
  );
}

function HeroSanctuary(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 py-16 text-center sm:px-8 sm:py-24">
      <div className="pointer-events-none absolute left-1/2 top-0 -z-10 h-72 w-72 -translate-x-1/2 rounded-full bg-[var(--t-accent-soft)]/70 blur-3xl" aria-hidden="true" />
      <div className="t-stagger relative mx-auto max-w-2xl">
        <MemoriesChip m={m} />
        <Eyebrow className="mt-4 text-[var(--t-accent)]">{m.occasion || "Christening"}</Eyebrow>
        <h1 className="t-display mt-4 font-[family-name:var(--t-display)] text-5xl leading-[1.04] text-[var(--t-ink)] sm:text-6xl">
          <Names m={m} amp="text-[var(--t-accent)]" />
        </h1>
        {hasText(m.tagline) && (
          <p className="mx-auto mt-5 max-w-md text-[15px] leading-relaxed text-[var(--t-muted)]">{m.tagline}</p>
        )}
        <div className="mx-auto mt-10 flex max-w-2xl items-end justify-center gap-2 sm:gap-4">
          <SideArch className="h-36 w-[24%] sm:h-56" />
          <div className="relative aspect-[3/4] w-[42%]">
            <div className="absolute -inset-2 bg-[var(--t-accent)]/70" style={{ clipPath: POINTED_ARCH }} aria-hidden="true" />
            <div className="relative h-full w-full overflow-hidden" style={{ clipPath: POINTED_ARCH }}>
              <Cover src={m.cover} ken />
            </div>
          </div>
          <SideArch className="h-36 w-[24%] sm:h-56" />
        </div>
        <Meta m={m} className="mt-9" />
        <div className="mt-6">
          <Anchors m={m} />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Serene — concentric ripples around a round portrait                 */
/* ------------------------------------------------------------------ */

function HeroSerene(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 pb-16 pt-16 sm:px-8 sm:pb-24 sm:pt-20">
      <div className="pointer-events-none absolute -right-24 top-10 -z-10 h-80 w-80 rounded-full bg-[var(--t-accent-soft)]/70 blur-3xl" aria-hidden="true" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
        <div className="t-stagger text-center lg:text-left">
          <MemoriesChip m={m} />
          <Eyebrow className="mt-4 text-[var(--t-accent)]">{m.occasion || "Christening"}</Eyebrow>
          <h1 className="t-display mt-4 font-[family-name:var(--t-display)] text-5xl leading-[1.04] text-[var(--t-ink)] sm:text-6xl">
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
        <div className="relative mx-auto aspect-square w-[74%] max-w-[300px]">
          <span className="pointer-events-none absolute -inset-[22%] rounded-full border border-[var(--t-accent)]/15" aria-hidden="true" />
          <span className="pointer-events-none absolute -inset-[14%] rounded-full border border-[var(--t-accent)]/25" aria-hidden="true" />
          <span className="pointer-events-none absolute -inset-[6%] rounded-full border border-[var(--t-accent)]/40" aria-hidden="true" />
          <div className="relative h-full w-full overflow-hidden rounded-full border-[6px] border-[var(--t-surface)] shadow-[0_30px_70px_-34px_rgba(79,143,184,0.6)]">
            <Cover src={m.cover} ken />
          </div>
          <Sparkle className="t-twinkle absolute -right-3 top-4 h-4 w-4 text-[var(--t-accent)]" />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Psalm — stained-glass arch mosaic                                   */
/* ------------------------------------------------------------------ */

function HeroPsalm(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 pb-16 pt-16 sm:px-8 sm:pb-24 sm:pt-20">
      <div className="pointer-events-none absolute -left-24 bottom-0 -z-10 h-80 w-80 rounded-full bg-[var(--t-accent-soft)] blur-3xl" aria-hidden="true" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
        <div className="t-stagger text-center lg:text-left">
          <MemoriesChip m={m} />
          <Eyebrow className="mt-4 text-[var(--t-accent)]">{m.occasion || "Christening"}</Eyebrow>
          <h1 className="t-display mt-4 font-[family-name:var(--t-display)] text-5xl leading-[1.04] text-[var(--t-ink)] sm:text-6xl lg:text-7xl">
            <Names m={m} amp="italic text-[var(--t-accent)]" />
          </h1>
          {hasText(m.tagline) && (
            <p className="mx-auto mt-5 max-w-md text-[15px] leading-relaxed text-[var(--t-muted)] lg:mx-0">{m.tagline}</p>
          )}
          <Meta m={m} className="mt-5" />
          <div className="mt-8 [&>div]:justify-center lg:[&>div]:justify-start">
            <Anchors m={m} tone="outline" />
          </div>
        </div>
        <div className="relative mx-auto aspect-[3/4] w-[72%] max-w-[310px]">
          <div className="absolute -inset-2 bg-[var(--t-accent)]" style={{ clipPath: POINTED_ARCH }} aria-hidden="true" />
          <div className="relative h-full w-full overflow-hidden" style={{ clipPath: POINTED_ARCH }}>
            <svg viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden="true">
              <rect width="300" height="400" fill="#3a2a63" />
              <path d="M0 0 L300 0 L150 200 Z" fill="#5b3e8e" opacity="0.85" />
              <path d="M0 0 L150 200 L0 400 Z" fill="#2d2150" opacity="0.8" />
              <path d="M300 0 L150 200 L300 400 Z" fill="#6a4aa3" opacity="0.85" />
              <path d="M0 400 L150 200 L300 400 Z" fill="#47357a" opacity="0.9" />
              <path d="M0 200 L300 200 M150 0 L150 400" stroke="#e8c45a" strokeWidth="3" opacity="0.85" />
              <path d="M0 0 L300 400 M300 0 L0 400" stroke="#e8c45a" strokeWidth="1.6" opacity="0.5" />
              <circle cx="150" cy="200" r="104" fill="#f7f4fb" />
              <circle cx="150" cy="200" r="104" fill="none" stroke="#e8c45a" strokeWidth="6" />
              <circle cx="150" cy="200" r="114" fill="none" stroke="#e8c45a" strokeWidth="1.4" opacity="0.7" />
            </svg>
            <div className="absolute left-1/2 top-1/2 aspect-square w-[62%] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full">
              <Cover src={m.cover} ken />
            </div>
          </div>
          <Sparkle className="t-twinkle absolute -right-4 top-6 h-5 w-5 text-[var(--t-accent)]" />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Barakah — emerald field, eight-point stars, gold arch               */
/* ------------------------------------------------------------------ */

function HeroBarakah(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-accent)] px-5 py-16 text-center sm:px-8 sm:py-24">
      <svg className="pointer-events-none absolute inset-0 h-full w-full text-[var(--t-accent-soft)] opacity-[0.1]" aria-hidden="true">
        <defs>
          <pattern id="barakah-stars" width="56" height="56" patternUnits="userSpaceOnUse">
            <path
              d="M23 12l-6.75 1.76 3.53 6.02-6.02-3.53L12 23l-1.76-6.75-6.02 3.53 3.53-6.02L1 12l6.75-1.76L4.22 4.22l6.02 3.53L12 1l1.76 6.75 6.02-3.53-3.53 6.02z"
              fill="currentColor"
              transform="translate(16 16)"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#barakah-stars)" />
      </svg>
      <div className="t-stagger relative mx-auto flex max-w-xl flex-col items-center">
        <Star8 className="h-10 w-10 text-[var(--t-accent-soft)]" />
        <Eyebrow className="mt-4 text-[var(--t-accent-soft)]">{m.occasion || "Aqiqah"}</Eyebrow>
        <h1 className="t-display mt-4 font-[family-name:var(--t-display)] text-5xl leading-[1.05] text-[var(--t-surface)] sm:text-6xl">
          <Names m={m} amp="text-[var(--t-accent-soft)]" />
        </h1>
        {hasText(m.tagline) && (
          <p className="mt-5 max-w-md text-[15px] leading-relaxed text-[var(--t-surface)]/80">{m.tagline}</p>
        )}
        <div className="relative mt-9 w-[58%] max-w-[240px]">
          <div className="pointer-events-none absolute -inset-2 bg-[var(--t-accent-soft)]" style={{ clipPath: POINTED_ARCH }} aria-hidden="true" />
          <div className="relative aspect-[4/5] overflow-hidden" style={{ clipPath: POINTED_ARCH }}>
            <Cover src={m.cover} ken />
          </div>
        </div>
        <LightMeta m={m} className="mt-9" />
        <div className="mt-6">
          <Anchors m={m} tone="light" />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Noor — midnight mihrab, crescent and stars                          */
/* ------------------------------------------------------------------ */

function HeroNoor(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 pb-16 pt-16 sm:px-8 sm:pb-24 sm:pt-20">
      <div
        className="pointer-events-none absolute inset-0 -z-10 opacity-70"
        style={{ background: "radial-gradient(ellipse 55% 50% at 72% 40%, var(--t-accent-soft) 0%, transparent 70%)" }}
        aria-hidden="true"
      />
      <Sparkle className="t-twinkle absolute left-[10%] top-14 h-3 w-3 text-[var(--t-accent)]" />
      <Sparkle className="t-twinkle absolute left-[42%] top-8 h-2 w-2 text-[#f3ecda]/70" />
      <Sparkle className="t-twinkle absolute right-[8%] top-24 h-3.5 w-3.5 text-[var(--t-accent)]" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
        <div className="t-stagger text-center lg:text-left">
          <MemoriesChip m={m} light />
          <Crescent className="mx-auto mt-5 h-9 w-9 text-[var(--t-accent)] lg:mx-0" />
          <Eyebrow className="mt-4 text-[var(--t-accent)]">{m.occasion || "Aqiqah"}</Eyebrow>
          <h1 className="t-display mt-4 font-[family-name:var(--t-display)] text-5xl leading-[1.05] text-[var(--t-ink)] sm:text-6xl lg:text-7xl">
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
        <div className="relative mx-auto w-[64%] max-w-[270px]">
          <div className="pointer-events-none absolute -inset-3 border border-[var(--t-accent)]/50" style={{ clipPath: POINTED_ARCH }} aria-hidden="true" />
          <div className="relative aspect-[4/5]">
            <div className="absolute -inset-1.5 bg-[var(--t-accent)]" style={{ clipPath: POINTED_ARCH }} aria-hidden="true" />
            <div className="relative h-full w-full overflow-hidden" style={{ clipPath: POINTED_ARCH }}>
              <Cover src={m.cover} ken />
            </div>
          </div>
          <span className="absolute -left-6 bottom-8 hidden h-14 w-px bg-[var(--t-accent)]/50 sm:block" aria-hidden="true" />
          <Sparkle className="t-twinkle absolute -right-4 top-10 h-4 w-4 text-[var(--t-accent)]" />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Ameen — amber lanterns, octagon portrait                            */
/* ------------------------------------------------------------------ */

function HeroAmeen(props: HeroProps) {
  const m = heroModel(props);
  return (
    <section className="t-hero relative isolate overflow-hidden bg-[var(--t-bg)] px-5 pb-16 pt-16 sm:px-8 sm:pb-24 sm:pt-20">
      <div className="pointer-events-none absolute -left-24 top-10 -z-10 h-72 w-72 rounded-full bg-[var(--t-accent-soft)]/80 blur-3xl" aria-hidden="true" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
        <div className="t-stagger text-center lg:text-left">
          <MemoriesChip m={m} />
          <Eyebrow className="mt-4 text-[var(--t-accent)]">{m.occasion || "Aqiqah"}</Eyebrow>
          <h1 className="t-display mt-4 font-[family-name:var(--t-display)] text-5xl leading-[1.04] text-[var(--t-ink)] sm:text-6xl">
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
        <div className="relative mx-auto w-[66%] max-w-[280px] pt-6">
          <Lantern className="t-float absolute -top-10 left-[10%] h-28 w-9 text-[var(--t-accent)] sm:h-32 sm:w-11" />
          <Lantern className="t-float absolute -top-12 right-[12%] h-24 w-8 text-[var(--t-accent)]/80 sm:h-28 sm:w-10" style={{ animationDelay: "1.4s" }} />
          <div
            className="absolute -inset-2 bg-[var(--t-accent)]"
            style={{ clipPath: "polygon(30% 0, 70% 0, 100% 30%, 100% 70%, 70% 100%, 30% 100%, 0 70%, 0 30%)" }}
            aria-hidden="true"
          />
          <div
            className="relative aspect-[4/5] overflow-hidden"
            style={{ clipPath: "polygon(30% 0, 70% 0, 100% 30%, 100% 70%, 70% 100%, 30% 100%, 0 70%, 0 30%)" }}
          >
            <Cover src={m.cover} ken />
          </div>
        </div>
      </div>
    </section>
  );
}

export const FAMILY_HEROES = {
  sprinkle: HeroSprinkle,
  oriki: HeroOriki,
  lullaby: HeroLullaby,
  blossom: HeroBlossom,
  halo: HeroHalo,
  nest: HeroNest,
  grace: HeroGrace,
  sanctuary: HeroSanctuary,
  serene: HeroSerene,
  psalm: HeroPsalm,
  barakah: HeroBarakah,
  noor: HeroNoor,
  ameen: HeroAmeen,
} satisfies Partial<Record<TemplateDef["hero"], (props: HeroProps) => ReactNode>>;
