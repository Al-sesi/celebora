import type { Metadata } from "next";
import { DEFAULT_SEO_CONFIG, DEFAULT_SITE_TITLE, type SeoConfig } from "@/lib/seo-config";
import { siteConfig } from "@/lib/site";

const ORG_ID = `${siteConfig.url}/#organization`;
const WEBSITE_ID = `${siteConfig.url}/#website`;

export function absoluteUrl(path: string, base: string = siteConfig.url): string {
  if (/^https?:\/\//i.test(path)) return path;
  const cleanBase = base.replace(/\/+$/, "");
  return `${cleanBase}${path.startsWith("/") ? path : `/${path}`}`;
}

export function resolveShareImage(image: string | undefined, config: SeoConfig): string {
  const candidate = (image || "").trim() || config.defaultOgImage || DEFAULT_SEO_CONFIG.defaultOgImage;
  return absoluteUrl(candidate);
}

export type SeoMetadataInput = {
  title: string | { absolute: string };
  description: string;
  /** Site-relative path such as "/pricing". Absolute URLs are kept as-is. */
  path: string;
  image?: string;
  imageAlt?: string;
  type?: "website" | "article";
  noindex?: boolean;
  keywords?: string[];
  publishedTime?: string;
  modifiedTime?: string;
  authors?: string[];
};

/** Consistent metadata (canonical, Open Graph, Twitter/X) for every public page. */
export function seoMetadata(input: SeoMetadataInput, config: SeoConfig): Metadata {
  const url = absoluteUrl(input.path);
  const shareImage = resolveShareImage(input.image, config);
  const siteName = config.organisationName || siteConfig.name;
  const plainTitle = typeof input.title === "string" ? input.title : input.title.absolute;
  const image = {
    url: shareImage,
    width: 1200,
    height: 630,
    alt: input.imageAlt || plainTitle,
  };

  const base: Metadata = {
    title: input.title,
    description: input.description,
    alternates: { canonical: url },
    robots: input.noindex ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: {
      type: "website",
      siteName,
      title: plainTitle,
      description: input.description,
      url,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title: plainTitle,
      description: input.description,
      images: [shareImage],
    },
  };
  if (input.keywords && input.keywords.length > 0) base.keywords = input.keywords;

  if (input.type === "article") {
    const articleOg: Metadata["openGraph"] = {
      type: "article",
      siteName,
      title: plainTitle,
      description: input.description,
      url,
      images: [image],
      ...(input.publishedTime ? { publishedTime: input.publishedTime } : {}),
      ...(input.modifiedTime ? { modifiedTime: input.modifiedTime } : {}),
      ...(input.authors && input.authors.length > 0 ? { authors: input.authors } : {}),
    };
    base.openGraph = articleOg;
  }
  return base;
}

/** JSON.stringify with `<` escaped so embedded content can never close the script tag. */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function organisationId(): string {
  return ORG_ID;
}

export function websiteId(): string {
  return WEBSITE_ID;
}

export function organizationJsonLd(config: SeoConfig) {
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORG_ID,
    name: config.organisationName || siteConfig.name,
    url: siteConfig.url,
    description: config.organisationDescription,
    email: config.organisationEmail || siteConfig.email,
    logo: absoluteUrl(config.organisationLogo || "/icon.svg"),
  };
  if (config.socialProfiles.length > 0) data.sameAs = [...config.socialProfiles];
  return data;
}

export function websiteJsonLd(config: SeoConfig) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: config.organisationName || siteConfig.name,
    url: siteConfig.url,
    description: config.homepageDescription || config.organisationDescription,
    inLanguage: "en",
    publisher: { "@id": ORG_ID },
  };
}

export function softwareApplicationJsonLd(config: SeoConfig) {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: config.organisationName || siteConfig.name,
    url: siteConfig.url,
    description:
      "A celebration website builder for creating personalised websites for weddings, birthdays, naming ceremonies, graduations and other events — with online invitations, RSVP, event schedules and shared photo galleries.",
    applicationCategory: "LifestyleApplication",
    operatingSystem: "Web",
    featureList: [
      "Personalised celebration website templates",
      "Online invitations shared with one link",
      "RSVP collection and guest messages",
      "Multiple event schedules and venue details",
      "Photo and video galleries with guest uploads",
      "QR codes and shareable website links",
      "Password-protected websites and private galleries",
    ],
    publisher: { "@id": ORG_ID },
  };
}

export type Crumb = { name: string; path: string };

export function breadcrumbJsonLd(crumbs: Crumb[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: absoluteUrl(crumb.path),
    })),
  };
}

export function faqJsonLd(faqs: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  };
}

export type ArticleJsonLdInput = {
  title: string;
  description: string;
  path: string;
  image?: string;
  datePublished: string;
  dateModified: string;
  authorName: string;
  authorRole?: string;
  section?: string;
};

export function articleJsonLd(input: ArticleJsonLdInput, config: SeoConfig) {
  const url = absoluteUrl(input.path);
  const orgName = config.organisationName || siteConfig.name;
  const author: Record<string, unknown> = { "@type": "Person", name: input.authorName || orgName };
  if (input.authorRole) author.jobTitle = input.authorRole;
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: input.title,
    description: input.description,
    ...(input.image ? { image: [resolveShareImage(input.image, config)] } : {}),
    datePublished: input.datePublished,
    dateModified: input.dateModified,
    author,
    publisher: {
      "@type": "Organization",
      "@id": ORG_ID,
      name: orgName,
      logo: { "@type": "ImageObject", url: absoluteUrl(config.organisationLogo || "/icon.svg") },
    },
    ...(input.section ? { articleSection: input.section } : {}),
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    url,
  };
}

/** Parses "YYYY-MM-DD" (or an ISO timestamp) content date into a schema.org-friendly value. */
export function parseEventDate(value: string | null | undefined, time?: string | null): string | null {
  const raw = (value ?? "").trim();
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(raw);
  if (!match) return null;
  const day = match[1];
  const check = new Date(`${day}T00:00:00Z`);
  if (Number.isNaN(check.getTime()) || check.toISOString().slice(0, 10) !== day) return null;
  const clock = (time ?? "").trim();
  const timeMatch = /^(\d{2}):(\d{2})/.exec(clock);
  if (timeMatch && Number(timeMatch[1]) <= 23 && Number(timeMatch[2]) <= 59) {
    return `${day}T${timeMatch[1]}:${timeMatch[2]}:00`;
  }
  return day;
}

export type EventJsonLdInput = {
  name: string;
  description: string;
  path: string;
  startDate: string;
  image?: string;
  venueName?: string;
  address?: string;
  location?: string;
  hostName?: string;
  eventType?: string;
};

/** Structured data for a genuine, public celebration website event. */
export function eventJsonLd(input: EventJsonLdInput, config: SeoConfig) {
  const url = absoluteUrl(input.path);
  const placeName = (input.venueName || input.location || "").trim();
  const placeAddress = (input.address || input.location || "").trim();
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: input.name,
    description: input.description,
    startDate: input.startDate,
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    url,
    ...(input.image ? { image: [resolveShareImage(input.image, config)] } : {}),
    ...(input.eventType ? { keywords: input.eventType } : {}),
    organizer: input.hostName
      ? { "@type": "Person", name: input.hostName }
      : { "@type": "Organization", "@id": ORG_ID, name: config.organisationName || siteConfig.name, url: siteConfig.url },
  };
  if (placeName || placeAddress) {
    data.location = {
      "@type": "Place",
      ...(placeName ? { name: placeName } : {}),
      ...(placeAddress ? { address: placeAddress } : {}),
    };
  }
  return data;
}

export function defaultSiteTitle(): string {
  return DEFAULT_SITE_TITLE;
}

/** Metadata input for an SEO landing page, applying any admin override from the SEO settings. */
export function landingMetadataInput(
  landing: { slug: string; metaTitle: string; metaDescription: string; image: string; imageAlt: string },
  config: SeoConfig,
): SeoMetadataInput {
  const override = config.landingOverrides[landing.slug];
  return {
    title: override?.title || landing.metaTitle,
    description: override?.description || landing.metaDescription,
    path: `/${landing.slug}`,
    image: landing.image,
    imageAlt: landing.imageAlt,
  };
}
