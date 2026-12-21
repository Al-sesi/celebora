import { IMAGE_MANIFEST } from "@/lib/image-manifest";
import type { OccasionCategorySlug } from "@/lib/types";

/* =============================================================================
   SITE CONFIGURATION & CONTENT
   -----------------------------------------------------------------------------
   Everything that drives the marketing site lives here so it can be edited in
   one place. The `siteConfig` object (name, url, contact) and the pricing block
   are intentionally easy to swap once real values are available — no prices are
   hardcoded in the UI components.
   ============================================================================= */

export const siteConfig = {
  name: "Celebora",
  tagline: "Your special moments deserve a beautiful place.",
  description:
    "Celebora is a premium platform for building beautiful personalised websites for life's celebrations — weddings, birthdays, naming ceremonies, graduations and more. Share one elegant link with everyone you love.",
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "").trim().replace(/\/+$/, "") || "https://celebora.com.ng",
  email: "celebora01@gmail.com",
  location: "Online · Available everywhere",
} as const;

/* -----------------------------------------------------------------------------
   Imagery
   Static, pre-optimized local WebP assets keyed by the original prompt + size.
----------------------------------------------------------------------------- */
export type ImageSize =
  | "square_hd"
  | "square"
  | "portrait_4_3"
  | "portrait_16_9"
  | "landscape_4_3"
  | "landscape_16_9";

export function celebrationImage(prompt: string, size: ImageSize = "landscape_4_3") {
  return (
    IMAGE_MANIFEST[`${prompt}::${size}`] ??
    IMAGE_MANIFEST[`${prompt}::portrait_4_3`] ??
    "/images/ff3101fffe1faebf.webp"
  );
}

/* -----------------------------------------------------------------------------
   Navigation
----------------------------------------------------------------------------- */
export type NavLink = { label: string; href: string };

export const navLinks: NavLink[] = [
  { label: "Home", href: "/" },
  { label: "Explore Templates", href: "/templates" },
  { label: "Occasions", href: "/occasions" },
  { label: "How It Works", href: "/#how-it-works" },
  { label: "Pricing", href: "/pricing" },
  { label: "Blog", href: "/blog" },
];

/* -----------------------------------------------------------------------------
   Occasions
----------------------------------------------------------------------------- */
export type Occasion = {
  slug: string;
  title: string;
  blurb: string;
  image: string;
  /** Layout weight — featured cards span two columns on desktop. */
  featured?: boolean;
};

export const occasions: Occasion[] = [
  {
    slug: "weddings",
    title: "Weddings",
    blurb: "Announce your day, share every detail and gather your guests with grace.",
    image: celebrationImage(
      "a joyful African wedding celebration, bride and groom laughing surrounded by guests, elegant decor with soft candlelight",
      "portrait_4_3",
    ),
    featured: true,
  },
  {
    slug: "engagements",
    title: "Engagements",
    blurb: "Mark the moment you said yes.",
    image: celebrationImage(
      "a romantic engagement moment, couple holding hands with a ring, warm golden hour light",
      "portrait_4_3",
    ),
  },
  {
    slug: "traditional-ceremonies",
    title: "Traditional Ceremonies",
    blurb: "Honour heritage, culture and family.",
    image: celebrationImage(
      "a vibrant traditional African ceremony with colourful intricate attire, drums and joyful dancing",
      "portrait_4_3",
    ),
  },
  {
    slug: "birthdays",
    title: "Birthdays",
    blurb: "Celebrate another beautiful year.",
    image: celebrationImage(
      "a beautiful birthday table setting with pastel cake, candles and flowers, warm celebratory atmosphere",
      "portrait_4_3",
    ),
    featured: true,
  },
  {
    slug: "naming-ceremonies",
    title: "Naming Ceremonies",
    blurb: "Welcome a new name into the family.",
    image: celebrationImage(
      "a tender naming ceremony for a baby, family gathered in soft warm light, elegant draping and flowers",
      "portrait_4_3",
    ),
  },
  {
    slug: "baby-dedications",
    title: "Baby Dedications",
    blurb: "A gentle day of blessing.",
    image: celebrationImage(
      "a serene baby dedication gathering, soft neutral tones, family praying together gently",
      "portrait_4_3",
    ),
  },
  {
    slug: "graduations",
    title: "Graduations",
    blurb: "Celebrate the years of hard work.",
    image: celebrationImage(
      "a proud graduate in cap and gown smiling with family, campus backdrop, golden evening light",
      "portrait_4_3",
    ),
  },
  {
    slug: "academic-events",
    title: "Academic Events",
    blurb: "Matriculation, conferences, symposiums and institutional milestones.",
    image: celebrationImage(
      "a keynote lecture at an academic conference, professor speaking at a wooden lectern before a seated audience in a university auditorium, warm stage lighting, photorealistic photography, vertical composition",
      "portrait_4_3",
    ),
  },
  {
    slug: "student-events",
    title: "Student Events",
    blurb: "Award nights, association dinners, cultural nights and campus socials.",
    image: celebrationImage(
      "a lively campus cultural night celebration, students in colourful Nigerian attire dancing under warm string lights, joyful, photorealistic photography, vertical composition",
      "portrait_4_3",
    ),
  },
  {
    slug: "anniversaries",
    title: "Anniversaries",
    blurb: "A story that keeps growing.",
    image: celebrationImage(
      "an elegant anniversary celebration, an older couple toasting with champagne among soft florals",
      "portrait_4_3",
    ),
  },
  {
    slug: "corporate-events",
    title: "Corporate Events",
    blurb: "Present your brand at its best.",
    image: celebrationImage(
      "a refined corporate gala interior with elegant table settings and warm ambient lighting",
      "portrait_4_3",
    ),
    featured: true,
  },
  {
    slug: "conferences",
    title: "Conferences",
    blurb: "Bring every delegate into the room.",
    image: celebrationImage(
      "a modern conference hall with an attentive audience, warm stage lighting, elegant minimal decor",
      "portrait_4_3",
    ),
  },
  {
    slug: "award-ceremonies",
    title: "Award Ceremonies",
    blurb: "Give the moment its spotlight.",
    image: celebrationImage(
      "an elegant award ceremony stage with golden accents and a glowing spotlight, refined atmosphere",
      "portrait_4_3",
    ),
  },
  {
    slug: "family-reunions",
    title: "Family Reunions",
    blurb: "Gather the whole family again.",
    image: celebrationImage(
      "a large joyful family reunion outdoors, generations gathered together in warm afternoon light",
      "portrait_4_3",
    ),
  },
  {
    slug: "housewarmings",
    title: "Housewarmings",
    blurb: "Open the doors of a new home.",
    image: celebrationImage(
      "a tasteful housewarming gathering, guests mingling in a bright modern home with fresh flowers",
      "portrait_4_3",
    ),
  },
  {
    slug: "retirement-celebrations",
    title: "Retirement Celebrations",
    blurb: "Honour a lifetime of work.",
    image: celebrationImage(
      "a warm retirement celebration, colleagues applauding a smiling guest of honour with flowers",
      "portrait_4_3",
    ),
  },
  {
    slug: "religious-celebrations",
    title: "Religious Celebrations",
    blurb: "Gather your community in faith.",
    image: celebrationImage(
      "a peaceful religious celebration in a softly lit hall, community gathered with warm candlelight",
      "portrait_4_3",
    ),
  },
  {
    slug: "memorial-events",
    title: "Memorial Events",
    blurb: "Remember a life with love.",
    image: celebrationImage(
      "a peaceful memorial gathering with white flowers and soft candlelight, serene and respectful mood",
      "portrait_4_3",
    ),
  },
];

/* -----------------------------------------------------------------------------
   Templates
----------------------------------------------------------------------------- */
export type Template = {
  slug: string;
  name: string;
  style: string;
  occasion: string;
  description: string;
  image: string;
  /** Accent used for the small colour swatch on each card. */
  accent: string;
  /** Celebration types the design suits, when the card comes from the live catalogue. */
  categories?: OccasionCategorySlug[];
  /** Celebration choice ids the design was built for (see CELEBRATION_IDS). */
  occasions?: string[];
  /** Any-occasion designs that suit every celebration. */
  versatile?: boolean;
  /** Newly added to the collection. */
  isNew?: boolean;
  featured?: boolean;
  popular?: boolean;
  tier?: "classic" | "premium" | "luxury";
};

export const templates: Template[] = [
  {
    slug: "aurelia",
    name: "Aurelia",
    style: "Luxury Wedding",
    occasion: "Weddings",
    description:
      "A refined, editorial layout with gilded details, a cinematic hero and a full story of your day.",
    image: celebrationImage(
      "an elegant luxury wedding website preview, refined typography and minimal gilded design on a screen",
      "portrait_16_9",
    ),
    accent: "#c3a05b",
  },
  {
    slug: "lumen",
    name: "Lumen",
    style: "Minimalist",
    occasion: "All occasions",
    description:
      "Quiet, spacious and modern. Soft type and generous whitespace let your photographs speak.",
    image: celebrationImage(
      "a minimalist celebration website design preview, soft neutral tones and clean generous whitespace",
      "portrait_16_9",
    ),
    accent: "#cbb18a",
  },
  {
    slug: "adaeze",
    name: "Adaeze",
    style: "Traditional African",
    occasion: "Traditional ceremonies",
    description:
      "Celebrate culture in rich colour — bold Ankara-inspired accents and warm, festive layouts.",
    image: celebrationImage(
      "a traditional African celebration invitation design preview, vibrant colourful patterns and elegant layout",
      "portrait_16_9",
    ),
    accent: "#b96a4a",
  },
  {
    slug: "rosalie",
    name: "Rosalie",
    style: "Romantic Floral",
    occasion: "Weddings · Engagements",
    description:
      "Romantic florals, blush tones and graceful script for a tender, intimate celebration.",
    image: celebrationImage(
      "a romantic floral celebration website preview with blush pink roses and soft script typography",
      "portrait_16_9",
    ),
    accent: "#d9a79c",
  },
  {
    slug: "fete",
    name: "Fête",
    style: "Modern Birthday",
    occasion: "Birthdays",
    description:
      "Playful and bright with bold colour blocks, an invitation RSVP and a lively photo gallery.",
    image: celebrationImage(
      "a modern birthday celebration website preview, playful bright colours and clean contemporary layout",
      "portrait_16_9",
    ),
    accent: "#e0a13c",
  },
  {
    slug: "laurel",
    name: "Laurel",
    style: "Elegant Graduation",
    occasion: "Graduations",
    description:
      "Classic and proud, with room for your achievements, a timeline and messages from loved ones.",
    image: celebrationImage(
      "an elegant graduation celebration website preview, classic academic styling with deep tones and gold",
      "portrait_16_9",
    ),
    accent: "#3f5d55",
  },
  {
    slug: "meridian",
    name: "Meridian",
    style: "Luxury Corporate",
    occasion: "Corporate events",
    description:
      "Polished and structured. Agendas, speaker profiles and registration built for professional events.",
    image: celebrationImage(
      "a luxury corporate event website preview, structured sleek layout with dark elegant styling",
      "portrait_16_9",
    ),
    accent: "#26221c",
  },
  {
    slug: "heirloom",
    name: "Heirloom",
    style: "Classic & Vintage",
    occasion: "Anniversaries · Memorials",
    description:
      "Timeless serifs, aged paper textures and a keepsake feel for stories worth preserving.",
    image: celebrationImage(
      "a classic vintage celebration website preview, aged paper texture and timeless serif typography",
      "portrait_16_9",
    ),
    accent: "#8a6a3b",
  },
  {
    slug: "monarch",
    name: "Monarch",
    style: "Royal",
    occasion: "Weddings · Anniversaries",
    description:
      "Regal burgundy and gold, symmetrical crest motifs and ornate borders for once-in-a-lifetime occasions.",
    image: celebrationImage(
      "a royal regal celebration website preview with deep burgundy and gold ornate details, majestic aesthetic",
      "portrait_16_9",
    ),
    accent: "#6b2338",
  },
  {
    slug: "verve",
    name: "Verve",
    style: "Contemporary",
    occasion: "All occasions",
    description:
      "Bold editorial type, overlapping photography and confident indigo and coral accents for a modern celebration.",
    image: celebrationImage(
      "a bold contemporary editorial celebration website preview, oversized typography with indigo and coral accents",
      "portrait_16_9",
    ),
    accent: "#3b4bdc",
  },
  {
    slug: "soleil",
    name: "Soleil",
    style: "Golden Hour",
    occasion: "Weddings · Birthdays",
    description:
      "Sun-warmed amber and cream with a slow-turning sunburst, arched photography and editorial type for celebrations that glow.",
    image: celebrationImage(
      "a golden hour celebration website preview, warm amber sunburst rays and cream editorial typography",
      "portrait_16_9",
    ),
    accent: "#d98e32",
  },
  {
    slug: "zuri",
    name: "Zuri",
    style: "Bold Contemporary",
    occasion: "Birthdays · Celebrations",
    description:
      "Confident magenta and tangerine, oversized type, floating sticker shapes and a playful photo stack for loud, joyful celebrations.",
    image: celebrationImage(
      "a bold contemporary celebration website preview, magenta and tangerine colour blocks with oversized playful typography",
      "portrait_16_9",
    ),
    accent: "#b83280",
  },
  {
    slug: "nocturne",
    name: "Nocturne",
    style: "Cinematic Noir",
    occasion: "Weddings · Anniversaries",
    description:
      "A cinematic, after-dark experience — slow-drifting photography, champagne-gold shimmer and floating light for a truly luxurious celebration.",
    image: celebrationImage(
      "a cinematic noir luxury wedding website preview, dark charcoal with champagne gold shimmer and dramatic serif typography",
      "portrait_16_9",
    ),
    accent: "#d4af6a",
  },
  {
    slug: "celeste",
    name: "Celeste",
    style: "Celestial Luxury",
    occasion: "Weddings · Engagements",
    description:
      "A midnight sky of twinkling stars, a crescent-arched portrait and graceful script — a dreamlike celebration written in the stars.",
    image: celebrationImage(
      "a celestial luxury wedding website preview, midnight navy starfield with gold crescent arch and elegant script typography",
      "portrait_16_9",
    ),
    accent: "#e8c877",
  },
];

/* -----------------------------------------------------------------------------
   How it works
----------------------------------------------------------------------------- */
export type Step = { number: string; title: string; description: string; icon: string };

export const steps: Step[] = [
  {
    number: "01",
    title: "Choose Your Occasion",
    description:
      "Select the celebration you are planning — a wedding, a birthday, a naming ceremony and more.",
    icon: "sparkle",
  },
  {
    number: "02",
    title: "Choose Your Design",
    description:
      "Explore beautiful templates crafted by designers and choose the one that feels right.",
    icon: "layout",
  },
  {
    number: "03",
    title: "Personalise Your Website",
    description:
      "Add your photographs, names, dates, venues, schedules and every detail that makes it yours.",
    icon: "palette",
  },
  {
    number: "04",
    title: "Share Your Link",
    description:
      "Publish your website and share one beautiful link with friends, family and guests.",
    icon: "link",
  },
];

/* -----------------------------------------------------------------------------
   Benefits
----------------------------------------------------------------------------- */
export type Benefit = { title: string; description: string; icon: string };

export const benefits: Benefit[] = [
  {
    title: "Beautiful personalised websites",
    description: "Every celebration gets a site as considered as the day itself.",
    icon: "sparkle",
  },
  {
    title: "Easy website customisation",
    description: "Change your photos, words and colours in minutes — no code, ever.",
    icon: "palette",
  },
  {
    title: "Multiple event schedules",
    description: "Ceremony, reception, dinner — every part of the day, neatly organised.",
    icon: "calendar",
  },
  {
    title: "Unique shareable links",
    description: "One elegant link for everyone, ready for WhatsApp, chat or print.",
    icon: "link",
  },
  {
    title: "Interactive guest invitations",
    description: "Guests reply, confirm attendance and share their messages with you.",
    icon: "mail",
  },
  {
    title: "Photo and video galleries",
    description: "Collect and display the moments your guests capture on the day.",
    icon: "camera",
  },
  {
    title: "Downloadable memories",
    description: "Keep the photographs and messages forever, in one place.",
    icon: "download",
  },
  {
    title: "Mobile-friendly websites",
    description: "Every celebration site looks perfect on the phone in your pocket.",
    icon: "phone",
  },
  {
    title: "Long-term memory preservation",
    description: "Your page stays online, a quiet place to return to for years to come.",
    icon: "infinity",
  },
];

/* -----------------------------------------------------------------------------
   Published website previews
----------------------------------------------------------------------------- */
export type Preview = {
  title: string;
  occasion: string;
  description: string;
  image: string;
  url: string;
  accent: string;
};

export const previews: Preview[] = [
  {
    title: "Amara & Tunde",
    occasion: "Luxury Wedding",
    description:
      "A cinematic wedding website with the full story, schedule, travel notes and a live guest gallery.",
    image: celebrationImage(
      "a luxury wedding couple portrait, elegant attire and beautiful decor, editorial photography",
      "portrait_4_3",
    ),
    url: "amara-and-tunde",
    accent: "#c3a05b",
  },
  {
    title: "Zara turns 30",
    occasion: "Birthday Celebration",
    description:
      "A bright, joyful birthday page with the party invitation, photo wall and birthday wishes from friends.",
    image: celebrationImage(
      "a joyful birthday celebration scene with balloons, pastel decor and a happy woman smiling",
      "portrait_4_3",
    ),
    url: "zara-turns-30",
    accent: "#e0a13c",
  },
  {
    title: "Class of 2026",
    occasion: "Graduation",
    description:
      "A proud graduation page with the ceremony details, a memory timeline and messages of congratulations.",
    image: celebrationImage(
      "a triumphant graduation moment with cap thrown in the air, campus setting, warm light",
      "portrait_4_3",
    ),
    url: "class-of-2026",
    accent: "#3f5d55",
  },
  {
    title: "Baby Ayomide",
    occasion: "Naming Ceremony",
    description:
      "A tender naming ceremony website with the invitation, family blessing notes and first photographs.",
    image: celebrationImage(
      "a gentle baby naming ceremony scene, soft neutral tones with delicate flowers and warm light",
      "portrait_4_3",
    ),
    url: "baby-ayomide",
    accent: "#d9a79c",
  },
];


/* -----------------------------------------------------------------------------
   FAQ
----------------------------------------------------------------------------- */
export type Faq = { question: string; answer: string };

export const faqs: Faq[] = [
  {
    question: "What kinds of celebrations can I create a website for?",
    answer:
      "Almost anything worth gathering for — weddings, engagements, traditional ceremonies, birthdays, naming ceremonies, baby dedications, graduations, anniversaries, corporate events and more.",
  },
  {
    question: "Do I need any technical skill?",
    answer:
      "None at all. You choose a design, add your photographs and details, and publish. If you can write a message on your phone, you can build your website.",
  },
  {
    question: "How do guests receive my website?",
    answer:
      "Every celebration comes with a unique and elegant link. Share it on WhatsApp, by email, or print it on your invitation — guests simply tap and it opens beautifully on their phone.",
  },
  {
    question: "Can guests reply or send their wishes?",
    answer:
      "Yes. On applicable packages, guests can confirm their attendance, respond to your invitations and leave messages and photographs for you to keep.",
  },
  {
    question: "Will my website stay online after the event?",
    answer:
      "Your celebration stays online for the period included in your package, with longer and lifetime options available. It becomes a lasting place to return to.",
  },
  {
    question: "How much does it cost?",
    answer:
      "Our current packages and their prices are always shown on the Pricing page — every package is a one-time payment with a set hosting period, storage allowance and feature set. Create a website and pay securely with Paystack when you are ready to publish.",
  },
];

/* -----------------------------------------------------------------------------
   Footer
----------------------------------------------------------------------------- */
export const footerColumns: { title: string; links: NavLink[] }[] = [
  {
    title: "Platform",
    links: [
      { label: "Explore Templates", href: "/templates" },
      { label: "Occasions", href: "/occasions" },
      { label: "How It Works", href: "/#how-it-works" },
      { label: "Pricing", href: "/pricing" },
      { label: "Create Your Website", href: "/create" },
    ],
  },
  {
    title: "Occasions",
    links: [
      { label: "Weddings", href: "/occasions#weddings" },
      { label: "Birthdays", href: "/occasions#birthdays" },
      { label: "Naming Ceremonies", href: "/occasions#naming-ceremonies" },
      { label: "Graduations", href: "/occasions#graduations" },
      { label: "Academic Events", href: "/occasions#academic-events" },
      { label: "Student Events", href: "/occasions#student-events" },
      { label: "Corporate Events", href: "/occasions#corporate-events" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Blog & Guides", href: "/blog" },
      { label: "Wedding Websites", href: "/wedding-website" },
      { label: "Birthday Websites", href: "/birthday-website" },
      { label: "Naming Ceremony Websites", href: "/naming-ceremony-website" },
      { label: "Graduation Websites", href: "/graduation-website" },
      { label: "Event Photo Sharing", href: "/event-photo-sharing" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "Login", href: "/login" },
      { label: "Create Your Website", href: "/create" },
      { label: "Contact", href: "mailto:celebora01@gmail.com" },
      { label: "FAQ", href: "/#faq" },
      { label: "Terms & Conditions", href: "/terms" },
      { label: "Privacy Policy", href: "/privacy" },
    ],
  },
];
