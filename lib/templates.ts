import { celebrationImage } from "@/lib/site";
import { getOccasionCategory } from "@/lib/occasions";
import type { BuiltinSectionId } from "@/lib/sections";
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
  | "celeste"
  | "marigold"
  | "harbour"
  | "sankofa"
  | "paperbark"
  | "gazette"
  | "palais"
  | "terra"
  | "soiree"
  | "hanami"
  | "marble"
  | "aurora"
  | "sovereign"
  | "seraphina"
  | "elysian"
  | "mirage";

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
    packages: ["premium", "luxury"],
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
    packages: ["premium", "luxury"],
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
    packages: ["premium", "luxury"],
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
    packages: ["premium", "luxury"],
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
    packages: ["premium", "luxury"],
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
    packages: ["premium", "luxury"],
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

  /* ------------------------------ Classic ------------------------------ */
  {
    slug: "marigold",
    name: "Marigold",
    style: "Bright & Warm",
    occasionLabel: "Birthdays · Family",
    categories: ["birthdays", "family", "other"],
    description:
      "Sunlit and welcoming. A marigold arch frames the cover photograph, the type is warm and generous, and every section arrives at a friendly pace.",
    features: [
      "Sun-arch cover photograph",
      "Warm marigold palette",
      "Party programme timeline",
      "Countdown timer",
      "Gallery with lightbox",
      "RSVP form",
    ],
    image: celebrationImage(
      "a bright warm birthday celebration website preview, marigold yellow and cream palette, arched photograph and friendly editorial typography on a screen",
      "portrait_16_9",
    ),
    accent: "#e0912b",
    colors: {
      background: "#fff8e8",
      surface: "#ffffff",
      ink: "#2b2114",
      muted: "#7c6a4f",
      accent: "#e0912b",
      accentSoft: "#f6d58a",
      onAccent: "#2b1c05",
      line: "#f1dfb9",
    },
    fontPair: "editorial",
    hero: "marigold",
    demoCategory: "birthdays",
    demoOccasionSlug: "30th-birthday",
  },
  {
    slug: "harbour",
    name: "Harbour",
    style: "Coastal Clean",
    occasionLabel: "Weddings · Engagements",
    categories: ["weddings", "other", "family"],
    description:
      "Crisp teal and sand, a wide photograph and a tidy date-and-place row. Built for celebrations by the water or anywhere that calls for calm.",
    features: [
      "Wide cover with tide panel",
      "Teal & sand palette",
      "Date, time and place at a glance",
      "Schedule with directions",
      "Gallery with lightbox",
      "RSVP form",
    ],
    image: celebrationImage(
      "a clean coastal wedding website preview, deep teal and sand palette, crisp serif typography and wide photograph on a screen",
      "portrait_16_9",
    ),
    accent: "#1f6f8b",
    colors: {
      background: "#f4f7f8",
      surface: "#ffffff",
      ink: "#14262f",
      muted: "#5d7079",
      accent: "#1f6f8b",
      accentSoft: "#bfe0ea",
      onAccent: "#ffffff",
      line: "#d9e6ea",
    },
    fontPair: "lumiere",
    hero: "harbour",
    demoCategory: "weddings",
    demoOccasionSlug: "engagement",
  },
  {
    slug: "sankofa",
    name: "Sankofa",
    style: "Heritage Modern",
    occasionLabel: "Traditional ceremonies · Family",
    categories: ["weddings", "family", "birthdays", "other"],
    description:
      "Emerald and gold with woven stripe bands and a stacked photo column. Honouring heritage without losing the clean layout underneath.",
    features: [
      "Woven stripe bands",
      "Emerald & gold palette",
      "Stacked photo column",
      "Story, schedule & dress code",
      "Gallery with lightbox",
      "RSVP form",
    ],
    image: celebrationImage(
      "a modern African heritage celebration website preview, emerald green and gold geometric bands with bold serif typography on a screen",
      "portrait_16_9",
    ),
    accent: "#1f6b4a",
    colors: {
      background: "#f7f1e3",
      surface: "#fffaf0",
      ink: "#1d2a22",
      muted: "#5f6b5f",
      accent: "#1f6b4a",
      accentSoft: "#d9a441",
      onAccent: "#fffaf0",
      line: "#e3d7bd",
    },
    fontPair: "heritage",
    hero: "sankofa",
    demoCategory: "family",
    demoOccasionSlug: "naming-ceremony",
  },
  {
    slug: "paperbark",
    name: "Paperbark",
    style: "Botanical Minimal",
    occasionLabel: "Weddings · Family",
    categories: ["weddings", "family", "other"],
    description:
      "Sage and cream with a hand-drawn wreath around your monogram and two tall photographs either side. Quiet, soft and unhurried.",
    features: [
      "Monogram wreath cover",
      "Sage & cream palette",
      "Twin portrait frames",
      "Story, schedule & dress code",
      "Gallery with lightbox",
      "RSVP form",
    ],
    image: celebrationImage(
      "a soft botanical minimal wedding website preview, sage green and cream palette, delicate wreath ornament and airy typography on a screen",
      "portrait_16_9",
    ),
    accent: "#6f8f6a",
    colors: {
      background: "#f6f7f2",
      surface: "#ffffff",
      ink: "#232a22",
      muted: "#6c7569",
      accent: "#6f8f6a",
      accentSoft: "#dfe8d8",
      onAccent: "#ffffff",
      line: "#e2e7dc",
    },
    fontPair: "romantique",
    hero: "paperbark",
    demoCategory: "weddings",
    demoOccasionSlug: "white-wedding",
  },
  {
    slug: "gazette",
    name: "Gazette",
    style: "Editorial Print",
    occasionLabel: "Graduations · Corporate · Birthdays",
    categories: ["education", "corporate", "birthdays", "other"],
    description:
      "A front page for your celebration: masthead, dateline, headline and a lead photograph. Reads like print, works like a website.",
    features: [
      "Newspaper masthead cover",
      "Dateline with date and place",
      "In-this-issue section index",
      "Schedule with directions",
      "Gallery with lightbox",
      "RSVP form",
    ],
    image: celebrationImage(
      "an editorial newspaper-style celebration website preview, black and white with a red accent, masthead rules and serif headlines on a screen",
      "portrait_16_9",
    ),
    accent: "#b3261e",
    colors: {
      background: "#fbfaf7",
      surface: "#ffffff",
      ink: "#141414",
      muted: "#5c5c5c",
      accent: "#b3261e",
      accentSoft: "#e8e2d6",
      onAccent: "#ffffff",
      line: "#d8d4cc",
    },
    fontPair: "classique",
    hero: "gazette",
    demoCategory: "education",
    demoOccasionSlug: "convocation",
  },

  /* ------------------------------ Premium ------------------------------ */
  {
    slug: "palais",
    name: "Palais",
    style: "French Classic",
    occasionLabel: "Weddings · Engagements",
    categories: ["weddings", "other"],
    description:
      "Powder blue and ivory with a gilded double frame, laurel sprigs and high-contrast type. Formal without feeling stiff.",
    features: [
      "Gilded double-frame portrait",
      "Powder blue & ivory palette",
      "Laurel crest and monogram",
      "Story, schedule & dress code",
      "Gallery with lightbox",
      "RSVP & guest messages",
    ],
    image: celebrationImage(
      "a French classic wedding website preview, powder blue and ivory with gold double frames and high-contrast serif typography on a screen",
      "portrait_16_9",
    ),
    accent: "#7d93c4",
    colors: {
      background: "#f7f4ef",
      surface: "#ffffff",
      ink: "#1e2433",
      muted: "#6b7288",
      accent: "#7d93c4",
      accentSoft: "#c9a86a",
      onAccent: "#ffffff",
      line: "#e3e0d8",
    },
    fontPair: "royale",
    hero: "palais",
    demoCategory: "weddings",
    demoOccasionSlug: "white-wedding",
    packages: ["premium", "luxury"],
  },
  {
    slug: "terra",
    name: "Terra",
    style: "Mediterranean",
    occasionLabel: "Weddings · Birthdays · Family",
    categories: ["weddings", "birthdays", "family", "other"],
    description:
      "Terracotta, olive and warm stone with three arched photographs and a low sun behind the headline. Relaxed, sun-baked and generous.",
    features: [
      "Triple-arch photo row",
      "Terracotta & olive palette",
      "Sun disc behind the headline",
      "Story, schedule & dress code",
      "Gallery with lightbox",
      "RSVP form",
    ],
    image: celebrationImage(
      "a Mediterranean celebration website preview, terracotta and olive palette with arched photographs and warm serif typography on a screen",
      "portrait_16_9",
    ),
    accent: "#b5553a",
    colors: {
      background: "#f7efe6",
      surface: "#fffaf4",
      ink: "#33221a",
      muted: "#84695a",
      accent: "#b5553a",
      accentSoft: "#7d8b5a",
      onAccent: "#fff8f0",
      line: "#ead9c8",
    },
    fontPair: "editorial",
    hero: "terra",
    demoCategory: "birthdays",
    demoOccasionSlug: "40th-birthday",
    packages: ["premium", "luxury"],
  },
  {
    slug: "soiree",
    name: "Soirée",
    style: "Art Deco",
    occasionLabel: "Birthdays · Corporate · Weddings",
    categories: ["birthdays", "corporate", "weddings", "other"],
    description:
      "Black and gold with a slow-turning sunburst, stepped frames and wide-tracked capitals. Made for evenings that deserve a dress code.",
    features: [
      "Art deco sunburst cover",
      "Stepped gold frame",
      "Black & gold palette",
      "Programme and speakers",
      "Gallery with lightbox",
      "RSVP form",
    ],
    image: celebrationImage(
      "an art deco celebration website preview, black and gold with geometric sunburst, stepped frames and wide-tracked capitals on a screen",
      "portrait_16_9",
    ),
    accent: "#d9b36c",
    colors: {
      background: "#121417",
      surface: "#1a1d22",
      ink: "#f4efe6",
      muted: "#a39f96",
      accent: "#d9b36c",
      accentSoft: "#2a2f37",
      onAccent: "#121417",
      line: "#2e333b",
    },
    fontPair: "moderne",
    hero: "soiree",
    demoCategory: "corporate",
    demoOccasionSlug: "business-award-night",
    packages: ["premium", "luxury"],
  },
  {
    slug: "hanami",
    name: "Hanami",
    style: "Japanese Minimal",
    occasionLabel: "Weddings · Engagements",
    categories: ["weddings", "other", "family"],
    description:
      "Ink black on washi white, one circular photograph, a vermilion seal with your monogram and a vertical line of type. Nothing spare.",
    features: [
      "Circular portrait with ensō ring",
      "Vermilion monogram seal",
      "Vertical occasion column",
      "Story, schedule & dress code",
      "Gallery with lightbox",
      "RSVP form",
    ],
    image: celebrationImage(
      "a Japanese minimal wedding website preview, ivory and ink black with a vermilion seal and thin elegant typography on a screen",
      "portrait_16_9",
    ),
    accent: "#b83a2e",
    colors: {
      background: "#faf8f5",
      surface: "#ffffff",
      ink: "#1a1a1a",
      muted: "#6e6b66",
      accent: "#b83a2e",
      accentSoft: "#efe7dc",
      onAccent: "#ffffff",
      line: "#e6e1d8",
    },
    fontPair: "delicat",
    hero: "hanami",
    demoCategory: "weddings",
    demoOccasionSlug: "traditional-wedding",
    packages: ["premium", "luxury"],
  },
  {
    slug: "marble",
    name: "Marble",
    style: "Modern Corporate",
    occasionLabel: "Corporate events · Conferences",
    categories: ["corporate", "education", "other"],
    description:
      "Cool stone, champagne bronze and a glass detail card over a wide photograph. Structured enough for a conference, warm enough for a gala.",
    features: [
      "Wide cover with glass detail card",
      "Champagne bronze accents",
      "Agenda, speakers & sponsors",
      "Registration form",
      "Gallery with lightbox",
      "Countdown timer",
    ],
    image: celebrationImage(
      "a modern corporate event website preview, cool marble white with champagne bronze accents and a structured layout on a screen",
      "portrait_16_9",
    ),
    accent: "#9c7b4f",
    colors: {
      background: "#f4f5f7",
      surface: "#ffffff",
      ink: "#14171c",
      muted: "#636b76",
      accent: "#9c7b4f",
      accentSoft: "#e6ebf1",
      onAccent: "#ffffff",
      line: "#dfe3e9",
    },
    fontPair: "contempo",
    hero: "marble",
    demoCategory: "corporate",
    demoOccasionSlug: "company-launch",
    packages: ["premium", "luxury"],
  },

  /* ------------------------------ Luxury ------------------------------ */
  {
    slug: "aurora",
    name: "Aurora",
    style: "Celestial Aurora",
    occasionLabel: "Weddings · Engagements",
    categories: ["weddings", "other", "family"],
    description:
      "Ribbons of mint and violet light drift across a midnight sky while your names sit in a glass card. The most atmospheric design in the collection.",
    features: [
      "Animated aurora light ribbons",
      "Glass detail card",
      "Glowing arch portrait with parallax",
      "Story, schedule & dress code",
      "Gallery with lightbox",
      "RSVP & guest messages",
    ],
    image: celebrationImage(
      "a celestial aurora luxury wedding website preview, deep midnight teal with glowing mint and violet light ribbons and elegant serif typography on a screen",
      "portrait_16_9",
    ),
    accent: "#7fe0c4",
    colors: {
      background: "#071018",
      surface: "#0e1a24",
      ink: "#eaf4f4",
      muted: "#94aeb0",
      accent: "#7fe0c4",
      accentSoft: "#6a5acd",
      onAccent: "#06121a",
      line: "#1b2c38",
    },
    fontPair: "romantique",
    hero: "aurora",
    demoCategory: "weddings",
    demoOccasionSlug: "engagement",
    packages: ["luxury"],
  },
  {
    slug: "sovereign",
    name: "Sovereign",
    style: "Regal Emerald",
    occasionLabel: "Weddings · Anniversaries · Corporate",
    categories: ["weddings", "other", "corporate"],
    description:
      "Deep emerald with gold foil that shimmers as you read, a laurel crest and a tall portrait in a gilded frame. Built for occasions that are formal by design.",
    features: [
      "Shimmering gold foil headline",
      "Laurel crest and monogram",
      "Gilded portrait frame",
      "Countdown & schedule",
      "Gallery with lightbox",
      "RSVP & guest messages",
    ],
    image: celebrationImage(
      "a regal emerald and gold luxury celebration website preview, gold foil crest, ornate frame and dramatic serif typography on a screen",
      "portrait_16_9",
    ),
    accent: "#d4b26a",
    colors: {
      background: "#08150f",
      surface: "#0f2119",
      ink: "#f1ead9",
      muted: "#9db0a3",
      accent: "#d4b26a",
      accentSoft: "#1c3a2c",
      onAccent: "#0b1712",
      line: "#1d3328",
    },
    fontPair: "royale",
    hero: "sovereign",
    demoCategory: "corporate",
    demoOccasionSlug: "corporate-anniversary",
    packages: ["luxury"],
  },
  {
    slug: "seraphina",
    name: "Seraphina",
    style: "Pearl & Blush",
    occasionLabel: "Weddings · Engagements",
    categories: ["weddings", "family", "other"],
    description:
      "A pearl glow, blush gradients and floating orbs around an arched portrait. Soft, romantic and slow — for the tenderest celebrations.",
    features: [
      "Floating pearl orbs",
      "Arched portrait with halo ring",
      "Blush & pearl palette",
      "Story, schedule & dress code",
      "Gallery with lightbox",
      "RSVP & guest messages",
    ],
    image: celebrationImage(
      "a pearl and blush luxury wedding website preview, soft rose gradient with floating pearls, arched portrait and graceful script on a screen",
      "portrait_16_9",
    ),
    accent: "#c98a94",
    colors: {
      background: "#fdf6f4",
      surface: "#ffffff",
      ink: "#3a2428",
      muted: "#8c6d72",
      accent: "#c98a94",
      accentSoft: "#f3d9d6",
      onAccent: "#ffffff",
      line: "#f2dedb",
    },
    fontPair: "romantique",
    hero: "seraphina",
    demoCategory: "weddings",
    demoOccasionSlug: "engagement",
    packages: ["luxury"],
  },
  {
    slug: "elysian",
    name: "Elysian",
    style: "Luminous Ivory",
    occasionLabel: "Weddings · Milestones",
    categories: ["weddings", "birthdays", "other", "family"],
    description:
      "Ivory, champagne and light: a sweeping gold underline, a tall rounded portrait and drifting particles. Elegant in daylight rather than after dark.",
    features: [
      "Light-sweep headline underline",
      "Tall rounded portrait with tilt",
      "Ivory & champagne palette",
      "Story, schedule & dress code",
      "Gallery with lightbox",
      "RSVP & guest messages",
    ],
    image: celebrationImage(
      "a luminous ivory luxury wedding website preview, champagne gold light sweep, tall rounded portrait frame and refined serif typography on a screen",
      "portrait_16_9",
    ),
    accent: "#b8975f",
    colors: {
      background: "#fbf8f2",
      surface: "#ffffff",
      ink: "#262019",
      muted: "#857a68",
      accent: "#b8975f",
      accentSoft: "#efe3cc",
      onAccent: "#ffffff",
      line: "#ece3d3",
    },
    fontPair: "lumiere",
    hero: "elysian",
    demoCategory: "birthdays",
    demoOccasionSlug: "milestone-birthday",
    packages: ["luxury"],
  },
  {
    slug: "mirage",
    name: "Mirage",
    style: "Desert Dusk",
    occasionLabel: "Weddings · Birthdays · Anniversaries",
    categories: ["weddings", "birthdays", "other"],
    description:
      "A dusk sky that runs from ember to rose, dune silhouettes and a low sun behind an arched portrait. Warm, dramatic and unmistakably evening.",
    features: [
      "Dusk gradient with dune silhouettes",
      "Low sun behind the portrait",
      "Amber & rose palette",
      "Countdown & schedule",
      "Gallery with lightbox",
      "RSVP & guest messages",
    ],
    image: celebrationImage(
      "a desert dusk luxury celebration website preview, deep amber and rose sunset gradient with dune silhouettes and elegant italic serif typography on a screen",
      "portrait_16_9",
    ),
    accent: "#e49a5c",
    colors: {
      background: "#1b1210",
      surface: "#251a16",
      ink: "#f6ebe0",
      muted: "#b39c8a",
      accent: "#e49a5c",
      accentSoft: "#3a2a22",
      onAccent: "#1b1210",
      line: "#33241d",
    },
    fontPair: "editorial",
    hero: "mirage",
    demoCategory: "weddings",
    demoOccasionSlug: "traditional-wedding",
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

export type TemplateTier = "classic" | "premium" | "luxury";

/** Classic designs are open to everyone; premium and luxury designs are tied to packages. */
export function templateTier(template: Pick<TemplateDef, "packages">): TemplateTier {
  const packages = template.packages ?? [];
  if (packages.length === 1 && packages[0] === "luxury") return "luxury";
  return packages.length > 0 ? "premium" : "classic";
}

const TIER_SECTIONS: Record<TemplateTier, Partial<Record<OccasionCategorySlug, BuiltinSectionId[]>>> = {
  classic: {},
  premium: {
    weddings: ["message"],
    birthdays: ["dresscode", "gifts"],
    family: ["dresscode", "gifts"],
    education: ["message", "speakers"],
    corporate: ["countdown", "gallery"],
    other: ["dresscode", "gifts"],
  },
  luxury: {
    weddings: ["intro", "story", "countdown", "events", "venue", "dresscode", "gallery", "rsvp", "gifts", "message"],
    birthdays: ["intro", "message", "story", "countdown", "events", "venue", "dresscode", "gallery", "rsvp", "gifts"],
    family: ["intro", "message", "story", "countdown", "events", "venue", "dresscode", "gallery", "rsvp", "gifts"],
    education: ["intro", "achievements", "story", "countdown", "events", "venue", "speakers", "sponsors", "gallery", "rsvp", "message"],
    corporate: ["intro", "events", "speakers", "venue", "sponsors", "countdown", "gallery", "rsvp", "message", "dresscode"],
    other: ["intro", "story", "message", "countdown", "events", "venue", "dresscode", "gallery", "rsvp", "gifts"],
  },
};

/** Section order a new project starts with: the occasion's essentials for classic
 *  designs, those plus tier additions for premium, and the full set for luxury. */
export function sectionsForTier(categorySlug: string, tier: TemplateTier): string[] {
  const category = getOccasionCategory(categorySlug);
  if (tier === "luxury") return [...(TIER_SECTIONS.luxury[category.slug] ?? category.defaultSections)];
  const order = [...category.defaultSections];
  for (const id of TIER_SECTIONS[tier][category.slug] ?? []) {
    if (!order.includes(id)) order.push(id);
  }
  return order;
}

export function defaultSettingsFor(categorySlug: string, templateSlug: string): SiteSettings {
  const template = getTemplate(templateSlug);
  return {
    fontPair: template.fontPair,
    colors: { ...template.colors },
    backgroundImage: "",
    sectionOrder: sectionsForTier(categorySlug, templateTier(template)),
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
      searchIndexing: true,
    },
  };
}
