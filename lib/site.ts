/* =============================================================================
   SITE CONFIGURATION & CONTENT
   -----------------------------------------------------------------------------
   Everything that drives the marketing site lives here so it can be edited in
   one place. The `siteConfig` object (name, url, contact) and the pricing block
   are intentionally easy to swap once real values are available — no prices are
   hardcoded in the UI components.
   ============================================================================= */

export const siteConfig = {
  name: "Celebra",
  tagline: "Your special moments deserve a beautiful place.",
  description:
    "Celebra is a premium platform for building beautiful personalised websites for life's celebrations — weddings, birthdays, naming ceremonies, graduations and more. Share one elegant link with everyone you love.",
  url: "https://celebra.example.com",
  email: "hello@celebra.example.com",
  phone: "+000 000 0000",
  location: "Lagos · London · Everywhere",
} as const;

/* -----------------------------------------------------------------------------
   Imagery
   A single helper keeps every remote photo consistently composed and
   optimised for the layout it appears in.
----------------------------------------------------------------------------- */
export type ImageSize =
  | "square_hd"
  | "square"
  | "portrait_4_3"
  | "portrait_16_9"
  | "landscape_4_3"
  | "landscape_16_9";

export function celebrationImage(prompt: string, size: ImageSize = "landscape_4_3") {
  const styled = `${prompt}, professional editorial photography, natural soft light, warm elegant colour grading, shallow depth of field, high detail`;
  return `https://coresg-normal.trae.ai/api/ide/v1/text_to_image?prompt=${encodeURIComponent(
    styled,
  )}&image_size=${size}`;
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
   Pricing
   Prices are intentionally `null` so they can be configured later without
   touching any component. `priceLabel` renders a graceful placeholder.
----------------------------------------------------------------------------- */
export type PricingPlan = {
  slug: string;
  name: string;
  tagline: string;
  price: number | null;
  currency: string;
  priceLabel: string;
  billingNote: string;
  features: string[];
  highlighted: boolean;
  cta: { label: string; href: string };
};

export const pricingPlans: PricingPlan[] = [
  {
    slug: "classic",
    name: "Classic",
    tagline: "Everything you need for a beautiful celebration page.",
    price: null,
    currency: "USD",
    priceLabel: "Pricing coming soon",
    billingNote: "One-time payment",
    features: [
      "One beautifully designed celebration website",
      "Your story, photos and event details",
      "Single event schedule",
      "Unique shareable link",
      "Mobile-friendly design",
      "Online for 12 months",
    ],
    highlighted: false,
    cta: { label: "Create Your Website", href: "/create?plan=classic" },
  },
  {
    slug: "premium",
    name: "Premium",
    tagline: "For celebrations with more to share.",
    price: null,
    currency: "USD",
    priceLabel: "Pricing coming soon",
    billingNote: "One-time payment",
    features: [
      "Everything in Classic",
      "Multiple event schedules",
      "Interactive guest invitations and RSVPs",
      "Photo and video galleries",
      "Guest messages and wishes",
      "Downloadable memories",
      "Online for 24 months",
    ],
    highlighted: true,
    cta: { label: "Create Your Website", href: "/create?plan=premium" },
  },
  {
    slug: "luxury",
    name: "Luxury",
    tagline: "The full, bespoke celebration experience.",
    price: null,
    currency: "USD",
    priceLabel: "Pricing coming soon",
    billingNote: "Bespoke",
    features: [
      "Everything in Premium",
      "Bespoke design and custom domain",
      "Dedicated design support",
      "Live streaming and guest uploads",
      "Printed invitation integration",
      "Priority assistance throughout",
      "Lifetime memory preservation",
    ],
    highlighted: false,
    cta: { label: "Talk to Us", href: "/create?plan=luxury" },
  },
];

export const pricingNote =
  "Final pricing will be announced soon. These packages show what each experience includes — the structure is ready to be configured.";

/* -----------------------------------------------------------------------------
   Testimonials — CLEARLY MARKED PLACEHOLDER CONTENT
   `isPlaceholder` renders a visible "Sample" badge. Replace with genuine
   customer stories before launch.
----------------------------------------------------------------------------- */
export type Testimonial = {
  quote: string;
  name: string;
  role: string;
  initials: string;
  isPlaceholder: boolean;
};

export const testimonials: Testimonial[] = [
  {
    quote:
      "This is a sample testimonial placeholder. Replace it with a genuine story from a real customer once the platform is live.",
    name: "Placeholder Name",
    role: "Wedding · Placeholder City",
    initials: "PN",
    isPlaceholder: true,
  },
  {
    quote:
      "This is a sample testimonial placeholder. Replace it with a genuine story from a real customer once the platform is live.",
    name: "Placeholder Name",
    role: "Birthday · Placeholder City",
    initials: "PN",
    isPlaceholder: true,
  },
  {
    quote:
      "This is a sample testimonial placeholder. Replace it with a genuine story from a real customer once the platform is live.",
    name: "Placeholder Name",
    role: "Naming Ceremony · Placeholder City",
    initials: "PN",
    isPlaceholder: true,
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
      "Pricing is being finalised and will be announced soon. Three experiences will be offered — Classic, Premium and Luxury — so there is a beautiful option for every celebration.",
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
      { label: "Corporate Events", href: "/occasions#corporate-events" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "Login", href: "/login" },
      { label: "Create Your Website", href: "/create" },
      { label: "Contact", href: "/create#contact" },
      { label: "FAQ", href: "/#faq" },
    ],
  },
];

export const socialLinks: { label: string; href: string; icon: string }[] = [
  { label: "Instagram", href: "#", icon: "instagram" },
  { label: "Facebook", href: "#", icon: "facebook" },
  { label: "TikTok", href: "#", icon: "tiktok" },
  { label: "X", href: "#", icon: "x" },
];
