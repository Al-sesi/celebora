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
  | "mirage"
  | "reverie"
  | "atelier"
  | "cascade"
  | "vows"
  | "sprinkle"
  | "gilded"
  | "muse"
  | "onyx"
  | "evermore"
  | "jubilee"
  | "promise"
  | "scholar"
  | "honours"
  | "oriki"
  | "lullaby"
  | "blossom"
  | "halo"
  | "nest"
  | "grace"
  | "sanctuary"
  | "serene"
  | "psalm"
  | "barakah"
  | "noor"
  | "ameen"
  | "summit"
  | "launchpad"
  | "accolade"
  | "emeritus"
  | "legacy"
  | "encore"
  | "homecoming"
  | "alumni"
  | "gather"
  | "hearth"
  | "abode"
  | "porch"
  | "praise"
  | "sanctum"
  | "faith"
  | "remembrance"
  | "eternal"
  | "canvas"
  | "quadrangle"
  | "archway"
  | "keynote"
  | "colloquium"
  | "chancellor"
  | "rally"
  | "guild"
  | "jolt"
  | "afterglow"
  | "limelight";

/** Celebration choice ids (see lib/celebrations.ts) a design can be targeted at. */
export const CELEBRATION_IDS = [
  "wedding",
  "birthday",
  "anniversary",
  "graduation",
  "academic-event",
  "student-event",
  "naming-ceremony",
  "engagement",
  "baby-dedication",
  "christening",
  "aqiqah",
  "corporate-event",
  "retirement",
  "reunion",
  "housewarming",
  "religious-celebration",
  "memorial",
  "other",
] as const;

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
  /** Celebration choice ids this design was made for (dedicated matching). */
  occasions?: string[];
  /** Key into the occasion-specific demo seeds in lib/demo.ts. */
  demoOccasion?: string;
  /** True for designs newly added to the library. */
  isNew?: boolean;
  /** True for designs that work for any celebration (shown after dedicated matches). */
  versatile?: boolean;
  /** When set, only these paid plans may use the design (e.g. ["luxury"]). */
  packages?: string[];
};

export const TEMPLATES: TemplateDef[] = [
  {
    slug: "aurelia",
    occasions: ["wedding", "engagement", "anniversary"],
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
    occasions: ["wedding", "birthday", "anniversary", "graduation", "naming-ceremony", "engagement", "baby-dedication", "christening", "aqiqah", "corporate-event", "retirement", "reunion", "housewarming", "religious-celebration", "memorial", "other"],
    versatile: true,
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
    occasions: ["wedding", "engagement", "naming-ceremony", "aqiqah", "christening", "baby-dedication", "religious-celebration", "birthday", "reunion"],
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
    occasions: ["wedding", "engagement", "anniversary", "birthday", "naming-ceremony", "baby-dedication", "christening"],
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
    occasions: ["birthday"],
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
    occasions: ["graduation"],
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
    occasions: ["corporate-event"],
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
    occasions: ["anniversary", "memorial"],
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
    occasions: ["wedding", "anniversary", "engagement", "corporate-event"],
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
    occasions: ["wedding", "birthday", "anniversary", "graduation", "naming-ceremony", "engagement", "baby-dedication", "christening", "aqiqah", "corporate-event", "retirement", "reunion", "housewarming", "religious-celebration", "memorial", "other"],
    versatile: true,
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
    occasions: ["wedding", "engagement", "anniversary", "birthday"],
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
    occasions: ["birthday"],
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
    occasions: ["wedding", "anniversary", "engagement"],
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
    occasions: ["wedding", "engagement", "anniversary"],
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
    occasions: ["birthday"],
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
    occasions: ["wedding", "engagement", "anniversary"],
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
    occasions: ["naming-ceremony", "aqiqah", "christening", "baby-dedication", "wedding", "engagement", "religious-celebration", "reunion"],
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
    occasions: ["wedding", "engagement", "christening", "naming-ceremony", "baby-dedication"],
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
    occasions: ["graduation", "corporate-event", "birthday"],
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
    occasions: ["wedding", "engagement", "anniversary"],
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
    occasions: ["wedding", "birthday", "housewarming"],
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
    occasions: ["birthday", "corporate-event", "retirement", "anniversary", "wedding"],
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
    occasions: ["wedding", "engagement"],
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
    occasions: ["corporate-event"],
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
    occasions: ["wedding", "engagement"],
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
    occasions: ["wedding", "anniversary", "corporate-event", "engagement"],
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
    occasions: ["wedding", "engagement", "christening", "baby-dedication"],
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
    occasions: ["wedding", "birthday", "engagement", "anniversary"],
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
    occasions: ["wedding", "birthday", "anniversary", "engagement"],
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

  /* ------------------------------------------------------------------ */
  /* Occasion-specific collection: Weddings                              */
  /* ------------------------------------------------------------------ */
  {
    slug: "reverie",
    name: "Reverie",
    style: "Lavender Haze",
    occasionLabel: "Weddings · Engagements",
    categories: ["weddings", "other"],
    description:
      "A dreamy violet-and-cream design with a tall arched portrait, botanical corner flourishes and drifting light for a wedding that feels like a keepsake.",
    features: [
      "Tall arched portrait with botanical corners",
      "Lavender, cream & antique gold palette",
      "Drifting light particles",
      "Story, schedule & dress code",
      "Gallery with lightbox",
      "RSVP & guest messages",
    ],
    image: celebrationImage(
      "a dreamy lavender luxury wedding website preview, tall arched portrait with gilded botanical flourishes and elegant serif typography on a screen",
      "portrait_16_9",
    ),
    accent: "#8f6bb0",
    colors: {
      background: "#f6f2fa",
      surface: "#fffdfb",
      ink: "#2a2434",
      muted: "#7c7389",
      accent: "#8f6bb0",
      accentSoft: "#e6dcf2",
      onAccent: "#ffffff",
      line: "#e4dbee",
    },
    fontPair: "royale",
    hero: "reverie",
    demoCategory: "weddings",
    demoOccasionSlug: "white-wedding",
    occasions: ["wedding", "engagement", "anniversary"],
    isNew: true,
    packages: ["luxury"],
  },
  {
    slug: "atelier",
    name: "Atelier",
    style: "Modern Editorial",
    occasionLabel: "Weddings · Elopements",
    categories: ["weddings", "other"],
    description:
      "An asymmetric magazine layout with oversized serif headlines, a vermilion rule and a cropped portrait column — for the couple who want their day to read like a cover story.",
    features: [
      "Asymmetric magazine grid",
      "Vermilion rules & oversized headlines",
      "Split portrait column",
      "Story, schedule & venue",
      "Gallery with lightbox",
      "RSVP & guest messages",
    ],
    image: celebrationImage(
      "a modern editorial wedding website preview, bone white layout with vermilion rules, asymmetric magazine grid and oversized serif headlines on a screen",
      "portrait_16_9",
    ),
    accent: "#d4552b",
    colors: {
      background: "#f4f1ea",
      surface: "#fbfaf7",
      ink: "#16151a",
      muted: "#6c6a66",
      accent: "#d4552b",
      accentSoft: "#f2d9cd",
      onAccent: "#ffffff",
      line: "#e2ddd2",
    },
    fontPair: "contempo",
    hero: "atelier",
    demoCategory: "weddings",
    demoOccasionSlug: "white-wedding",
    occasions: ["wedding", "engagement"],
    isNew: true,
    packages: ["premium", "luxury"],
  },
  {
    slug: "cascade",
    name: "Cascade",
    style: "Bronze Minimal",
    occasionLabel: "Weddings · Receptions",
    categories: ["weddings", "other"],
    description:
      "A diagonal split between a full-height photograph and a warm cream panel, finished with a bronze rule and quiet, confident typography.",
    features: [
      "Diagonal split hero",
      "Greige & bronze palette",
      "Full-height portrait panel",
      "Schedule & venue",
      "Gallery with lightbox",
      "RSVP",
    ],
    image: celebrationImage(
      "a minimalist wedding website preview, diagonal split between a full-height portrait and a warm cream panel with bronze rules and quiet serif typography on a screen",
      "portrait_16_9",
    ),
    accent: "#8f7256",
    colors: {
      background: "#f7f3ee",
      surface: "#fffdf9",
      ink: "#2a2520",
      muted: "#7d7368",
      accent: "#8f7256",
      accentSoft: "#e8ddd0",
      onAccent: "#fffdf9",
      line: "#e7dfd4",
    },
    fontPair: "editorial",
    hero: "cascade",
    demoCategory: "weddings",
    demoOccasionSlug: "white-wedding",
    occasions: ["wedding", "anniversary"],
    isNew: true,
  },
  {
    slug: "vows",
    name: "Vows",
    style: "Classic Invitation",
    occasionLabel: "Weddings · White Weddings",
    categories: ["weddings", "other"],
    description:
      "A centred invitation card with a double gold border, formal serif lettering and a framed portrait — timeless, symmetrical and brimming with old-world grace.",
    features: [
      "Double-bordered invitation card",
      "Formal centred lettering",
      "Framed portrait below the fold",
      "Full schedule & dress code",
      "Gallery with lightbox",
      "RSVP & guest messages",
    ],
    image: celebrationImage(
      "a classical white wedding website preview, centred invitation card with a double gold border, formal serif lettering and a framed portrait on a screen",
      "portrait_16_9",
    ),
    accent: "#a2743c",
    colors: {
      background: "#faf6ef",
      surface: "#fffdf8",
      ink: "#29231b",
      muted: "#7f7566",
      accent: "#a2743c",
      accentSoft: "#ecdfc6",
      onAccent: "#ffffff",
      line: "#e9dfcf",
    },
    fontPair: "classique",
    hero: "vows",
    demoCategory: "weddings",
    demoOccasionSlug: "white-wedding",
    occasions: ["wedding", "anniversary", "engagement"],
    isNew: true,
  },

  /* ------------------------------------------------------------------ */
  /* Occasion-specific collection: Birthdays                             */
  /* ------------------------------------------------------------------ */
  {
    slug: "sprinkle",
    name: "Sprinkle",
    style: "Playful Pop",
    occasionLabel: "Kids' Birthdays · First Birthdays",
    categories: ["birthdays", "family"],
    description:
      "Bubblegum pink, sunny yellow and bouncy rounded type: a blob-shaped portrait, balloon clusters and confetti dots for little ones' parties and first birthdays.",
    features: [
      "Blob portrait with balloon clusters",
      "Bubblegum & sunny yellow palette",
      "Rounded display typography",
      "Party schedule & venue",
      "Photo gallery",
      "RSVP for parents",
    ],
    image: celebrationImage(
      "a playful kids birthday party website preview, bubblegum pink and sunny yellow palette, blob-shaped portrait with balloons and confetti shapes on a screen",
      "portrait_16_9",
    ),
    accent: "#ff5f87",
    colors: {
      background: "#fff7f0",
      surface: "#ffffff",
      ink: "#35242b",
      muted: "#7d6a72",
      accent: "#ff5f87",
      accentSoft: "#ffe0e8",
      onAccent: "#ffffff",
      line: "#f8e1e4",
    },
    fontPair: "contempo",
    hero: "sprinkle",
    demoCategory: "birthdays",
    demoOccasionSlug: "first-birthday",
    demoOccasion: "birthday-kids",
    occasions: ["birthday"],
    isNew: true,
  },
  {
    slug: "gilded",
    name: "Gilded",
    style: "Milestone Noir",
    occasionLabel: "Milestones · 30th–50th Birthdays",
    categories: ["birthdays", "other"],
    description:
      "Black-tie birthday glamour: a huge gilded numeral behind a spotlighted portrait, champagne shimmer and a refined schedule for the evening.",
    features: [
      "Oversized gilded milestone numeral",
      "Spotlight portrait with shimmer",
      "Black & champagne palette",
      "Milestone schedule & dress code",
      "Gallery with lightbox",
      "RSVP & guest messages",
    ],
    image: celebrationImage(
      "a black and champagne gold luxury birthday website preview, oversized gilded numeral behind a spotlighted portrait with shimmering details on a screen",
      "portrait_16_9",
    ),
    accent: "#d9b36c",
    colors: {
      background: "#121014",
      surface: "#1c191f",
      ink: "#f5efe4",
      muted: "#a99f92",
      accent: "#d9b36c",
      accentSoft: "#3a3022",
      onAccent: "#14110c",
      line: "#2e2932",
    },
    fontPair: "royale",
    hero: "gilded",
    demoCategory: "birthdays",
    demoOccasionSlug: "50th-birthday",
    occasions: ["birthday"],
    isNew: true,
    packages: ["luxury"],
  },
  {
    slug: "muse",
    name: "Muse",
    style: "Feminine Editorial",
    occasionLabel: "Birthdays · Milestones",
    categories: ["birthdays", "other"],
    description:
      "Berry tones and fashion-magazine typography frame the celebrant as the cover star, with a sweeping italic name and an elegant column of details.",
    features: [
      "Magazine cover masthead",
      "Sweeping italic name treatment",
      "Berry & cream palette",
      "Story & celebration schedule",
      "Editorial gallery",
      "RSVP & guest messages",
    ],
    image: celebrationImage(
      "a feminine editorial birthday website preview, berry and cream palette, magazine cover masthead with sweeping italic script and a portrait on a screen",
      "portrait_16_9",
    ),
    accent: "#9c3f5e",
    colors: {
      background: "#fbf5f2",
      surface: "#fffdfb",
      ink: "#2b1d22",
      muted: "#7a6470",
      accent: "#9c3f5e",
      accentSoft: "#f0d9de",
      onAccent: "#ffffff",
      line: "#ecdcd8",
    },
    fontPair: "editorial",
    hero: "muse",
    demoCategory: "birthdays",
    demoOccasionSlug: "30th-birthday",
    occasions: ["birthday"],
    isNew: true,
    packages: ["premium", "luxury"],
  },
  {
    slug: "onyx",
    name: "Onyx",
    style: "Sharp & Modern",
    occasionLabel: "Birthdays · 40th",
    categories: ["birthdays", "other"],
    description:
      "Charcoal, amber and sharp geometric type: a split-screen hero with an offset portrait and a bold numeric date block for a confident, grown-up birthday.",
    features: [
      "Split-screen portrait layout",
      "Amber numeric date block",
      "Charcoal & amber palette",
      "Schedule & dress code",
      "Gallery with lightbox",
      "RSVP",
    ],
    image: celebrationImage(
      "a sharp modern birthday website preview, charcoal and amber palette, split-screen portrait layout with bold geometric typography on a screen",
      "portrait_16_9",
    ),
    accent: "#e08a2e",
    colors: {
      background: "#101214",
      surface: "#191c20",
      ink: "#f1f2f4",
      muted: "#9aa0a8",
      accent: "#e08a2e",
      accentSoft: "#3a2a18",
      onAccent: "#121214",
      line: "#272b31",
    },
    fontPair: "moderne",
    hero: "onyx",
    demoCategory: "birthdays",
    demoOccasionSlug: "40th-birthday",
    occasions: ["birthday"],
    isNew: true,
    packages: ["premium", "luxury"],
  },

  /* ------------------------------------------------------------------ */
  /* Occasion-specific collection: Anniversaries & Engagements           */
  /* ------------------------------------------------------------------ */
  {
    slug: "evermore",
    name: "Evermore",
    style: "Then & Now",
    occasionLabel: "Anniversaries · Marriage Milestones",
    categories: ["weddings", "other"],
    description:
      "A romantic rosewood design built around a then-and-now diptych: two framed photographs, a script ampersand and the story of the years in between.",
    features: [
      "Then-and-now photo diptych",
      "Rosewood & cream palette",
      "Script anniversary numerals",
      "Story timeline",
      "Gallery of years",
      "RSVP & guest messages",
    ],
    image: celebrationImage(
      "a romantic anniversary website preview, rosewood and cream palette, then-and-now photo diptych with script numerals and elegant editorial typography on a screen",
      "portrait_16_9",
    ),
    accent: "#a8574a",
    colors: {
      background: "#fbf4ef",
      surface: "#fffdfa",
      ink: "#2c211c",
      muted: "#7c6b62",
      accent: "#a8574a",
      accentSoft: "#f0d8cf",
      onAccent: "#ffffff",
      line: "#ecdcd3",
    },
    fontPair: "romantique",
    hero: "evermore",
    demoCategory: "weddings",
    demoOccasionSlug: "marriage-anniversary",
    demoOccasion: "anniversary",
    occasions: ["anniversary"],
    isNew: true,
    packages: ["premium", "luxury"],
  },
  {
    slug: "jubilee",
    name: "Jubilee",
    style: "Royal Blue & Gold",
    occasionLabel: "Anniversaries · 25th & 50th",
    categories: ["weddings", "other"],
    description:
      "Royal blue and gold with a classic date badge, a gold arch portrait and dignified serif type for silver, golden and milestone anniversaries.",
    features: [
      "Gold arch portrait",
      "Royal blue & gold palette",
      "Classic date badge",
      "Celebration schedule",
      "Gallery with lightbox",
      "RSVP",
    ],
    image: celebrationImage(
      "a classic anniversary website preview, royal blue and gold palette with a gold arch portrait and dignified serif typography on a screen",
      "portrait_16_9",
    ),
    accent: "#b98a2e",
    colors: {
      background: "#f6f3ec",
      surface: "#fffdf8",
      ink: "#1c2742",
      muted: "#6b7185",
      accent: "#b98a2e",
      accentSoft: "#ecdfbf",
      onAccent: "#ffffff",
      line: "#e3dccb",
    },
    fontPair: "heritage",
    hero: "jubilee",
    demoCategory: "weddings",
    demoOccasionSlug: "marriage-anniversary",
    demoOccasion: "anniversary",
    occasions: ["anniversary"],
    isNew: true,
  },
  {
    slug: "promise",
    name: "Promise",
    style: "Ruby & Ivory",
    occasionLabel: "Engagements · Proposals",
    categories: ["weddings", "other"],
    description:
      "A ring motif and ruby-red accents on ivory: an editorial hero with the proposal story, the date they said yes and room for the engagement party.",
    features: [
      "Interlocking ring motif",
      "Ruby & ivory palette",
      "Proposal story block",
      "Engagement party details",
      "Gallery with lightbox",
      "RSVP",
    ],
    image: celebrationImage(
      "an elegant engagement website preview, ruby red and ivory palette, interlocking ring motif and editorial typography with a portrait on a screen",
      "portrait_16_9",
    ),
    accent: "#b23a48",
    colors: {
      background: "#fbf6f2",
      surface: "#fffdfa",
      ink: "#2a1f20",
      muted: "#7d6c6c",
      accent: "#b23a48",
      accentSoft: "#f2d7d9",
      onAccent: "#ffffff",
      line: "#eedcd8",
    },
    fontPair: "editorial",
    hero: "promise",
    demoCategory: "weddings",
    demoOccasionSlug: "engagement",
    demoOccasion: "engagement",
    occasions: ["engagement"],
    isNew: true,
  },

  /* ------------------------------------------------------------------ */
  /* Occasion-specific collection: Graduations                           */
  /* ------------------------------------------------------------------ */
  {
    slug: "scholar",
    name: "Scholar",
    style: "Oxford Classic",
    occasionLabel: "Graduations · Convocations",
    categories: ["education", "corporate"],
    description:
      "Oxford blue, cream and a gold wax-seal emblem: a formal diploma-style hero with the graduate's name and institution set like a citation.",
    features: [
      "Wax-seal emblem & diploma rules",
      "Oxford blue & gold palette",
      "Institution and qualification block",
      "Ceremony schedule",
      "Gallery with lightbox",
      "RSVP",
    ],
    image: celebrationImage(
      "a classic graduation website preview, oxford blue and cream palette with a gold seal emblem and diploma-style serif typography on a screen",
      "portrait_16_9",
    ),
    accent: "#c59b3c",
    colors: {
      background: "#f5f3ee",
      surface: "#fffdf9",
      ink: "#182a44",
      muted: "#667085",
      accent: "#c59b3c",
      accentSoft: "#ecdfbf",
      onAccent: "#182a44",
      line: "#e0dccf",
    },
    fontPair: "heritage",
    hero: "scholar",
    demoCategory: "education",
    demoOccasionSlug: "graduation",
    occasions: ["graduation"],
    isNew: true,
  },
  {
    slug: "honours",
    name: "Honours",
    style: "Cobalt Bold",
    occasionLabel: "Graduations · Convocations",
    categories: ["education", "other"],
    description:
      "A confident cobalt-and-white hero with bold grotesque type, a mortarboard illustration and the graduate's name in oversized display letters.",
    features: [
      "Oversized typographic name",
      "Mortarboard illustration",
      "Cobalt & sunny yellow palette",
      "Achievements & ceremony details",
      "Gallery with lightbox",
      "RSVP & guest messages",
    ],
    image: celebrationImage(
      "a bold modern graduation website preview, cobalt blue and white palette with oversized grotesque typography and a mortarboard illustration on a screen",
      "portrait_16_9",
    ),
    accent: "#2456d6",
    colors: {
      background: "#f6f8fd",
      surface: "#ffffff",
      ink: "#111827",
      muted: "#5d6678",
      accent: "#2456d6",
      accentSoft: "#dbe4fb",
      onAccent: "#ffffff",
      line: "#dfe5f2",
    },
    fontPair: "moderne",
    hero: "honours",
    demoCategory: "education",
    demoOccasionSlug: "convocation",
    occasions: ["graduation"],
    isNew: true,
    packages: ["premium", "luxury"],
  },

  /* ------------------------------------------------------------------ */
  /* Occasion-specific collection: Naming ceremonies                     */
  /* ------------------------------------------------------------------ */
  {
    slug: "oriki",
    name: "Oriki",
    style: "Indigo Adire",
    occasionLabel: "Naming Ceremonies · Aqiqah",
    categories: ["family", "other"],
    description:
      "Indigo and gold with an adire-inspired lattice pattern, a crescent of beads and a proud announcement of the child's name.",
    features: [
      "Adire-inspired pattern band",
      "Indigo & gold palette",
      "Baby name announcement",
      "Ceremony schedule & parents",
      "Gallery with lightbox",
      "RSVP & guest messages",
    ],
    image: celebrationImage(
      "a traditional African naming ceremony website preview, indigo and gold adire-inspired pattern with a baby portrait and bold serif typography on a screen",
      "portrait_16_9",
    ),
    accent: "#b8862a",
    colors: {
      background: "#f4f4f1",
      surface: "#fffdf8",
      ink: "#1f2c55",
      muted: "#646b80",
      accent: "#b8862a",
      accentSoft: "#e9dcc0",
      onAccent: "#1f2c55",
      line: "#e0dccd",
    },
    fontPair: "heritage",
    hero: "oriki",
    demoCategory: "family",
    demoOccasionSlug: "naming-ceremony",
    occasions: ["naming-ceremony", "aqiqah"],
    isNew: true,
  },
  {
    slug: "lullaby",
    name: "Lullaby",
    style: "Soft Pastel",
    occasionLabel: "Naming Ceremonies · Baby Welcomes",
    categories: ["family", "other"],
    description:
      "Buttercream, dusty sky and a crescent moon: soft blobs, floating stars and delicate lettering for a gentle welcome to the world.",
    features: [
      "Crescent moon & floating stars",
      "Butter & dusty blue palette",
      "Delicate display lettering",
      "Ceremony details & parents",
      "Soft-focus gallery",
      "RSVP",
    ],
    image: celebrationImage(
      "a soft pastel baby naming ceremony website preview, buttercream and dusty blue palette with a crescent moon, stars and delicate serif typography on a screen",
      "portrait_16_9",
    ),
    accent: "#5f86ad",
    colors: {
      background: "#fdf8ef",
      surface: "#ffffff",
      ink: "#2e3440",
      muted: "#7c8494",
      accent: "#5f86ad",
      accentSoft: "#f1e2c4",
      onAccent: "#ffffff",
      line: "#ece3d3",
    },
    fontPair: "delicat",
    hero: "lullaby",
    demoCategory: "family",
    demoOccasionSlug: "naming-ceremony",
    occasions: ["naming-ceremony"],
    isNew: true,
    packages: ["premium", "luxury"],
  },
  {
    slug: "blossom",
    name: "Blossom",
    style: "Coral Petals",
    occasionLabel: "Naming Ceremonies · Baby Welcomes",
    categories: ["family", "birthdays"],
    description:
      "A petal wreath rings a circular portrait, surrounded by coral blooms and ivory space: sweet, fresh and full of new-life joy.",
    features: [
      "Circular petal-wreath portrait",
      "Coral & ivory palette",
      "Baby name & parents block",
      "Ceremony schedule",
      "Gallery with lightbox",
      "RSVP",
    ],
    image: celebrationImage(
      "a sweet naming ceremony website preview, coral and ivory palette with a circular petal wreath portrait and delicate serif typography on a screen",
      "portrait_16_9",
    ),
    accent: "#d9694c",
    colors: {
      background: "#fdf7f2",
      surface: "#ffffff",
      ink: "#33241f",
      muted: "#86706a",
      accent: "#d9694c",
      accentSoft: "#f6ddd4",
      onAccent: "#ffffff",
      line: "#f0e0d6",
    },
    fontPair: "romantique",
    hero: "blossom",
    demoCategory: "family",
    demoOccasionSlug: "naming-ceremony",
    occasions: ["naming-ceremony"],
    isNew: true,
  },

  /* ------------------------------------------------------------------ */
  /* Occasion-specific collection: Baby dedications                      */
  /* ------------------------------------------------------------------ */
  {
    slug: "halo",
    name: "Halo",
    style: "Golden Halo",
    occasionLabel: "Baby Dedications · Blessings",
    categories: ["family", "other"],
    description:
      "Warm white and a hand-drawn gold halo ring behind a soft portrait: a quiet, reverent design for a dedication day full of blessing.",
    features: [
      "Hand-drawn halo ring",
      "Warm white & soft gold palette",
      "Blessing message block",
      "Dedication service details",
      "Gallery with lightbox",
      "RSVP",
    ],
    image: celebrationImage(
      "a warm white baby dedication website preview, soft gold hand-drawn halo ring behind a baby portrait with luminous serif typography on a screen",
      "portrait_16_9",
    ),
    accent: "#b98f4f",
    colors: {
      background: "#fbf8f1",
      surface: "#ffffff",
      ink: "#2d2820",
      muted: "#857b6c",
      accent: "#b98f4f",
      accentSoft: "#efe4cc",
      onAccent: "#ffffff",
      line: "#ece3d2",
    },
    fontPair: "lumiere",
    hero: "halo",
    demoCategory: "family",
    demoOccasionSlug: "baby-dedication",
    demoOccasion: "baby-dedication",
    occasions: ["baby-dedication"],
    isNew: true,
    packages: ["premium", "luxury"],
  },
  {
    slug: "nest",
    name: "Nest",
    style: "Scrapbook Warmth",
    occasionLabel: "Baby Dedications · Christenings",
    categories: ["family", "other"],
    description:
      "A honey-toned scrapbook with taped polaroids, handwritten captions and a keepsake feel for a homegrown, family-made dedication.",
    features: [
      "Taped polaroid photo stack",
      "Honey & cream palette",
      "Keepsake caption cards",
      "Service & family details",
      "Photo gallery",
      "RSVP",
    ],
    image: celebrationImage(
      "a warm scrapbook-style baby dedication website preview, honey and cream palette with taped polaroid photos and handwritten-style accents on a screen",
      "portrait_16_9",
    ),
    accent: "#c98a3c",
    colors: {
      background: "#fbf4e8",
      surface: "#fffdf7",
      ink: "#33271b",
      muted: "#84715e",
      accent: "#c98a3c",
      accentSoft: "#f2e0c2",
      onAccent: "#ffffff",
      line: "#eddfc9",
    },
    fontPair: "editorial",
    hero: "nest",
    demoCategory: "family",
    demoOccasionSlug: "baby-dedication",
    demoOccasion: "baby-dedication",
    occasions: ["baby-dedication"],
    isNew: true,
  },
  {
    slug: "grace",
    name: "Grace",
    style: "Dusty Blue Grace",
    occasionLabel: "Baby Dedications · Blessings",
    categories: ["family", "other"],
    description:
      "Dusty blue and ivory with a slim gold rule, gentle italic lettering and lots of breathing room for a serene dedication invitation.",
    features: [
      "Serene centred composition",
      "Dusty blue, ivory & soft gold",
      "Italic name lettering",
      "Dedication details & family",
      "Gallery with lightbox",
      "RSVP",
    ],
    image: celebrationImage(
      "a serene baby dedication website preview, dusty blue and ivory palette with slim gold rules and gentle italic typography on a screen",
      "portrait_16_9",
    ),
    accent: "#6f86a6",
    colors: {
      background: "#f7f8fa",
      surface: "#ffffff",
      ink: "#253041",
      muted: "#70809a",
      accent: "#6f86a6",
      accentSoft: "#dde5ef",
      onAccent: "#ffffff",
      line: "#e1e6ee",
    },
    fontPair: "lumiere",
    hero: "grace",
    demoCategory: "family",
    demoOccasionSlug: "baby-dedication",
    demoOccasion: "baby-dedication",
    occasions: ["baby-dedication"],
    isNew: true,
    packages: ["premium", "luxury"],
  },

  /* ------------------------------------------------------------------ */
  /* Occasion-specific collection: Christenings                          */
  /* ------------------------------------------------------------------ */
  {
    slug: "sanctuary",
    name: "Sanctuary",
    style: "Cathedral Light",
    occasionLabel: "Christenings · Baptisms",
    categories: ["family", "other"],
    description:
      "Tall church-window arches, white and gold with a deep blue accent: light pours through pointed arches behind the child's portrait.",
    features: [
      "Pointed church-window arches",
      "White, gold & deep blue palette",
      "Christening service details",
      "Gallery with lightbox",
      "RSVP & guest messages",
    ],
    image: celebrationImage(
      "a classic christening website preview, white and gold palette with tall pointed church-window arches and deep blue accents behind a baby portrait on a screen",
      "portrait_16_9",
    ),
    accent: "#33509e",
    colors: {
      background: "#f8f7f4",
      surface: "#ffffff",
      ink: "#1f2740",
      muted: "#6e7488",
      accent: "#33509e",
      accentSoft: "#e3e9f7",
      onAccent: "#ffffff",
      line: "#e6e2d8",
    },
    fontPair: "classique",
    hero: "sanctuary",
    demoCategory: "family",
    demoOccasionSlug: "christening",
    demoOccasion: "christening",
    occasions: ["christening"],
    isNew: true,
    packages: ["premium", "luxury"],
  },
  {
    slug: "serene",
    name: "Serene",
    style: "Still Waters",
    occasionLabel: "Christenings · Baptisms",
    categories: ["family", "other"],
    description:
      "Cerulean ripples spread from a circular portrait like water — calm, clean and luminous for a baptism by the font.",
    features: [
      "Concentric water-ripple rings",
      "Cerulean & cream palette",
      "Script verse accent",
      "Service details & godparents",
      "Photo gallery",
      "RSVP",
    ],
    image: celebrationImage(
      "a calm christening website preview, cerulean blue and cream palette with concentric water-ripple rings around a portrait and refined serif typography on a screen",
      "portrait_16_9",
    ),
    accent: "#4f8fb8",
    colors: {
      background: "#f4f8fa",
      surface: "#ffffff",
      ink: "#1e3340",
      muted: "#65808f",
      accent: "#4f8fb8",
      accentSoft: "#d9e9f2",
      onAccent: "#ffffff",
      line: "#dde9ef",
    },
    fontPair: "editorial",
    hero: "serene",
    demoCategory: "family",
    demoOccasionSlug: "christening",
    demoOccasion: "christening",
    occasions: ["christening"],
    isNew: true,
  },
  {
    slug: "psalm",
    name: "Psalm",
    style: "Stained Glass",
    occasionLabel: "Christenings · Dedications",
    categories: ["family", "other"],
    description:
      "Violet and gold stained-glass geometry frames the hero like a chapel window, with a script benediction and warm candle glow.",
    features: [
      "Stained-glass arch geometry",
      "Violet & gold palette",
      "Script benediction",
      "Service schedule & family",
      "Gallery with lightbox",
      "RSVP",
    ],
    image: celebrationImage(
      "a stained-glass inspired christening website preview, violet and gold geometric glass panels with an arched window and script lettering on a screen",
      "portrait_16_9",
    ),
    accent: "#d9ae3e",
    colors: {
      background: "#f7f4fb",
      surface: "#ffffff",
      ink: "#2a2140",
      muted: "#766c8c",
      accent: "#d9ae3e",
      accentSoft: "#e9e0f5",
      onAccent: "#2a2140",
      line: "#e4dcf0",
    },
    fontPair: "heritage",
    hero: "psalm",
    demoCategory: "family",
    demoOccasionSlug: "christening",
    demoOccasion: "christening",
    occasions: ["christening"],
    isNew: true,
    packages: ["premium", "luxury"],
  },

  /* ------------------------------------------------------------------ */
  /* Occasion-specific collection: Aqiqah                                */
  /* ------------------------------------------------------------------ */
  {
    slug: "barakah",
    name: "Barakah",
    style: "Emerald Star",
    occasionLabel: "Aqiqah · Baby Blessings",
    categories: ["family", "other"],
    description:
      "Emerald teal and gold with an eight-point star lattice and mihrab curves: a graceful Islamic welcome for a newborn, with room for the aqiqah details and dua.",
    features: [
      "Eight-point star lattice",
      "Emerald & gold palette",
      "Mihrab arch portrait",
      "Dua & blessing message",
      "Ceremony schedule",
      "RSVP",
    ],
    image: celebrationImage(
      "an elegant Islamic aqiqah website preview, emerald teal and gold palette with an eight-point star lattice and mihrab arch portrait on a screen",
      "portrait_16_9",
    ),
    accent: "#1f6b57",
    colors: {
      background: "#f3f8f5",
      surface: "#ffffff",
      ink: "#123329",
      muted: "#5f7c72",
      accent: "#1f6b57",
      accentSoft: "#e7d9b5",
      onAccent: "#ffffff",
      line: "#d9e6e0",
    },
    fontPair: "heritage",
    hero: "barakah",
    demoCategory: "family",
    demoOccasionSlug: "aqiqah",
    demoOccasion: "aqiqah",
    occasions: ["aqiqah"],
    isNew: true,
    packages: ["premium", "luxury"],
  },
  {
    slug: "noor",
    name: "Noor",
    style: "Midnight Mihrab",
    occasionLabel: "Aqiqah · Islamic Celebrations",
    categories: ["family", "other"],
    description:
      "A midnight-indigo night with a gold pointed arch, a crescent and delicate geometric border — luminous, quiet and deeply reverent.",
    features: [
      "Gold pointed mihrab arch",
      "Midnight indigo & gold palette",
      "Crescent & star accents",
      "Aqiqah details & naming",
      "Gallery with lightbox",
      "RSVP",
    ],
    image: celebrationImage(
      "a midnight indigo and gold aqiqah website preview, pointed mihrab arch with crescent and star accents and delicate geometric borders on a screen",
      "portrait_16_9",
    ),
    accent: "#c08a3e",
    colors: {
      background: "#0f1428",
      surface: "#161c36",
      ink: "#f3ecda",
      muted: "#a9a49c",
      accent: "#c08a3e",
      accentSoft: "#2d2a45",
      onAccent: "#12101a",
      line: "#272c48",
    },
    fontPair: "delicat",
    hero: "noor",
    demoCategory: "family",
    demoOccasionSlug: "aqiqah",
    demoOccasion: "aqiqah",
    occasions: ["aqiqah"],
    isNew: true,
  },
  {
    slug: "ameen",
    name: "Ameen",
    style: "Amber Lanterns",
    occasionLabel: "Aqiqah · Islamic Celebrations",
    categories: ["family", "other"],
    description:
      "Warm amber and terracotta with hanging lanterns and octagon frames: a joyful, family-home aqiqah with a generous table and shared dua.",
    features: [
      "Hanging lantern illustrations",
      "Amber & terracotta palette",
      "Octagon-framed portrait",
      "Aqiqah schedule & menu",
      "Gallery with lightbox",
      "RSVP",
    ],
    image: celebrationImage(
      "a warm aqiqah website preview, amber and terracotta palette with hanging lanterns and octagon-framed portrait with elegant serif typography on a screen",
      "portrait_16_9",
    ),
    accent: "#a8552f",
    colors: {
      background: "#fbf4ec",
      surface: "#fffdf9",
      ink: "#33241a",
      muted: "#86705f",
      accent: "#a8552f",
      accentSoft: "#f3dcc4",
      onAccent: "#ffffff",
      line: "#efdfcd",
    },
    fontPair: "editorial",
    hero: "ameen",
    demoCategory: "family",
    demoOccasionSlug: "aqiqah",
    demoOccasion: "aqiqah",
    occasions: ["aqiqah"],
    isNew: true,
  },

  /* ------------------------------------------------------------------ */
  /* Occasion-specific collection: Corporate & professional events       */
  /* ------------------------------------------------------------------ */
  {
    slug: "summit",
    name: "Summit",
    style: "Keynote Blue",
    occasionLabel: "Conferences · Summits",
    categories: ["corporate", "education"],
    description:
      "Electric blue and crisp white with split keynote panels, speaker cards and a bold date block — built for conferences and summits.",
    features: [
      "Split keynote panels",
      "Speaker line-up cards",
      "Electric blue & white palette",
      "Agenda & venue block",
      "Sponsor strip",
      "RSVP / registration",
    ],
    image: celebrationImage(
      "a modern conference website preview, electric blue and white palette with keynote panels, speaker cards and bold grotesque typography on a screen",
      "portrait_16_9",
    ),
    accent: "#1266f1",
    colors: {
      background: "#f5f8ff",
      surface: "#ffffff",
      ink: "#0b1220",
      muted: "#5a6478",
      accent: "#1266f1",
      accentSoft: "#dbe7fe",
      onAccent: "#ffffff",
      line: "#dce4f4",
    },
    fontPair: "moderne",
    hero: "summit",
    demoCategory: "corporate",
    demoOccasionSlug: "conference",
    occasions: ["corporate-event"],
    isNew: true,
  },
  {
    slug: "launchpad",
    name: "Launchpad",
    style: "Launch Night",
    occasionLabel: "Product Launches · Company Launches",
    categories: ["corporate", "other"],
    description:
      "Near-black with a volt-lime pulse, oversized launch numerals and a countdown-forward hero for product drops and company launches.",
    features: [
      "Oversized launch numerals",
      "Volt lime on near-black palette",
      "Countdown-forward hero",
      "Agenda & venue block",
      "Gallery with lightbox",
      "RSVP / registration",
    ],
    image: celebrationImage(
      "a dark launch event website preview, near-black background with volt lime accents, oversized numerals and bold grotesque typography on a screen",
      "portrait_16_9",
    ),
    accent: "#b8f135",
    colors: {
      background: "#0b0d12",
      surface: "#12151d",
      ink: "#f2f4f7",
      muted: "#98a0ae",
      accent: "#b8f135",
      accentSoft: "#222a16",
      onAccent: "#0b0d12",
      line: "#222733",
    },
    fontPair: "moderne",
    hero: "launchpad",
    demoCategory: "corporate",
    demoOccasionSlug: "product-launch",
    demoOccasion: "corporate-launch",
    occasions: ["corporate-event"],
    isNew: true,
    packages: ["premium", "luxury"],
  },
  {
    slug: "accolade",
    name: "Accolade",
    style: "Awards Gala",
    occasionLabel: "Award Nights · Galas",
    categories: ["corporate", "other"],
    description:
      "Aubergine and rose gold with a laurel-wreathed trophy emblem, spotlight gradients and gala-grade polish for award nights.",
    features: [
      "Laurel & trophy emblem",
      "Aubergine & rose gold palette",
      "Awards night agenda",
      "Speaker & host block",
      "Gallery with lightbox",
      "RSVP / registration",
    ],
    image: celebrationImage(
      "an award night gala website preview, aubergine and rose gold palette with a laurel trophy emblem and spotlight gradients on a screen",
      "portrait_16_9",
    ),
    accent: "#e8b4a0",
    colors: {
      background: "#150e18",
      surface: "#1f1424",
      ink: "#f6ecef",
      muted: "#b3a3ad",
      accent: "#e8b4a0",
      accentSoft: "#3b2434",
      onAccent: "#1a101c",
      line: "#2e1f36",
    },
    fontPair: "royale",
    hero: "accolade",
    demoCategory: "corporate",
    demoOccasionSlug: "business-award-night",
    demoOccasion: "corporate-awards",
    occasions: ["corporate-event"],
    isNew: true,
    packages: ["premium", "luxury"],
  },

  /* ------------------------------------------------------------------ */
  /* Occasion-specific collection: Retirement celebrations               */
  /* ------------------------------------------------------------------ */
  {
    slug: "emeritus",
    name: "Emeritus",
    style: "Honour & Ink",
    occasionLabel: "Retirements · Career Milestones",
    categories: ["other", "corporate"],
    description:
      "Navy ink and copper with a medallion-style emblem, formal serif type and a timeline of a career — a dignified tribute to decades of service.",
    features: [
      "Medallion emblem & ribbon",
      "Navy ink & copper palette",
      "Career timeline block",
      "Celebration schedule & venue",
      "Gallery with lightbox",
      "RSVP",
    ],
    image: celebrationImage(
      "a dignified retirement website preview, navy ink and copper palette with a medallion emblem and formal serif typography on a screen",
      "portrait_16_9",
    ),
    accent: "#b06a3a",
    colors: {
      background: "#f6f4f0",
      surface: "#fffdf9",
      ink: "#1c2433",
      muted: "#6c7382",
      accent: "#b06a3a",
      accentSoft: "#eddfd2",
      onAccent: "#ffffff",
      line: "#e4ddd2",
    },
    fontPair: "classique",
    hero: "emeritus",
    demoCategory: "other",
    demoOccasionSlug: "retirement",
    demoOccasion: "retirement",
    occasions: ["retirement"],
    isNew: true,
    packages: ["premium", "luxury"],
  },
  {
    slug: "legacy",
    name: "Legacy",
    style: "Bronze Editorial",
    occasionLabel: "Retirements · Farewells",
    categories: ["other", "corporate"],
    description:
      "Bronze rules, generous margins and an editorial portrait column that honours a lifetime's work with quiet confidence.",
    features: [
      "Editorial portrait column",
      "Bronze & cream palette",
      "Career highlights list",
      "Celebration schedule",
      "Gallery with lightbox",
      "RSVP",
    ],
    image: celebrationImage(
      "an editorial retirement website preview, bronze and cream palette with generous margins and a portrait column in refined serif typography on a screen",
      "portrait_16_9",
    ),
    accent: "#8c5a2b",
    colors: {
      background: "#f8f4ed",
      surface: "#fffdf8",
      ink: "#2a2118",
      muted: "#7d7261",
      accent: "#8c5a2b",
      accentSoft: "#eadcc8",
      onAccent: "#ffffff",
      line: "#e8dece",
    },
    fontPair: "editorial",
    hero: "legacy",
    demoCategory: "other",
    demoOccasionSlug: "retirement",
    demoOccasion: "retirement",
    occasions: ["retirement"],
    isNew: true,
  },
  {
    slug: "encore",
    name: "Encore",
    style: "Second Act",
    occasionLabel: "Retirements · New Chapters",
    categories: ["other", "corporate"],
    description:
      "Plum, raspberry and marigold celebrate the next chapter — a warm, upbeat 'Act II' design with a stage-curtain arch and confetti.",
    features: [
      "Stage-curtain arch portrait",
      "Plum, raspberry & marigold palette",
      "'Act II' chapter motif",
      "Celebration schedule",
      "Gallery with lightbox",
      "RSVP",
    ],
    image: celebrationImage(
      "a warm retirement celebration website preview, plum, raspberry and marigold palette with a stage-curtain arch portrait and playful serif typography on a screen",
      "portrait_16_9",
    ),
    accent: "#c2456a",
    colors: {
      background: "#faf4f5",
      surface: "#fffdfd",
      ink: "#2c1d2a",
      muted: "#7f6c7a",
      accent: "#c2456a",
      accentSoft: "#f6dfe2",
      onAccent: "#ffffff",
      line: "#efdde2",
    },
    fontPair: "contempo",
    hero: "encore",
    demoCategory: "other",
    demoOccasionSlug: "retirement",
    demoOccasion: "retirement",
    occasions: ["retirement"],
    isNew: true,
  },

  /* ------------------------------------------------------------------ */
  /* Occasion-specific collection: Reunions                              */
  /* ------------------------------------------------------------------ */
  {
    slug: "homecoming",
    name: "Homecoming",
    style: "Rust & Honey",
    occasionLabel: "Family Reunions",
    categories: ["family", "other"],
    description:
      "Rust, honey and cream with a big welcome-home headline, a group-portrait collage and a schedule of the weekend's gatherings.",
    features: [
      "Group-portrait collage",
      "Rust & honey palette",
      "Weekend schedule block",
      "Family history note",
      "Gallery with lightbox",
      "RSVP",
    ],
    image: celebrationImage(
      "a warm family reunion website preview, rust and honey palette with a group portrait collage and welcoming editorial typography on a screen",
      "portrait_16_9",
    ),
    accent: "#9c3b2e",
    colors: {
      background: "#fbf5ec",
      surface: "#fffdf8",
      ink: "#2f221b",
      muted: "#806c5d",
      accent: "#9c3b2e",
      accentSoft: "#f2e0c4",
      onAccent: "#ffffff",
      line: "#eedfca",
    },
    fontPair: "editorial",
    hero: "homecoming",
    demoCategory: "family",
    demoOccasionSlug: "family-reunion",
    demoOccasion: "reunion",
    occasions: ["reunion"],
    isNew: true,
  },
  {
    slug: "alumni",
    name: "Alumni",
    style: "Pennant Navy",
    occasionLabel: "School Reunions · Alumni",
    categories: ["family", "education"],
    description:
      "Navy, pennant red and vintage cream: a letterman-style hero with class numerals, a crest and a nostalgic schedule for alumni weekends.",
    features: [
      "Class-year numerals",
      "Pennant red & navy palette",
      "Crest emblem",
      "Reunion weekend schedule",
      "Then-and-now gallery",
      "RSVP",
    ],
    image: celebrationImage(
      "a nostalgic school reunion website preview, navy and pennant red palette with class numerals, a crest and varsity-style typography on a screen",
      "portrait_16_9",
    ),
    accent: "#c1462f",
    colors: {
      background: "#f7f2e6",
      surface: "#fffdf8",
      ink: "#14213d",
      muted: "#6f6a78",
      accent: "#c1462f",
      accentSoft: "#e9d8a6",
      onAccent: "#ffffff",
      line: "#e3d9c4",
    },
    fontPair: "heritage",
    hero: "alumni",
    demoCategory: "family",
    demoOccasionSlug: "school-reunion",
    demoOccasion: "reunion-school",
    occasions: ["reunion"],
    isNew: true,
    packages: ["premium", "luxury"],
  },
  {
    slug: "gather",
    name: "Gather",
    style: "Polaroid Party",
    occasionLabel: "Friends Reunions · Get-togethers",
    categories: ["family", "other"],
    description:
      "Persimmon and teal with a scattered polaroid collage, sticker-style badges and a relaxed, fun schedule for friends getting back together.",
    features: [
      "Scattered polaroid collage",
      "Persimmon & teal palette",
      "Sticker-style occasion badges",
      "Catch-up schedule",
      "Photo gallery",
      "RSVP",
    ],
    image: celebrationImage(
      "a fun friends reunion website preview, persimmon orange and teal palette with a scattered polaroid photo collage and playful typography on a screen",
      "portrait_16_9",
    ),
    accent: "#e05e3d",
    colors: {
      background: "#fdf7f1",
      surface: "#ffffff",
      ink: "#2b2622",
      muted: "#7f7168",
      accent: "#e05e3d",
      accentSoft: "#f8ddd2",
      onAccent: "#ffffff",
      line: "#f0e2d8",
    },
    fontPair: "contempo",
    hero: "gather",
    demoCategory: "family",
    demoOccasionSlug: "friends-reunion",
    demoOccasion: "reunion",
    occasions: ["reunion"],
    isNew: true,
  },

  /* ------------------------------------------------------------------ */
  /* Occasion-specific collection: Housewarmings                         */
  /* ------------------------------------------------------------------ */
  {
    slug: "hearth",
    name: "Hearth",
    style: "Ochre Doorway",
    occasionLabel: "Housewarmings · Open Houses",
    categories: ["other", "family"],
    description:
      "Charcoal, linen and ochre with an arched doorway motif and a golden key: a warm welcome to the new address, with directions and registry.",
    features: [
      "Arched doorway motif",
      "Ochre & linen palette",
      "Key illustration",
      "Open-house schedule & directions",
      "Gallery with lightbox",
      "RSVP",
    ],
    image: celebrationImage(
      "a warm housewarming website preview, linen and ochre palette with an arched doorway motif and an illustration of a golden key on a screen",
      "portrait_16_9",
    ),
    accent: "#c07c24",
    colors: {
      background: "#f8f4ec",
      surface: "#fffdf8",
      ink: "#2a2620",
      muted: "#7e7466",
      accent: "#c07c24",
      accentSoft: "#f0e2c8",
      onAccent: "#ffffff",
      line: "#e9dfcf",
    },
    fontPair: "editorial",
    hero: "hearth",
    demoCategory: "other",
    demoOccasionSlug: "housewarming",
    demoOccasion: "housewarming",
    occasions: ["housewarming"],
    isNew: true,
  },
  {
    slug: "abode",
    name: "Abode",
    style: "Gallery Wall",
    occasionLabel: "Housewarmings · New Homes",
    categories: ["other", "family"],
    description:
      "Concrete grey and deep sage with a grid of framed photos that reads like a gallery wall — modern, architectural and effortlessly cool.",
    features: [
      "Gallery-wall photo grid",
      "Concrete & deep sage palette",
      "Architectural grid lines",
      "Open-house details",
      "Gallery with lightbox",
      "RSVP",
    ],
    image: celebrationImage(
      "a modern housewarming website preview, concrete grey and deep sage palette with a grid of framed interior photographs like a gallery wall on a screen",
      "portrait_16_9",
    ),
    accent: "#3f6c5a",
    colors: {
      background: "#f2f2ee",
      surface: "#fbfbf8",
      ink: "#1f2622",
      muted: "#6c756f",
      accent: "#3f6c5a",
      accentSoft: "#d7e2db",
      onAccent: "#ffffff",
      line: "#dfe1da",
    },
    fontPair: "contempo",
    hero: "abode",
    demoCategory: "other",
    demoOccasionSlug: "housewarming",
    demoOccasion: "housewarming",
    occasions: ["housewarming"],
    isNew: true,
    packages: ["premium", "luxury"],
  },
  {
    slug: "porch",
    name: "Porch",
    style: "Sunny Porch",
    occasionLabel: "Housewarmings · Open Houses",
    categories: ["other", "family"],
    description:
      "Sunshine yellow and leafy green with a pitched-roof silhouette and a hanging porch light: bright, friendly and inviting.",
    features: [
      "Pitched-roof silhouette frame",
      "Sunny yellow & leaf green palette",
      "Porch-light illustration",
      "Open-house schedule",
      "Gallery with lightbox",
      "RSVP",
    ],
    image: celebrationImage(
      "a bright housewarming website preview, sunny yellow and leaf green palette with a pitched-roof house silhouette and friendly typography on a screen",
      "portrait_16_9",
    ),
    accent: "#d99a14",
    colors: {
      background: "#fffaf0",
      surface: "#ffffff",
      ink: "#2c2a1f",
      muted: "#7d7866",
      accent: "#d99a14",
      accentSoft: "#f9ecc7",
      onAccent: "#2c2a1f",
      line: "#f0e6cc",
    },
    fontPair: "editorial",
    hero: "porch",
    demoCategory: "other",
    demoOccasionSlug: "housewarming",
    demoOccasion: "housewarming",
    occasions: ["housewarming"],
    isNew: true,
  },

  /* ------------------------------------------------------------------ */
  /* Occasion-specific collection: Religious celebrations                */
  /* ------------------------------------------------------------------ */
  {
    slug: "praise",
    name: "Praise",
    style: "Sunburst Blue",
    occasionLabel: "Thanksgivings · Faith Gatherings",
    categories: ["other", "family"],
    description:
      "Royal blue and sun gold with radiating light rays behind the headline: a joyful thanksgiving design for church and faith gatherings.",
    features: [
      "Radiating sunburst rays",
      "Royal blue & sun gold palette",
      "Thanksgiving programme",
      "Choir & speaker block",
      "Gallery with lightbox",
      "RSVP",
    ],
    image: celebrationImage(
      "a joyful religious thanksgiving website preview, royal blue and sun gold palette with radiating sunburst rays and bold serif typography on a screen",
      "portrait_16_9",
    ),
    accent: "#e0a21c",
    colors: {
      background: "#f4f6fc",
      surface: "#ffffff",
      ink: "#141f47",
      muted: "#5f6784",
      accent: "#e0a21c",
      accentSoft: "#f8e7b5",
      onAccent: "#141f47",
      line: "#e1e4f0",
    },
    fontPair: "heritage",
    hero: "praise",
    demoCategory: "other",
    demoOccasionSlug: "religious-celebration",
    demoOccasion: "religious-celebration",
    occasions: ["religious-celebration"],
    isNew: true,
  },
  {
    slug: "sanctum",
    name: "Sanctum",
    style: "Teal Triptych",
    occasionLabel: "Thanksgivings · Faith Gatherings",
    categories: ["other", "family"],
    description:
      "Deep teal, gold and ivory with a gothic triptych of arches, candle illustrations and stately serif type for a solemn or celebratory service.",
    features: [
      "Gothic triptych arches",
      "Deep teal & gold palette",
      "Candle illustrations",
      "Programme & speaker block",
      "Gallery with lightbox",
      "RSVP",
    ],
    image: celebrationImage(
      "a solemn religious service website preview, deep teal and gold palette with a gothic triptych of arches and candles in stately serif typography on a screen",
      "portrait_16_9",
    ),
    accent: "#145c56",
    colors: {
      background: "#f4f6f4",
      surface: "#fffdf8",
      ink: "#14342f",
      muted: "#5e746e",
      accent: "#145c56",
      accentSoft: "#e9dcc0",
      onAccent: "#ffffff",
      line: "#dbe4df",
    },
    fontPair: "classique",
    hero: "sanctum",
    demoCategory: "other",
    demoOccasionSlug: "religious-celebration",
    demoOccasion: "religious-celebration",
    occasions: ["religious-celebration"],
    isNew: true,
    packages: ["premium", "luxury"],
  },
  {
    slug: "faith",
    name: "Faith",
    style: "Lavender Light",
    occasionLabel: "Faith Gatherings · Thanksgivings",
    categories: ["other", "family"],
    description:
      "Soft lavender and gold with overlapping photo panels and a descending dove motif — gentle, luminous and hopeful for any faith milestone.",
    features: [
      "Overlapping photo panels",
      "Lavender & gold palette",
      "Dove illustration",
      "Programme & message block",
      "Gallery with lightbox",
      "RSVP",
    ],
    image: celebrationImage(
      "a gentle faith celebration website preview, soft lavender and gold palette with overlapping photo panels and a dove illustration in luminous typography on a screen",
      "portrait_16_9",
    ),
    accent: "#6b4fa3",
    colors: {
      background: "#f8f5fc",
      surface: "#ffffff",
      ink: "#2a2140",
      muted: "#776d8c",
      accent: "#6b4fa3",
      accentSoft: "#ece2f7",
      onAccent: "#ffffff",
      line: "#e8e0f2",
    },
    fontPair: "lumiere",
    hero: "faith",
    demoCategory: "other",
    demoOccasionSlug: "religious-celebration",
    demoOccasion: "religious-celebration",
    occasions: ["religious-celebration"],
    isNew: true,
  },

  /* ------------------------------------------------------------------ */
  /* Occasion-specific collection: Memorials                             */
  /* ------------------------------------------------------------------ */
  {
    slug: "remembrance",
    name: "Remembrance",
    style: "Quiet Slate",
    occasionLabel: "Memorials · Remembrance Services",
    categories: ["other", "family"],
    description:
      "Dove grey and slate teal with an oval portrait, white lilies and calm typography — a gentle space to remember a life and share memories.",
    features: [
      "Oval portrait with lily detail",
      "Dove grey & slate teal palette",
      "Life story & tribute block",
      "Service details",
      "Memory gallery",
      "Guest messages",
    ],
    image: celebrationImage(
      "a serene memorial website preview, dove grey and slate teal palette with an oval portrait, white lilies and calm refined typography on a screen",
      "portrait_16_9",
    ),
    accent: "#5e7a78",
    colors: {
      background: "#f5f5f3",
      surface: "#ffffff",
      ink: "#242b2a",
      muted: "#6f7a78",
      accent: "#5e7a78",
      accentSoft: "#dfe7e5",
      onAccent: "#ffffff",
      line: "#e0e3df",
    },
    fontPair: "classique",
    hero: "remembrance",
    demoCategory: "other",
    demoOccasionSlug: "memorial-remembrance",
    demoOccasion: "memorial",
    occasions: ["memorial"],
    isNew: true,
    packages: ["premium", "luxury"],
  },
  {
    slug: "eternal",
    name: "Eternal",
    style: "Moonlit Stars",
    occasionLabel: "Memorials · Celebrations of Life",
    categories: ["other", "family"],
    description:
      "Midnight blue and moon gold with a field of stars, a soft halo and candlelight — a luminous celebration of a life that still shines.",
    features: [
      "Starfield & candlelight",
      "Midnight & moon gold palette",
      "Soft halo portrait",
      "Life tribute & service details",
      "Memory gallery",
      "Guest messages",
    ],
    image: celebrationImage(
      "a night-sky memorial website preview, midnight blue and moon gold palette with a starfield, soft halo and candlelight in elegant typography on a screen",
      "portrait_16_9",
    ),
    accent: "#c9b37e",
    colors: {
      background: "#0c1018",
      surface: "#141a26",
      ink: "#eef0f3",
      muted: "#9aa2b0",
      accent: "#c9b37e",
      accentSoft: "#3a3323",
      onAccent: "#14110c",
      line: "#1f2735",
    },
    fontPair: "lumiere",
    hero: "eternal",
    demoCategory: "other",
    demoOccasionSlug: "memorial-remembrance",
    demoOccasion: "memorial",
    occasions: ["memorial"],
    isNew: true,
    packages: ["premium", "luxury"],
  },

  /* ------------------------------------------------------------------ */
  /* Occasion-specific collection: Versatile designs for any occasion     */
  /* ------------------------------------------------------------------ */
  {
    slug: "canvas",
    name: "Canvas",
    style: "Bento Versatile",
    occasionLabel: "Any Celebration",
    categories: [
      "other", "weddings", "birthdays", "family", "education",
      "academic-events", "student-events", "corporate",
    ],
    description:
      "A modern bento-grid hero in warm white, charcoal and teal green that reshapes itself around any occasion — farewells, proposals, parties and everything in between.",
    features: [
      "Bento-grid hero",
      "Warm white & teal green palette",
      "Works for any occasion",
      "Schedule & venue block",
      "Gallery with lightbox",
      "RSVP",
    ],
    image: celebrationImage(
      "a modern versatile celebration website preview, warm white charcoal and teal green bento-grid layout with clean sans-serif typography on a screen",
      "portrait_16_9",
    ),
    accent: "#0f7b6c",
    colors: {
      background: "#faf9f5",
      surface: "#ffffff",
      ink: "#1f2421",
      muted: "#6a716d",
      accent: "#0f7b6c",
      accentSoft: "#d5ebe6",
      onAccent: "#ffffff",
      line: "#e3e2da",
    },
    fontPair: "contempo",
    hero: "canvas",
    demoCategory: "other",
    demoOccasionSlug: "farewell-party",
    demoOccasion: "other",
    occasions: ["other"],
    versatile: true,
    isNew: true,
  },

  /* ------------------------------------------------------------------ */
  /* Occasion-specific collection: Academic events                       */
  /* ------------------------------------------------------------------ */
  {
    slug: "quadrangle",
    name: "Quadrangle",
    style: "Collegiate Heritage",
    occasionLabel: "Matriculation · School Anniversaries",
    categories: ["academic-events"],
    description:
      "Ivy green, parchment and antique gold with a collegiate shield crest and stately serif type — a timeless stage for matriculation ceremonies, school anniversaries and institutional milestones.",
    features: [
      "Collegiate shield crest hero",
      "Ivy green & parchment palette",
      "Ceremony programme & speakers",
      "Host institution introduction",
      "Gallery with lightbox",
      "Registration & RSVP",
    ],
    image: celebrationImage(
      "a collegiate heritage academic event website preview, ivy green parchment and antique gold palette with a shield crest and stately serif typography on a screen",
      "portrait_16_9",
    ),
    accent: "#1f5c45",
    colors: {
      background: "#f5f1e4",
      surface: "#fffdf6",
      ink: "#1b2e26",
      muted: "#5f6f64",
      accent: "#1f5c45",
      accentSoft: "#dde7d4",
      onAccent: "#fdfbf3",
      line: "#e3dcc6",
    },
    fontPair: "heritage",
    hero: "quadrangle",
    demoCategory: "academic-events",
    demoOccasionSlug: "matriculation",
    demoOccasion: "academic-matriculation",
    occasions: ["academic-event"],
    isNew: true,
  },
  {
    slug: "archway",
    name: "Archway",
    style: "Campus Classic",
    occasionLabel: "Institutional · School Anniversaries",
    categories: ["academic-events"],
    description:
      "Sandstone, navy and warm cream with a tall stone archway framing the cover — a confident classic layout for school anniversaries, departmental milestones and institutional ceremonies.",
    features: [
      "Stone archway framed cover",
      "Sandstone & navy palette",
      "Programme of events",
      "Host institution details",
      "Gallery with lightbox",
      "Registration & RSVP",
    ],
    image: celebrationImage(
      "a campus classic academic event website preview, sandstone navy and warm cream palette with a tall stone archway framing the cover photograph and structured serif typography on a screen",
      "portrait_16_9",
    ),
    accent: "#274472",
    colors: {
      background: "#f6f1e9",
      surface: "#fffdf9",
      ink: "#1c2433",
      muted: "#5f6675",
      accent: "#274472",
      accentSoft: "#dfe4ef",
      onAccent: "#ffffff",
      line: "#e7ded0",
    },
    fontPair: "classique",
    hero: "archway",
    demoCategory: "academic-events",
    demoOccasionSlug: "institutional-celebration",
    demoOccasion: "academic-anniversary",
    occasions: ["academic-event"],
    isNew: true,
  },
  {
    slug: "keynote",
    name: "Keynote",
    style: "Symposium Modern",
    occasionLabel: "Conferences · Symposiums",
    categories: ["academic-events"],
    description:
      "Deep burgundy and warm cream in an editorial grid with speaker cards, a session timeline and a bold masthead — built for academic conferences, symposiums and keynote-led gatherings.",
    features: [
      "Editorial masthead hero",
      "Burgundy & cream palette",
      "Speaker profiles & keynote line-up",
      "Session-by-session programme",
      "Registration details",
      "Gallery with lightbox",
    ],
    image: celebrationImage(
      "a symposium modern academic conference website preview, deep burgundy and warm cream editorial grid with speaker profile cards and bold serif masthead typography on a screen",
      "portrait_16_9",
    ),
    accent: "#7a1f2b",
    colors: {
      background: "#f7f1ea",
      surface: "#fffaf4",
      ink: "#2a1a1c",
      muted: "#71605f",
      accent: "#7a1f2b",
      accentSoft: "#efe0d8",
      onAccent: "#fff8f0",
      line: "#e8d9cf",
    },
    fontPair: "editorial",
    hero: "keynote",
    demoCategory: "academic-events",
    demoOccasionSlug: "academic-conference",
    demoOccasion: "academic-events",
    occasions: ["academic-event"],
    isNew: true,
    packages: ["premium", "luxury"],
  },
  {
    slug: "colloquium",
    name: "Colloquium",
    style: "Research Editorial",
    occasionLabel: "Research · Workshops & Seminars",
    categories: ["academic-events"],
    description:
      "Deep teal, sand and off-white with a structured research-journal layout: abstract panels, presentation tracks and a poster-style gallery for exhibitions, workshops and research showcases.",
    features: [
      "Journal-style research hero",
      "Deep teal & sand palette",
      "Presentation tracks & sessions",
      "Presenter & speaker profiles",
      "Poster-style photo gallery",
      "Registration details",
    ],
    image: celebrationImage(
      "a research editorial academic event website preview, deep teal sand and off-white palette with journal-style abstract panels and a structured poster grid layout on a screen",
      "portrait_16_9",
    ),
    accent: "#0e5a63",
    colors: {
      background: "#f4f2ec",
      surface: "#fffefa",
      ink: "#132b2e",
      muted: "#5a6c6d",
      accent: "#0e5a63",
      accentSoft: "#d9e6e1",
      onAccent: "#ffffff",
      line: "#dcdcd0",
    },
    fontPair: "contempo",
    hero: "colloquium",
    demoCategory: "academic-events",
    demoOccasionSlug: "research-exhibition",
    demoOccasion: "academic-research",
    occasions: ["academic-event"],
    isNew: true,
    packages: ["premium", "luxury"],
  },
  {
    slug: "chancellor",
    name: "Chancellor",
    style: "Institutional Luxury",
    occasionLabel: "Academic Awards · Convocation Galas",
    categories: ["academic-events"],
    description:
      "Oxblood wine and burnished gold with a regal crest medallion, award laurels and ceremonial serif typography — a stately luxury design for academic award ceremonies and convocation receptions.",
    features: [
      "Regal crest medallion hero",
      "Oxblood & burnished gold palette",
      "Award & honours roll",
      "Ceremony programme & speakers",
      "Full gallery with lightbox",
      "Formal registration",
    ],
    image: celebrationImage(
      "an institutional luxury academic awards website preview, oxblood wine and burnished gold palette with a regal crest medallion and ceremonial serif typography on a screen",
      "portrait_16_9",
    ),
    accent: "#8c1d2f",
    colors: {
      background: "#f8f0e6",
      surface: "#fffaf2",
      ink: "#2d1418",
      muted: "#75605b",
      accent: "#8c1d2f",
      accentSoft: "#eed9c0",
      onAccent: "#fff6e8",
      line: "#e6d2bd",
    },
    fontPair: "royale",
    hero: "chancellor",
    demoCategory: "academic-events",
    demoOccasionSlug: "academic-award-ceremony",
    demoOccasion: "academic-awards",
    occasions: ["academic-event"],
    isNew: true,
    packages: ["luxury"],
  },

  /* ------------------------------------------------------------------ */
  /* Occasion-specific collection: Student events                        */
  /* ------------------------------------------------------------------ */
  {
    slug: "rally",
    name: "Rally",
    style: "Campus Spirit",
    occasionLabel: "Campus Socials · Student Events",
    categories: ["student-events"],
    description:
      "Crimson and sunshine yellow on cream with bold diagonal banners and a big, confident display face — youthful energy for campus socials, cultural nights and student celebrations.",
    features: [
      "Diagonal banner hero",
      "Crimson & sunshine palette",
      "Youthful display typography",
      "Line-up & schedule block",
      "Photo wall gallery",
      "RSVP",
    ],
    image: celebrationImage(
      "a youthful campus spirit student event website preview, crimson and sunshine yellow on cream with bold diagonal banners and energetic display typography on a screen",
      "portrait_16_9",
    ),
    accent: "#d32f2f",
    colors: {
      background: "#fff8ec",
      surface: "#ffffff",
      ink: "#1f1a17",
      muted: "#6d625a",
      accent: "#d32f2f",
      accentSoft: "#ffe8a3",
      onAccent: "#ffffff",
      line: "#f2e3c8",
    },
    fontPair: "moderne",
    hero: "rally",
    demoCategory: "student-events",
    demoOccasionSlug: "campus-social",
    demoOccasion: "student-social",
    occasions: ["student-event"],
    isNew: true,
  },
  {
    slug: "guild",
    name: "Guild",
    style: "Association Modern",
    occasionLabel: "Association Anniversaries · Inaugurations",
    categories: ["student-events"],
    description:
      "Deep violet and royal blue with a clean badge-and-banner layout for student associations: executives, programme highlights, inauguration details and a confident modern voice.",
    features: [
      "Association badge hero",
      "Deep violet & royal blue palette",
      "Executive & guest profile cards",
      "Programme highlights",
      "Gallery with lightbox",
      "RSVP",
    ],
    image: celebrationImage(
      "a modern student association website preview, deep violet and royal blue palette with a clean badge emblem and structured cards in confident sans-serif typography on a screen",
      "portrait_16_9",
    ),
    accent: "#4c3bb5",
    colors: {
      background: "#f4f2fb",
      surface: "#ffffff",
      ink: "#1d1a3a",
      muted: "#62608a",
      accent: "#4c3bb5",
      accentSoft: "#e4defa",
      onAccent: "#ffffff",
      line: "#e2dff2",
    },
    fontPair: "contempo",
    hero: "guild",
    demoCategory: "student-events",
    demoOccasionSlug: "student-association-anniversary",
    demoOccasion: "student-events",
    occasions: ["student-event"],
    isNew: true,
  },
  {
    slug: "jolt",
    name: "Jolt",
    style: "Neo Campus",
    occasionLabel: "Student Award Nights · Inductions",
    categories: ["student-events"],
    description:
      "Electric violet and coral on soft lavender with sticker badges, angled cards and playful neo-brutalist outlines — an award-night design that feels made for students.",
    features: [
      "Sticker-badge hero collage",
      "Electric violet & coral palette",
      "Neo-brutalist card frames",
      "Award categories & nominees",
      "Photo wall gallery",
      "RSVP",
    ],
    image: celebrationImage(
      "a neo campus student award night website preview, electric violet neon coral and soft lavender palette with sticker badges and playful outlined cards on a screen",
      "portrait_16_9",
    ),
    accent: "#6d28d9",
    colors: {
      background: "#f5f0ff",
      surface: "#ffffff",
      ink: "#1c1433",
      muted: "#6a5f8a",
      accent: "#6d28d9",
      accentSoft: "#ffd9cf",
      onAccent: "#ffffff",
      line: "#ded3fb",
    },
    fontPair: "moderne",
    hero: "jolt",
    demoCategory: "student-events",
    demoOccasionSlug: "student-award-night",
    demoOccasion: "student-awards",
    occasions: ["student-event"],
    isNew: true,
    packages: ["premium", "luxury"],
  },
  {
    slug: "afterglow",
    name: "Afterglow",
    style: "Sunset Social",
    occasionLabel: "Cultural Nights · Farewells & Socials",
    categories: ["student-events"],
    description:
      "Midnight plum blending into coral and magenta glow with layered photo panels and soft gradient type — warm, expressive and made for cultural nights, farewells and campus socials.",
    features: [
      "Sunset gradient glow hero",
      "Plum, coral & magenta palette",
      "Layered photo panels",
      "Programme & performance line-up",
      "Memory gallery",
      "RSVP",
    ],
    image: celebrationImage(
      "a sunset social student event website preview, midnight plum blending into coral and magenta glow with layered photo panels and warm gradient typography on a screen",
      "portrait_16_9",
    ),
    accent: "#e0457b",
    colors: {
      background: "#1a1026",
      surface: "#261734",
      ink: "#fdf1f4",
      muted: "#c9a8bd",
      accent: "#ff7a8a",
      accentSoft: "#4a2340",
      onAccent: "#1a1026",
      line: "#3a2348",
    },
    fontPair: "editorial",
    hero: "afterglow",
    demoCategory: "student-events",
    demoOccasionSlug: "cultural-night",
    demoOccasion: "student-cultural-night",
    occasions: ["student-event"],
    isNew: true,
    packages: ["premium", "luxury"],
  },
  {
    slug: "limelight",
    name: "Limelight",
    style: "Stage Luxe",
    occasionLabel: "Leadership & Award Nights",
    categories: ["student-events"],
    description:
      "Near-black stage, spotlight beams and electric gold with a trophy medallion and cinematic type — a show-stopping luxury design for award nights, leadership galas and recognition ceremonies.",
    features: [
      "Spotlight beam stage hero",
      "Near-black & electric gold palette",
      "Trophy medallion & award roll",
      "Guest & performer profiles",
      "Full gallery with lightbox",
      "Reserved-seat RSVP",
    ],
    image: celebrationImage(
      "a stage luxe student award night website preview, near-black stage with electric gold spotlight beams and a trophy medallion in cinematic typography on a screen",
      "portrait_16_9",
    ),
    accent: "#f2b705",
    colors: {
      background: "#0d0b14",
      surface: "#17131f",
      ink: "#fbf6ea",
      muted: "#a79fb5",
      accent: "#f2c14e",
      accentSoft: "#33291a",
      onAccent: "#15100a",
      line: "#2a2335",
    },
    fontPair: "royale",
    hero: "limelight",
    demoCategory: "student-events",
    demoOccasionSlug: "student-leadership",
    demoOccasion: "student-leadership",
    occasions: ["student-event"],
    isNew: true,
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

export function templateOccasions(template: Pick<TemplateDef, "occasions">): string[] {
  return template.occasions ?? [];
}

/** True when the design was built specifically for this celebration choice. */
export function isDedicatedTo(template: Pick<TemplateDef, "occasions" | "versatile">, occasionId: string): boolean {
  return !template.versatile && templateOccasions(template).includes(occasionId);
}

/** Designs for a celebration choice: dedicated designs first, then versatile any-occasion designs. */
export function templatesForOccasion(templates: TemplateDef[], occasionId: string): TemplateDef[] {
  const dedicated = templates.filter((t) => isDedicatedTo(t, occasionId));
  const versatile = templates.filter((t) => t.versatile);
  return [...dedicated, ...versatile];
}

export function resolveColors(colors: Partial<ColorSettings> | undefined, template: TemplateDef): ColorSettings {
  return { ...template.colors, ...(colors ?? {}) };
}

export type TemplateTier = "classic" | "premium" | "luxury";

const TEMPLATE_TIERS: readonly TemplateTier[] = ["classic", "premium", "luxury"];

/** Cleans a stored `package_slugs` value: array of slugs, ignoring missing, non-string, empty or duplicate entries. */
export function normaliseTemplatePackages(raw: unknown): string[] {
  const list = Array.isArray(raw) ? raw : typeof raw === "string" ? [raw] : [];
  const cleaned = list
    .map((item) => (typeof item === "string" ? item.trim().toLowerCase() : ""))
    .filter(Boolean);
  return Array.from(new Set(cleaned));
}

/**
 * Package tier assigned to a design, derived from its stored `package_slugs`
 * (the lowest-ranked package that unlocks it). Designs with no package
 * restriction — or with missing/unrecognised values — are Classic, open to every package.
 */
export function templateTier(template: Pick<TemplateDef, "packages"> | null | undefined): TemplateTier {
  const slugs = normaliseTemplatePackages(template?.packages);
  return TEMPLATE_TIERS.find((tier) => slugs.includes(tier)) ?? "classic";
}

/** Display label for a package tier: "Classic", "Premium" or "Luxury". */
export function templateTierLabel(tier: TemplateTier | string | null | undefined): string {
  const match = TEMPLATE_TIERS.find((item) => item === tier);
  return match ? match.charAt(0).toUpperCase() + match.slice(1) : "Classic";
}

const TIER_SECTIONS: Record<TemplateTier, Partial<Record<OccasionCategorySlug, BuiltinSectionId[]>>> = {
  classic: {},
  premium: {
    weddings: ["message"],
    birthdays: ["dresscode", "gifts"],
    family: ["dresscode", "gifts"],
    education: ["message", "speakers"],
    "academic-events": ["countdown", "achievements", "message"],
    "student-events": ["dresscode", "message", "achievements"],
    corporate: ["countdown", "gallery"],
    other: ["dresscode", "gifts"],
  },
  luxury: {
    weddings: ["intro", "story", "countdown", "events", "venue", "dresscode", "gallery", "rsvp", "gifts", "message"],
    birthdays: ["intro", "message", "story", "countdown", "events", "venue", "dresscode", "gallery", "rsvp", "gifts"],
    family: ["intro", "message", "story", "countdown", "events", "venue", "dresscode", "gallery", "rsvp", "gifts"],
    education: ["intro", "achievements", "story", "countdown", "events", "venue", "speakers", "sponsors", "gallery", "rsvp", "message"],
    "academic-events": ["intro", "events", "speakers", "achievements", "story", "countdown", "venue", "sponsors", "gallery", "dresscode", "rsvp", "message"],
    "student-events": ["intro", "message", "story", "countdown", "events", "speakers", "venue", "dresscode", "gallery", "achievements", "rsvp"],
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
