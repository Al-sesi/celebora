import { celebrationMs } from "@/lib/countdown-schedule";
import type { ColorSettings } from "@/lib/types";

/**
 * Pure, isomorphic helpers for the downloadable social countdown graphics.
 * No DOM or server-only imports here so both the canvas renderer and tests can use it.
 */

export type CountdownFormatId = "portrait" | "square" | "story";

export type CountdownFormat = {
  id: CountdownFormatId;
  label: string;
  ratio: string;
  width: number;
  height: number;
};

export const COUNTDOWN_FORMATS: CountdownFormat[] = [
  { id: "portrait", label: "Portrait", ratio: "4:5", width: 1080, height: 1350 },
  { id: "square", label: "Square", ratio: "1:1", width: 1080, height: 1080 },
  { id: "story", label: "Story", ratio: "9:16", width: 1080, height: 1920 },
];

export const DEFAULT_COUNTDOWN_FORMAT: CountdownFormatId = "portrait";

export function countdownFormat(id: CountdownFormatId): CountdownFormat {
  return COUNTDOWN_FORMATS.find((f) => f.id === id) ?? COUNTDOWN_FORMATS[0];
}

export const COUNTDOWN_MOTIFS = [
  "gold_frame",
  "royal",
  "noir",
  "floral",
  "adire",
  "celestial",
  "deco",
  "sunburst",
  "editorial",
  "modern",
  "laurel",
  "arch",
  "festive",
  "waves",
] as const;

export type CountdownMotif = (typeof COUNTDOWN_MOTIFS)[number];

/** Every built-in template mapped to the decorative family used for its countdown graphic. */
export const MOTIF_BY_TEMPLATE: Record<string, CountdownMotif> = {
  aurelia: "gold_frame",
  lumen: "editorial",
  adaeze: "adire",
  rosalie: "floral",
  fete: "modern",
  laurel: "laurel",
  meridian: "noir",
  heirloom: "gold_frame",
  monarch: "royal",
  verve: "modern",
  soleil: "sunburst",
  zuri: "modern",
  nocturne: "noir",
  celeste: "celestial",
  marigold: "floral",
  harbour: "waves",
  sankofa: "adire",
  paperbark: "floral",
  gazette: "editorial",
  palais: "gold_frame",
  terra: "floral",
  soiree: "deco",
  hanami: "floral",
  marble: "modern",
  aurora: "celestial",
  sovereign: "royal",
  seraphina: "gold_frame",
  elysian: "gold_frame",
  mirage: "sunburst",
  reverie: "floral",
  atelier: "editorial",
  cascade: "editorial",
  vows: "gold_frame",
  sprinkle: "festive",
  gilded: "noir",
  muse: "editorial",
  onyx: "modern",
  evermore: "floral",
  jubilee: "royal",
  promise: "gold_frame",
  scholar: "laurel",
  honours: "laurel",
  oriki: "adire",
  lullaby: "celestial",
  blossom: "floral",
  halo: "gold_frame",
  nest: "festive",
  grace: "waves",
  sanctuary: "arch",
  serene: "waves",
  psalm: "arch",
  barakah: "arch",
  noor: "arch",
  ameen: "arch",
  summit: "modern",
  launchpad: "modern",
  accolade: "royal",
  emeritus: "gold_frame",
  legacy: "editorial",
  encore: "editorial",
  homecoming: "arch",
  alumni: "laurel",
  gather: "festive",
  hearth: "arch",
  abode: "editorial",
  porch: "sunburst",
  praise: "sunburst",
  sanctum: "arch",
  faith: "celestial",
  remembrance: "floral",
  eternal: "celestial",
  canvas: "editorial",
  quadrangle: "arch",
  archway: "arch",
  keynote: "editorial",
  colloquium: "editorial",
  chancellor: "gold_frame",
  rally: "festive",
  guild: "modern",
  jolt: "festive",
  afterglow: "sunburst",
  limelight: "deco",
};

/** Resolves the decorative family for a template, with keyword fallbacks for catalogue additions. */
export function motifForTemplate(template: { slug: string; style?: string; name?: string }): CountdownMotif {
  const direct = MOTIF_BY_TEMPLATE[template.slug];
  if (direct) return direct;
  const haystack = `${template.slug} ${template.style ?? ""} ${template.name ?? ""}`.toLowerCase();
  const rules: [RegExp, CountdownMotif][] = [
    [/floral|botanic|flower|petal|rose|garden|bloom|blossom/, "floral"],
    [/celestial|star|moon|night|cosmic|sky/, "celestial"],
    [/islam|mihrab|mosque|ramadan|eid|lantern/, "arch"],
    [/deco/, "deco"],
    [/african|adire|kente|ankara|tribal/, "adire"],
    [/laurel|academic|scholar|graduate|graduation|honou?r|alumni/, "laurel"],
    [/arch|cathedral|chapel|sanctuary|doorway|triptych/, "arch"],
    [/wave|coast|ocean|sea|water|harbour/, "waves"],
    [/confetti|party|playful|pop|scrapbook|festive/, "festive"],
    [/sunburst|golden|sunny|sun|warm/, "sunburst"],
    [/royal|regal|crown|emerald/, "royal"],
    [/noir|nocturne|midnight|corporate/, "noir"],
    [/gold|gilded|luxe|luxury|classic|ornate|vintage|invitation|ivory|crest/, "gold_frame"],
    [/modern|bold|contemporary|sharp|minimal|editorial|print|bento/, "modern"],
  ];
  for (const [pattern, motif] of rules) {
    if (pattern.test(haystack)) return motif;
  }
  return "editorial";
}

export type CountdownDesign = {
  templateSlug: string;
  templateName: string;
  templateStyle: string;
  motif: CountdownMotif;
  colors: ColorSettings;
  dark: boolean;
  isCouple: boolean;
  names: { primary: string; secondary: string };
  monogram: string;
  eyebrow: string;
  tagline: string;
  date: string;
  time: string | null;
  dateText: string;
  /** Active event's time range, e.g. "2:00 PM – 6:00 PM"; empty when no time is scheduled. */
  timeText: string;
  /** Active event title; empty for single-date celebrations without scheduled events. */
  eventName: string;
  venue: string;
  photoUrl: string;
  categorySlug: string;
};

/** Event-independent part of a countdown design; combined with the live selection to form a CountdownDesign. */
export type CountdownBaseDesign = Omit<
  CountdownDesign,
  "date" | "time" | "dateText" | "timeText" | "eventName" | "venue" | "photoUrl"
>;

export type CountdownTile = { label: "Days" | "Hours" | "Minutes"; value: number };

export type CountdownView =
  | { kind: "begun"; targetMs: number | null }
  | {
      kind: "counting";
      targetMs: number;
      days: number;
      hours: number;
      minutes: number;
      seconds: number;
      number: number;
      unit: string;
      headline: string;
      tiles: CountdownTile[];
    };

/** Celebration-local wall clock (Africa/Lagos) for date + start time, 00:00 when no time is set. */
export function countdownTargetMs(date: string | null | undefined, time?: string | null): number | null {
  return celebrationMs(date, time);
}

export function countdownView(
  date: string | null | undefined,
  time: string | null | undefined,
  nowMs: number,
): CountdownView {
  const targetMs = countdownTargetMs(date, time);
  if (targetMs === null) return { kind: "begun", targetMs: null };
  const diff = targetMs - nowMs;
  if (diff <= 0) return { kind: "begun", targetMs };

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  let number: number;
  let unit: string;
  let tiles: CountdownTile[];
  if (days >= 1) {
    number = days;
    unit = days === 1 ? "DAY" : "DAYS";
    tiles = [
      { label: "Days", value: days },
      { label: "Hours", value: hours },
      { label: "Minutes", value: minutes },
    ];
  } else if (hours >= 1) {
    number = hours;
    unit = hours === 1 ? "HOUR" : "HOURS";
    tiles = [
      { label: "Hours", value: hours },
      { label: "Minutes", value: minutes },
    ];
  } else {
    number = Math.max(1, minutes);
    unit = number === 1 ? "MINUTE" : "MINUTES";
    tiles = [{ label: "Minutes", value: number }];
  }

  return {
    kind: "counting",
    targetMs,
    days,
    hours,
    minutes,
    seconds,
    number,
    unit,
    headline: `${number} ${unit} TO GO`,
    tiles,
  };
}

export function defaultTagline(isCouple: boolean, categorySlug?: string | null): string {
  if (isCouple) return "Our big day is coming!";
  if (categorySlug === "birthdays") return "The countdown is on!";
  return "Counting down to the day";
}

export function slugifyFileName(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
    .replace(/-+$/g, "");
}

export function countdownFileName(
  design: Pick<CountdownDesign, "names" | "templateSlug">,
  format: Pick<CountdownFormat, "width" | "height">,
): string {
  const fromNames = slugifyFileName([design.names.primary, design.names.secondary].filter(Boolean).join(" "));
  const base = fromNames || slugifyFileName(design.templateSlug) || "celebration";
  return `${base}-countdown-${format.width}x${format.height}.png`;
}

function parseSimpleColor(color: string): { r: number; g: number; b: number } | null {
  const text = (color || "").trim();
  let match = /^#([0-9a-f]{3,4})$/i.exec(text);
  if (match) {
    const h = match[1];
    return {
      r: parseInt(h[0] + h[0], 16),
      g: parseInt(h[1] + h[1], 16),
      b: parseInt(h[2] + h[2], 16),
    };
  }
  match = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(text);
  if (match) {
    const n = parseInt(match[1], 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }
  match = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i.exec(text);
  if (match) return { r: Number(match[1]), g: Number(match[2]), b: Number(match[3]) };
  return null;
}

/** WCAG relative luminance of a colour (0 = black, 1 = white). Unknown formats count as light. */
export function relativeLuminance(color: string): number {
  const rgb = parseSimpleColor(color);
  if (!rgb) return 1;
  const channel = (value: number) => {
    const s = Math.min(255, Math.max(0, value)) / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b);
}

export function isDarkColor(color: string): boolean {
  return relativeLuminance(color) < 0.3;
}
