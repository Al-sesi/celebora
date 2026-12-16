import { celebrationImage } from "@/lib/site";
import { getOccasionCategory } from "@/lib/occasions";
import type { ColorSettings, OccasionCategorySlug, SiteSettings } from "@/lib/types";

export const FONT_STACKS = {
  cormorant: 'var(--font-cormorant), "Cormorant Garamond", Georgia, serif',
  manrope: 'var(--font-manrope), Manrope, ui-sans-serif, system-ui, sans-serif',
  italiana: 'var(--font-italiana), Italiana, Georgia, serif',
  dmserif: 'var(--font-dmserif), "DM Serif Display", Georgia, serif',
  greatvibes: 'var(--font-greatvibes), "Great Vibes", cursive',
  grotesk: 'var(--font-grotesk), "Space Grotesk", ui-sans-serif, system-ui, sans-serif',
  playfair: 'var(--font-playfair), "Playfair Display", Georgia, serif',
  baskerville: 'var(--font-baskerville), "Libre Baskerville", Georgia, serif',
  bodoni: 'var(--font-bodoni), "Bodoni Moda", Georgia, serif',
  fraunces: 'var(--font-fraunces), Fraunces, Georgia, serif',
} as const;

export type FontKey = keyof typeof FONT_STACKS;

export type FontPairDef = {
  id: string;
  name: string;
  hint: string;
  display: FontKey;
  body: FontKey;
  script?: FontKey;
};

export const FONT_PAIRS: FontPairDef[] = [
  { id: "lumiere", name: "Lumière", hint: "Playfair Display · Manrope", display: "playfair", body: "manrope" },
  {
    id: "romantique",
    name: "Romantique",
    hint: "Cormorant · Great Vibes · Manrope",
    display: "cormorant",
    body: "manrope",
    script: "greatvibes",
  },
  { id: "heritage", name: "Heritage", hint: "DM Serif Display · Manrope", display: "dmserif", body: "manrope" },
  { id: "delicat", name: "Délicat", hint: "Italiana · Manrope", display: "italiana", body: "manrope" },
  { id: "moderne", name: "Moderne", hint: "Space Grotesk · Manrope", display: "grotesk", body: "manrope" },
  { id: "editorial", name: "Editorial", hint: "Fraunces · Manrope", display: "fraunces", body: "manrope" },
  { id: "contempo", name: "Contempo", hint: "Fraunces · Space Grotesk", display: "fraunces", body: "grotesk" },
  { id: "classique", name: "Classique", hint: "Libre Baskerville · Manrope", display: "baskerville", body: "manrope" },
  { id: "royale", name: "Royale", hint: "Bodoni Moda · Manrope", display: "bodoni", body: "manrope" },
];

export function getFontPair(id: string | null | undefined): FontPairDef {
  return FONT_PAIRS.find((pair) => pair.id === id) ?? FONT_PAIRS[0];
}

export type HeroKey =
  | "aurelia"
  | "lumen"
  | "adaeze"
  | "rosalie"
  | "fete"
  | "laurel"
  | "meridian"
  | "heirloom"
  | "monarch"
  | "verve"
  | "soleil"
  | "zuri"
  | "nocturne"
  | "celeste";

export type TemplateDef = {
  slug: string;
  name: string;
  style: string;
  /** Marketing label shown on cards, e.g. "Weddings · Engagements". */
  occasionLabel: string;
  categories: OccasionCategorySlug[];
  description: string;
  features: string[];
  image: string;
  accent: string;
  colors: ColorSettings;
  fontPair: string;
  hero: HeroKey;
  demoCategory: OccasionCategorySlug;
  demoOccasionSlug: string;
  /** When set, only these paid plans may use the design (e.g. ["luxury"]). */
  packages?: string[];
};

export const TEMPLATES: TemplateDef[] = [
  {
    slug: "aurelia",
    name: "Aurelia",
    style: "Luxury",
    occasionLabel: "Weddings · Engagements",
    categories: ["weddings", "other"],
    description:
      "A refined, editorial layout with gilded details, a cinematic framed cover and a full story of your day.",
    features: [
      "Cinematic full-bleed cover",
      "Gilded frame & monogram details",
      "Story, schedule & dress code",
      "Countdown timer",
      "Gallery with lightbox",
      "RSVP & guest messages",
    ],
    image: celebrationImage(
      "an elegant luxury wedding website preview, refined typography and minimal gilded design on a screen",
      "portrait_16_9",
    ),
    accent: "#b28a45",
    colors: {
      background: "#f8f2e7",
      surface: "#fffdf8",
      ink: "#2b2419",
      muted: "#7a6c57",
      accent: "#b28a45",
      accentSoft: "#e7d6ae",
      onAccent: "#1d170d",
      line: "#e6d9c2",
    },
    fontPair: "lumiere",
    hero: "aurelia",
    demoCategory: "weddings",
    demoOccasionSlug: "white-wedding",
  },
  {
    slug: "lumen",
    name: "Lumen",
    style: "Minimalist",
    occasionLabel: "All occasions",
    categories: ["weddings", "birthdays", "family", "education", "corporate", "other"],
    description:
      "Quiet, spacious and modern. Soft type and generous whitespace let your photographs speak.",
    features: [
      "Split-screen editorial cover",
      "Ultra-clean typography",
      "Whitespace-first sections",
      "Works for any occasion",
      "Gallery with lightbox",
      "RSVP form",
    ],
    image: celebrationImage(
      "a minimalist celebration website design preview, soft neutral tones and clean generous whitespace",
      "portrait_16_9",
    ),
    accent: "#8c7a5b",
    colors: {
      background: "#faf8f4",
      surface: "#ffffff",
      ink: "#1e1c18",
      muted: "#7c766b",
      accent: "#8c7a5b",
      accentSoft: "#ece7dc",
      onAccent: "#ffffff",
      line: "#e8e2d7",
    },
    fontPair: "delicat",
    hero: "lumen",
    demoCategory: "weddings",
    demoOccasionSlug: "engagement",
  },
  {
    slug: "adaeze",
    name: "Adaeze",
    style: "Traditional African",
    occasionLabel: "Traditional ceremonies · Family",
    categories: ["weddings", "family", "other", "birthdays"],
    description:
      "Celebrate culture in rich colour — Ankara-inspired pattern bands, terracotta and emerald blocks, and warm festive layouts.",
    features: [
      "Ankara-inspired pattern bands",
      "Bold colour-block hero",
      "Terracotta & emerald palette",
      "Story, schedule & dress code",
      "Gallery with lightbox",
      "RSVP form",
    ],
    image: celebrationImage(
      "a traditional African celebration invitation design preview, vibrant colourful patterns and elegant layout",
      "portrait_16_9",
    ),
    accent: "#b4532a",
    colors: {
      background: "#f5e8d4",
      surface: "#fff7ea",
      ink: "#2c1a11",
      muted: "#7b5a44",
      accent: "#b4532a",
      accentSoft: "#1f5a45",
      onAccent: "#fff8ef",
      line: "#e4c9a6",
    },
    fontPair: "heritage",
    hero: "adaeze",
    demoCategory: "weddings",
    demoOccasionSlug: "traditional-wedding",
  },
  {
    slug: "rosalie",
    name: "Rosalie",
    style: "Romantic Floral",
    occasionLabel: "Weddings · Engagements · Birthdays",
    categories: ["weddings", "birthdays", "family"],
    description:
      "Romantic florals, blush tones, arched photography and graceful script for a tender, intimate celebration.",
    features: [
      "Arched cover photograph",
      "Botanical corner ornaments",
      "Blush & sage palette",
      "Story, schedule & dress code",
      "Gallery with lightbox",
      "RSVP form",
    ],
    image: celebrationImage(
      "a romantic floral celebration website preview with blush pink roses and soft script typography",
      "portrait_16_9",
    ),
    accent: "#c27a86",
    colors: {
      background: "#fbf1ef",
      surface: "#fffafa",
      ink: "#472b31",
      muted: "#8a6a70",
      accent: "#c27a86",
      accentSoft: "#93a58a",
      onAccent: "#ffffff",
      line: "#f0d9d6",
    },
    fontPair: "romantique",
    hero: "rosalie",
    demoCategory: "weddings",
    demoOccasionSlug: "engagement",
  },
  {
    slug: "fete",
    name: "Fête",
    style: "Modern",
    occasionLabel: "Birthdays · Celebrations",
    categories: ["birthdays", "family", "other"],
    description:
      "Playful and bright with bold colour blocks, rounded photo cards, confetti dots and a lively party feel.",
    features: [
      "Playful colour-block cover",
      "Confetti & sticker accents",
      "Party programme timeline",
      "Countdown timer",
      "Gallery with lightbox",
      "RSVP form",
    ],
    image: celebrationImage(
      "a modern birthday celebration website preview, playful bright colours and clean contemporary layout",
      "portrait_16_9",
    ),
    accent: "#e07b39",
    colors: {
      background: "#fff6e4",
      surface: "#ffffff",
      ink: "#20242e",
      muted: "#6b7080",
      accent: "#e07b39",
      accentSoft: "#2f9e94",
      onAccent: "#ffffff",
      line: "#f3e3c8",
    },
    fontPair: "moderne",
    hero: "fete",
    demoCategory: "birthdays",
    demoOccasionSlug: "30th-birthday",
  },
  {
    slug: "laurel",
    name: "Laurel",
    style: "Elegant",
    occasionLabel: "Graduations · Awards",
    categories: ["education", "corporate", "other"],
    description:
      "Classic and proud, with a preppy stacked cover, achievement lists and a timeline for the celebration.",
    features: [
      "Classic stacked cover",
      "Laurel & rule accents",
      "Achievements section",
      "Ceremony programme",
      "Gallery with lightbox",
      "RSVP form",
    ],
    image: celebrationImage(
      "an elegant graduation celebration website preview, classic academic styling with deep tones and gold",
      "portrait_16_9",
    ),
    accent: "#a9853a",
    colors: {
      background: "#f2f1ea",
      surface: "#ffffff",
      ink: "#1f2b26",
      muted: "#66736d",
      accent: "#a9853a",
      accentSoft: "#3f5d55",
      onAccent: "#ffffff",
      line: "#dfe2d7",
    },
    fontPair: "contempo",
    hero: "laurel",
    demoCategory: "education",
    demoOccasionSlug: "graduation",
  },
  {
    slug: "meridian",
    name: "Meridian",
    style: "Luxury Corporate",
    occasionLabel: "Corporate events · Conferences",
    categories: ["corporate", "education", "other"],
    description:
      "Polished and structured. A dark, architectural hero with agenda rows, speaker profiles and registration built for professional events.",
    features: [
      "Dark architectural cover",
      "Agenda & speaker profiles",
      "Sponsor wall",
      "Registration form",
      "Structured grid layout",
      "Gallery with lightbox",
    ],
    image: celebrationImage(
      "a luxury corporate event website preview, structured sleek layout with dark elegant styling",
      "portrait_16_9",
    ),
    accent: "#c9a96a",
    colors: {
      background: "#14161a",
      surface: "#1c1f25",
      ink: "#f0ece3",
      muted: "#9aa1ab",
      accent: "#c9a96a",
      accentSoft: "#2b3038",
      onAccent: "#14161a",
      line: "#2c313a",
    },
    fontPair: "moderne",
    hero: "meridian",
    demoCategory: "corporate",
    demoOccasionSlug: "conference",
  },
  {
    slug: "heirloom",
    name: "Heirloom",
    style: "Vintage",
    occasionLabel: "Anniversaries · Memorials",
    categories: ["other", "family", "weddings", "birthdays"],
    description:
      "Timeless serifs, aged paper texture and a keepsake feel for stories worth preserving.",
    features: [
      "Framed vintage cover",
      "Aged paper texture",
      "Double-rule borders & seal",
      "Story & programme",
      "Gallery with lightbox",
      "RSVP form",
    ],
    image: celebrationImage(
      "a classic vintage celebration website preview, aged paper texture and timeless serif typography",
      "portrait_16_9",
    ),
    accent: "#8a6a3b",
    colors: {
      background: "#f3ead8",
      surface: "#fbf5e8",
      ink: "#3a2c1e",
      muted: "#7d6a52",
      accent: "#8a6a3b",
      accentSoft: "#d9c6a3",
      onAccent: "#fffaf0",
      line: "#ddccb0",
    },
    fontPair: "classique",
    hero: "heirloom",
    demoCategory: "other",
    demoOccasionSlug: "marriage-anniversary",
  },
  {
    slug: "monarch",
    name: "Monarch",
    style: "Royal",
    occasionLabel: "Weddings · Anniversaries",
    categories: ["weddings", "other", "corporate", "family"],
    description:
      "Regal burgundy and gold, symmetrical crest motifs and ornate double borders for once-in-a-lifetime occasions.",
    features: [
      "Symmetrical crest cover",
      "Burgundy & gold palette",
      "Ornate double-rule frames",
      "Countdown & schedule",
      "Gallery with lightbox",
      "RSVP form",
    ],
    image: celebrationImage(
      "a royal regal celebration website preview with deep burgundy and gold ornate details, majestic aesthetic",
      "portrait_16_9",
    ),
    accent: "#6b2338",
    colors: {
      background: "#f6efe4",
      surface: "#fffdf9",
      ink: "#2a1622",
      muted: "#77636e",
      accent: "#6b2338",
      accentSoft: "#c9a24b",
      onAccent: "#fff8ee",
      line: "#e5d6c4",
    },
    fontPair: "royale",
    hero: "monarch",
    demoCategory: "weddings",
    demoOccasionSlug: "white-wedding",
  },
  {
    slug: "verve",
    name: "Verve",
    style: "Contemporary",
    occasionLabel: "All occasions",
    categories: ["weddings", "birthdays", "family", "education", "corporate", "other"],
    description:
      "Bold editorial type, overlapping photography and confident indigo and coral accents for a modern celebration.",
    features: [
      "Oversized type cover",
      "Overlapping photo grid",
      "Indigo & coral palette",
      "Works for any occasion",
      "Gallery with lightbox",
      "RSVP form",
    ],
    image: celebrationImage(
      "a bold contemporary editorial celebration website preview, oversized typography with indigo and coral accents",
      "portrait_16_9",
    ),
    accent: "#3b4bdc",
    colors: {
      background: "#f3f0e8",
      surface: "#ffffff",
      ink: "#15151c",
      muted: "#63646e",
      accent: "#3b4bdc",
      accentSoft: "#ff6b4a",
      onAccent: "#ffffff",
      line: "#dcdad2",
    },
    fontPair: "contempo",
    hero: "verve",
    demoCategory: "birthdays",
    demoOccasionSlug: "sweet-sixteen",
  },
  {
    slug: "soleil",
    name: "Soleil",
    style: "Golden Hour",
    occasionLabel: "Weddings · Birthdays · Family",
    categories: ["weddings", "birthdays", "family", "other"],
    description:
      "Sun-warmed amber and cream with a slow-turning sunburst, arched photography and editorial type for celebrations that glow.",
    features: [
      "Sunburst golden-hour cover",
      "Arched photo frame",
      "Warm amber & cream palette",
      "Story, schedule & dress code",
      "Gallery with lightbox",
      "RSVP form",
    ],
    image: celebrationImage(
      "a golden hour celebration website preview, warm amber sunburst rays and cream editorial typography",
      "portrait_16_9",
    ),
    accent: "#d98e32",
    colors: {
      background: "#fdf4e7",
      surface: "#fffaf2",
      ink: "#3a2a18",
      muted: "#8a6f4d",
      accent: "#d98e32",
      accentSoft: "#f2c66d",
      onAccent: "#2a1c08",
      line: "#f0dcc0",
    },
    fontPair: "editorial",
    hero: "soleil",
    demoCategory: "weddings",
    demoOccasionSlug: "engagement",
  },
  {
    slug: "zuri",
    name: "Zuri",
    style: "Bold Contemporary",
    occasionLabel: "Birthdays · Celebrations",
    categories: ["birthdays", "family", "other", "weddings"],
    description:
      "Confident magenta and tangerine, oversized type, floating sticker shapes and a playful photo stack for loud, joyful celebrations.",
    features: [
      "Oversized bold type cover",
      "Floating sticker & confetti accents",
      "Magenta & tangerine palette",
      "Party programme timeline",
      "Gallery with lightbox",
      "RSVP form",
    ],
    image: celebrationImage(
      "a bold contemporary celebration website preview, magenta and tangerine colour blocks with oversized playful typography",
      "portrait_16_9",
    ),
    accent: "#b83280",
    colors: {
      background: "#faf5f2",
      surface: "#ffffff",
      ink: "#241a2e",
      muted: "#6f6478",
      accent: "#b83280",
      accentSoft: "#f2994a",
      onAccent: "#ffffff",
      line: "#e9dfe6",
    },
    fontPair: "moderne",
    hero: "zuri",
    demoCategory: "birthdays",
    demoOccasionSlug: "30th-birthday",
  },
  {
    slug: "nocturne",
    name: "Nocturne",
    style: "Cinematic Noir",
    occasionLabel: "Weddings · Anniversaries",
    categories: ["weddings", "other", "family"],
    description:
      "A cinematic, after-dark experience — slow-drifting photography, champagne-gold shimmer, floating light and oversized serif type for a truly luxurious celebration.",
    features: [
      "Cinematic drifting cover",
      "Champagne gold shimmer",
      "Floating light particles",
      "Oversized serif typography",
      "Gallery with lightbox",
      "RSVP & guest messages",
    ],
    image: celebrationImage(
      "a cinematic noir luxury wedding website preview, dark charcoal with champagne gold shimmer and dramatic serif typography",
      "portrait_16_9",
    ),
    accent: "#d4af6a",
    colors: {
      background: "#0d0d11",
      surface: "#16161c",
      ink: "#f3ece0",
      muted: "#a89f8e",
      accent: "#d4af6a",
      accentSoft: "#2a2620",
      onAccent: "#0d0d11",
      line: "#2c2a26",
    },
    fontPair: "royale",
    hero: "nocturne",
    demoCategory: "weddings",
    demoOccasionSlug: "white-wedding",
    packages: ["luxury"],
  },
  {
    slug: "celeste",
    name: "Celeste",
    style: "Celestial Luxury",
    occasionLabel: "Weddings · Engagements",
    categories: ["weddings", "family", "other"],
    description:
      "A midnight sky of twinkling stars, a crescent-arched portrait and graceful script — a dreamlike celebration written in the stars.",
    features: [
      "Twinkling starfield cover",
      "Crescent-arched portrait",
      "Starlight gold & midnight palette",
      "Graceful script typography",
      "Gallery with lightbox",
      "RSVP form",
    ],
    image: celebrationImage(
      "a celestial luxury wedding website preview, midnight navy starfield with gold crescent arch and elegant script typography",
      "portrait_16_9",
    ),
    accent: "#e8c877",
    colors: {
      background: "#0b1220",
      surface: "#121c30",
      ink: "#eef2fb",
      muted: "#9aa7c2",
      accent: "#e8c877",
      accentSoft: "#3a4a72",
      onAccent: "#0b1220",
      line: "#24304a",
    },
    fontPair: "romantique",
    hero: "celeste",
    demoCategory: "weddings",
    demoOccasionSlug: "engagement",
    packages: ["luxury"],
  },
];

export function getTemplate(slug: string | null | undefined): TemplateDef {
  return TEMPLATES.find((t) => t.slug === slug) ?? TEMPLATES[0];
}

export function templatesForCategory(categorySlug: string): TemplateDef[] {
  const matching = TEMPLATES.filter((t) => t.categories.includes(categorySlug as OccasionCategorySlug));
  return matching.length > 0 ? matching : TEMPLATES;
}

export function resolveColors(colors: Partial<ColorSettings> | undefined, template: TemplateDef): ColorSettings {
  return { ...template.colors, ...(colors ?? {}) };
}

export function defaultSettingsFor(categorySlug: string, templateSlug: string): SiteSettings {
  const category = getOccasionCategory(categorySlug);
  const template = getTemplate(templateSlug);
  return {
    fontPair: template.fontPair,
    colors: { ...template.colors },
    backgroundImage: "",
    sectionOrder: [...category.defaultSections],
    hiddenSections: [],
    sectionTitles: {},
    customSections: [],
    rsvp: {
      enabled: true,
      requireEmail: true,
      allowPlusOnes: true,
      maxGuests: 4,
      closed: false,
    },
    privacy: {
      siteAccess: "public",
      galleryAccess: "public",
      downloadsEnabled: true,
      guestUploadsEnabled: false,
    },
  };
}
