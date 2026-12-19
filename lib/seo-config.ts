import type { MetadataRoute } from "next";

export const SEO_SETTINGS_KEY = "seo";
export const DEFAULT_SITE_TITLE = "Celebora — Your Special Moments Deserve a Beautiful Place";
export const DEFAULT_HOMEPAGE_DESCRIPTION =
  "Build a beautiful celebration website for your wedding, birthday, naming ceremony or graduation. Share one link for invitations, RSVP and guest photos.";
export const DEFAULT_OG_IMAGE = "/og/celebora-og.jpg";

export type LandingOverride = { title: string; description: string };

export type SeoConfig = {
  homepageTitle: string;
  homepageDescription: string;
  defaultOgImage: string;
  organisationName: string;
  organisationEmail: string;
  organisationDescription: string;
  organisationLogo: string;
  socialProfiles: string[];
  googleSiteVerification: string;
  bingSiteVerification: string;
  /** Global switch: include owner-permitted published celebration sites in search. */
  allowCelebrationIndexing: boolean;
  /** Master switch for traditional search engine crawlers. */
  allowSearchCrawlers: boolean;
  /** AI search and answer engines (OAI-SearchBot, PerplexityBot, Claude-SearchBot…). */
  allowAiSearchCrawlers: boolean;
  /** Model-training crawlers (GPTBot, Google-Extended, CCBot). Off by default. */
  allowModelTrainingCrawlers: boolean;
  landingOverrides: Record<string, LandingOverride>;
};

export const DEFAULT_SEO_CONFIG: SeoConfig = {
  homepageTitle: "",
  homepageDescription: "",
  defaultOgImage: DEFAULT_OG_IMAGE,
  organisationName: "Celebora",
  organisationEmail: "celebora01@gmail.com",
  organisationDescription:
    "Celebora is a celebration website builder for weddings, birthdays, naming ceremonies, graduations, corporate events and more. Build a personalised website, share one link and collect the memories.",
  organisationLogo: "/icon.svg",
  socialProfiles: [],
  googleSiteVerification: "",
  bingSiteVerification: "",
  allowCelebrationIndexing: true,
  allowSearchCrawlers: true,
  allowAiSearchCrawlers: true,
  allowModelTrainingCrawlers: false,
  landingOverrides: {},
};

export const AI_SEARCH_CRAWLERS = [
  "OAI-SearchBot",
  "ChatGPT-User",
  "PerplexityBot",
  "Perplexity-User",
  "Claude-SearchBot",
  "Claude-User",
  "DuckAssistBot",
];

export const MODEL_TRAINING_CRAWLERS = ["GPTBot", "Google-Extended", "CCBot"];

/** Paths that must never be crawled. Always emitted, regardless of admin settings. */
export const PRIVATE_ROBOT_PATHS = [
  "/admin",
  "/dashboard",
  "/create",
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/payment",
  "/auth/",
  "/api/",
];

/** Static marketing pages that are always listed in the sitemap. */
export const STATIC_SITEMAP_PATHS = ["/", "/templates", "/occasions", "/pricing", "/blog", "/terms", "/privacy"];

function text(value: unknown, fallback: string, max: number): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, max) : fallback;
}

function optionalText(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

/** Accepts absolute http(s) URLs only. */
export function safeHttpUrl(value: unknown): string {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 300) return "";
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "https:" && url.protocol !== "http:") return "";
    return url.toString();
  } catch {
    return "";
  }
}

/** Accepts a site-relative asset path ("/images/…") or an absolute http(s) URL. */
export function safeImageRef(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim().slice(0, 300);
  if (!trimmed) return fallback;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return /^\/[a-zA-Z0-9/_\-.]+$/.test(trimmed) ? trimmed : fallback;
  }
  return safeHttpUrl(trimmed) || fallback;
}

function readBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function readOverrides(value: unknown): Record<string, LandingOverride> {
  const out: Record<string, LandingOverride> = {};
  if (!value || typeof value !== "object") return out;
  for (const [slug, entry] of Object.entries(value as Record<string, unknown>)) {
    if (!/^[a-z0-9-]{2,60}$/.test(slug) || !entry || typeof entry !== "object") continue;
    const raw = entry as { title?: unknown; description?: unknown };
    const title = optionalText(raw.title, 70);
    const description = optionalText(raw.description, 180);
    if (title || description) out[slug] = { title, description };
  }
  return out;
}

export function readSeoConfig(raw: unknown): SeoConfig {
  const base = DEFAULT_SEO_CONFIG;
  if (!raw || typeof raw !== "object") return { ...base, socialProfiles: [], landingOverrides: {} };
  const input = raw as Partial<Record<keyof SeoConfig, unknown>>;
  const profiles = Array.isArray(input.socialProfiles)
    ? Array.from(new Set(input.socialProfiles.map((item) => safeHttpUrl(item)).filter(Boolean))).slice(0, 8)
    : base.socialProfiles;
  return {
    homepageTitle: optionalText(input.homepageTitle, 70),
    homepageDescription: optionalText(input.homepageDescription, 180),
    defaultOgImage: safeImageRef(input.defaultOgImage, base.defaultOgImage),
    organisationName: text(input.organisationName, base.organisationName, 80),
    organisationEmail: text(input.organisationEmail, base.organisationEmail, 120),
    organisationDescription: text(input.organisationDescription, base.organisationDescription, 300),
    organisationLogo: safeImageRef(input.organisationLogo, base.organisationLogo),
    socialProfiles: profiles,
    googleSiteVerification: optionalText(input.googleSiteVerification, 120),
    bingSiteVerification: optionalText(input.bingSiteVerification, 120),
    allowCelebrationIndexing: readBoolean(input.allowCelebrationIndexing, base.allowCelebrationIndexing),
    allowSearchCrawlers: readBoolean(input.allowSearchCrawlers, base.allowSearchCrawlers),
    allowAiSearchCrawlers: readBoolean(input.allowAiSearchCrawlers, base.allowAiSearchCrawlers),
    allowModelTrainingCrawlers: readBoolean(input.allowModelTrainingCrawlers, base.allowModelTrainingCrawlers),
    landingOverrides: readOverrides(input.landingOverrides),
  };
}

type RobotsRule = {
  userAgent: string | string[];
  allow?: string | string[];
  disallow?: string | string[];
};

/**
 * Builds the robots.txt policy. Private paths and auth flows are always
 * disallowed and can never be opened up from admin settings. Search visibility
 * and model-training permission are separate switches.
 */
export function robotsPolicy(config: SeoConfig, baseUrl: string): MetadataRoute.Robots {
  const base = baseUrl.replace(/\/+$/, "");
  const sitemap = `${base}/sitemap.xml`;
  const privatePaths = [...PRIVATE_ROBOT_PATHS];
  const allowAll: RobotsRule = { userAgent: "*", allow: "/", disallow: privatePaths };
  const blockAll = (userAgent: string | string[]): RobotsRule => ({ userAgent, disallow: "/" });
  const allowCrawlers = (userAgent: string | string[]): RobotsRule => ({
    userAgent,
    allow: "/",
    disallow: privatePaths,
  });

  let rules: RobotsRule[];
  if (!config.allowSearchCrawlers) {
    rules = [blockAll("*"), blockAll([...AI_SEARCH_CRAWLERS]), blockAll([...MODEL_TRAINING_CRAWLERS])];
  } else {
    rules = [
      allowAll,
      config.allowAiSearchCrawlers ? allowCrawlers([...AI_SEARCH_CRAWLERS]) : blockAll([...AI_SEARCH_CRAWLERS]),
      config.allowModelTrainingCrawlers
        ? allowCrawlers([...MODEL_TRAINING_CRAWLERS])
        : blockAll([...MODEL_TRAINING_CRAWLERS]),
    ];
  }

  return {
    rules: rules as MetadataRoute.Robots["rules"],
    sitemap,
    host: base,
  };
}

export type SiteIndexingState = "indexable" | "password" | "opted-out" | "disabled";

/** Whether a published celebration website may appear in search results and sitemaps. */
export function siteIndexingState(settings: unknown, config: SeoConfig): SiteIndexingState {
  const privacy =
    settings && typeof settings === "object"
      ? ((settings as { privacy?: unknown }).privacy as { siteAccess?: unknown; searchIndexing?: unknown } | undefined)
      : undefined;
  if (!config.allowSearchCrawlers || !config.allowCelebrationIndexing) return "disabled";
  if (privacy?.siteAccess === "password") return "password";
  if (privacy?.searchIndexing === false) return "opted-out";
  return "indexable";
}

export function isPublishedSiteIndexable(settings: unknown, config: SeoConfig): boolean {
  return siteIndexingState(settings, config) === "indexable";
}
