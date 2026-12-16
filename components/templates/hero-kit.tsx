import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import { localImageSrcSet } from "@/components/ui/SmartImage";
import type { TemplateDef } from "@/lib/templates";
import type { SiteRenderData } from "@/lib/types";
import { formatEventDate } from "@/lib/format";
import { coverImageOf, displayNames, monogramOf, sideImagesOf } from "./utils";

export type HeroAnchors = { events: boolean; gallery: boolean; rsvp: boolean };

export type HeroProps = {
  data: SiteRenderData;
  template: TemplateDef;
  memories: boolean;
  anchors: HeroAnchors;
};

export function heroModel({ data, memories, anchors }: HeroProps) {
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

export type Model = ReturnType<typeof heroModel>;

export function Cover({ src, className = "", style, ken = false }: { src: string; className?: string; style?: CSSProperties; ken?: boolean }) {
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
  const local = localImageSrcSet(src);
  if (local) {
    return (
      <picture>
        <source type="image/avif" srcSet={local.srcSet} sizes="(max-width: 768px) 100vw, 50vw" />
        <img
          src={src}
          width={local.w}
          height={local.h}
          alt=""
          loading="eager"
          decoding="sync"
          fetchPriority="high"
          className={`absolute inset-0 h-full w-full object-cover ${ken ? "t-kenburns" : ""} ${className}`}
          style={style}
        />
      </picture>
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
export function Particles({ count = 7 }: { count?: number }) {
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
export function ScrollCue({ light = true }: { light?: boolean }) {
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
export function GildDivider({ className = "" }: { className?: string }) {
  return (
    <div className={`mx-auto flex items-center justify-center gap-3 text-[var(--t-accent-soft)] ${className}`}>
      <span className="t-gild-line t-draw h-px w-16 sm:w-24" />
      <span className="t-twinkle text-xs">✦</span>
      <span className="t-gild-line t-draw h-px w-16 sm:w-24" />
    </div>
  );
}

export function Anchors({ m, tone = "accent" }: { m: Model; tone?: "accent" | "light" | "outline" }) {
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

export function MemoriesChip({ m, light = false }: { m: Model; light?: boolean }) {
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
