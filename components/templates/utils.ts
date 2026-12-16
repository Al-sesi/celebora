import type { CSSProperties } from "react";
import { mediaUrl } from "@/lib/media";
import { getFontPair, resolveColors, type TemplateDef } from "@/lib/templates";
import type { SiteRenderData } from "@/lib/types";

export function templateStyle(data: SiteRenderData, template: TemplateDef): CSSProperties {
  const colors = resolveColors(data.settings.colors, template);
  const pair = getFontPair(data.settings.fontPair || template.fontPair);
  return {
    "--t-bg": colors.background,
    "--t-surface": colors.surface,
    "--t-ink": colors.ink,
    "--t-muted": colors.muted,
    "--t-accent": colors.accent,
    "--t-accent-soft": colors.accentSoft,
    "--t-on-accent": colors.onAccent,
    "--t-line": colors.line,
    "--t-display": `var(--t-font-${pair.display})`,
    "--t-body": `var(--t-font-${pair.body})`,
    "--t-script": `var(--t-font-${pair.script ?? pair.display})`,
    "--t-font-cormorant": 'var(--font-cormorant), "Cormorant Garamond", Georgia, serif',
    "--t-font-manrope": "var(--font-manrope), Manrope, ui-sans-serif, system-ui, sans-serif",
    "--t-font-italiana": "var(--font-italiana), Italiana, Georgia, serif",
    "--t-font-dmserif": 'var(--font-dmserif), "DM Serif Display", Georgia, serif',
    "--t-font-greatvibes": 'var(--font-greatvibes), "Great Vibes", cursive',
    "--t-font-grotesk": "var(--font-grotesk), Space Grotesk, ui-sans-serif, system-ui, sans-serif",
    "--t-font-playfair": 'var(--font-playfair), "Playfair Display", Georgia, serif',
    "--t-font-baskerville": 'var(--font-baskerville), "Libre Baskerville", Georgia, serif',
    "--t-font-bodoni": 'var(--font-bodoni), "Bodoni Moda", Georgia, serif',
    "--t-font-fraunces": "var(--font-fraunces), Fraunces, Georgia, serif",
  } as CSSProperties;
}

export function displayNames(data: SiteRenderData): { primary: string; secondary: string } {
  const c = data.content;
  if (c.brideName.trim() || c.groomName.trim()) {
    return { primary: c.brideName.trim() || c.groomName.trim(), secondary: c.groomName.trim() };
  }
  return { primary: c.title.trim() || c.hostName.trim(), secondary: "" };
}

export function monogramOf(text: string): string {
  const words = text
    .replace(/&/g, " ")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "C";
  if (words.length === 1) return words[0].slice(0, 1).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

export function coverImageOf(data: SiteRenderData): string {
  const c = data.content;
  const hero = mediaUrl(c.heroImage, data.mediaUrls);
  if (hero) return hero;
  const background = mediaUrl(data.settings.backgroundImage, data.mediaUrls);
  if (background) return background;
  const first = data.albums.flatMap((a) => a.media).find((m) => m.kind === "image");
  return first?.url || first?.thumbUrl || "";
}

export function galleryImagesOf(data: SiteRenderData): string[] {
  return data.albums
    .flatMap((a) => a.media)
    .filter((m) => m.kind === "image")
    .map((m) => m.url);
}

/** Picks a few images from the gallery to act as collage accents in heroes. */
export function sideImagesOf(data: SiteRenderData, count = 2): string[] {
  const cover = coverImageOf(data);
  const images = galleryImagesOf(data).filter((url) => url !== cover);
  return images.slice(0, count);
}

export function eventTargetIso(date: string | null | undefined, time?: string | null): string | null {
  if (!date) return null;
  return `${date}T${time && time.length >= 4 ? time : "00:00"}:00`;
}

export function hasText(value: string | null | undefined): value is string {
  return typeof value === "string" && value.trim().length > 0;
}
