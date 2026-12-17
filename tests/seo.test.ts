import { describe, expect, it } from "vitest";
import {
  AI_SEARCH_CRAWLERS,
  DEFAULT_OG_IMAGE,
  DEFAULT_SEO_CONFIG,
  MODEL_TRAINING_CRAWLERS,
  PRIVATE_ROBOT_PATHS,
  readSeoConfig,
  robotsPolicy,
  safeHttpUrl,
  safeImageRef,
  siteIndexingState,
  isPublishedSiteIndexable,
  type SeoConfig,
} from "@/lib/seo-config";
import {
  absoluteUrl,
  articleJsonLd,
  breadcrumbJsonLd,
  eventJsonLd,
  faqJsonLd,
  landingMetadataInput,
  organizationJsonLd,
  parseEventDate,
  resolveShareImage,
  seoMetadata,
  serializeJsonLd,
  softwareApplicationJsonLd,
  websiteJsonLd,
} from "@/lib/seo";
import { siteConfig } from "@/lib/site";

const BASE = "https://celebora.com.ng";

function config(overrides: Partial<SeoConfig> = {}): SeoConfig {
  return { ...DEFAULT_SEO_CONFIG, socialProfiles: [], landingOverrides: {}, ...overrides };
}

type Rule = { userAgent: string | string[]; allow?: string | string[]; disallow?: string | string[] };

function rulesOf(policy: ReturnType<typeof robotsPolicy>): Rule[] {
  return (Array.isArray(policy.rules) ? policy.rules : [policy.rules]) as Rule[];
}

function agents(rule: Rule): string[] {
  return Array.isArray(rule.userAgent) ? rule.userAgent : [rule.userAgent];
}

describe("readSeoConfig", () => {
  it("returns defaults for missing or non-object input", () => {
    const parsed = readSeoConfig(null);
    expect(parsed.organisationName).toBe("Celebora");
    expect(parsed.defaultOgImage).toBe(DEFAULT_OG_IMAGE);
    expect(parsed.allowSearchCrawlers).toBe(true);
    expect(parsed.allowAiSearchCrawlers).toBe(true);
    expect(parsed.allowModelTrainingCrawlers).toBe(false);
    expect(parsed.allowCelebrationIndexing).toBe(true);
    expect(parsed.socialProfiles).toEqual([]);
    expect(parsed.landingOverrides).toEqual({});
  });

  it("trims and caps editable strings", () => {
    const parsed = readSeoConfig({
      homepageTitle: `  ${"T".repeat(120)}  `,
      homepageDescription: `  ${"D".repeat(400)}  `,
      organisationName: "   ",
      organisationEmail: "x".repeat(200),
      googleSiteVerification: "g".repeat(200),
      bingSiteVerification: "b".repeat(200),
    });
    expect(parsed.homepageTitle).toHaveLength(70);
    expect(parsed.homepageDescription).toHaveLength(180);
    expect(parsed.organisationName).toBe("Celebora");
    expect(parsed.organisationEmail).toHaveLength(120);
    expect(parsed.googleSiteVerification).toHaveLength(120);
    expect(parsed.bingSiteVerification).toHaveLength(120);
  });

  it("keeps only valid, deduplicated http(s) social profiles (max 8)", () => {
    const parsed = readSeoConfig({
      socialProfiles: [
        "https://instagram.com/celebora",
        "https://instagram.com/celebora",
        "javascript:alert(1)",
        "ftp://example.com",
        "http://facebook.com/celebora",
        "not a url",
        "https://x.com/celebora",
        "https://tiktok.com/@celebora",
        "https://youtube.com/@celebora",
        "https://pinterest.com/celebora",
        "https://linkedin.com/company/celebora",
        "https://threads.net/@celebora",
        "https://bsky.app/profile/celebora",
        "https://snapchat.com/add/celebora",
      ],
    });
    expect(parsed.socialProfiles).toHaveLength(8);
    expect(parsed.socialProfiles[0]).toBe("https://instagram.com/celebora");
    expect(parsed.socialProfiles.every((url) => /^https?:\/\//.test(url))).toBe(true);
  });

  it("rejects unsafe image references and keeps site-relative or http(s) ones", () => {
    expect(safeImageRef("//evil.example/x.jpg", "/fallback.jpg")).toBe("/fallback.jpg");
    expect(safeImageRef("javascript:alert(1)", "/fallback.jpg")).toBe("/fallback.jpg");
    expect(safeImageRef("/images/a.webp", "/fallback.jpg")).toBe("/images/a.webp");
    expect(safeImageRef("https://cdn.example.com/og.jpg", "/fallback.jpg")).toBe("https://cdn.example.com/og.jpg");
    expect(safeImageRef("", "/fallback.jpg")).toBe("/fallback.jpg");
    expect(safeHttpUrl("  https://example.com/a  ")).toBe("https://example.com/a");
    expect(safeHttpUrl("data:text/html,hi")).toBe("");
  });

  it("sanitises landing overrides to known slug shapes with capped text", () => {
    const parsed = readSeoConfig({
      landingOverrides: {
        "wedding-website": { title: "  Custom wedding title  ", description: "  ".repeat(1) + "D".repeat(300) },
        "BAD SLUG!": { title: "Ignored", description: "Ignored" },
        "ok-slug": { title: "", description: "" },
        "birthday-website": { title: 42, description: null },
        "event-photo-sharing": "not-an-object",
      },
    });
    expect(parsed.landingOverrides["wedding-website"].title).toBe("Custom wedding title");
    expect(parsed.landingOverrides["wedding-website"].description).toHaveLength(180);
    expect(parsed.landingOverrides["BAD SLUG!"]).toBeUndefined();
    expect(parsed.landingOverrides["ok-slug"]).toBeUndefined();
    expect(parsed.landingOverrides["birthday-website"]).toBeUndefined();
    expect(parsed.landingOverrides["event-photo-sharing"]).toBeUndefined();
  });

  it("respects explicit boolean switches", () => {
    const parsed = readSeoConfig({
      allowCelebrationIndexing: false,
      allowSearchCrawlers: false,
      allowAiSearchCrawlers: false,
      allowModelTrainingCrawlers: true,
    });
    expect(parsed.allowCelebrationIndexing).toBe(false);
    expect(parsed.allowSearchCrawlers).toBe(false);
    expect(parsed.allowAiSearchCrawlers).toBe(false);
    expect(parsed.allowModelTrainingCrawlers).toBe(true);
  });
});

describe("robotsPolicy", () => {
  it("default policy allows search and AI search crawlers, blocks model training", () => {
    const policy = robotsPolicy(config(), `${BASE}/`);
    expect(policy.sitemap).toBe(`${BASE}/sitemap.xml`);
    expect(policy.host).toBe(BASE);

    const rules = rulesOf(policy);
    expect(rules).toHaveLength(3);

    const general = rules.find((rule) => agents(rule).includes("*"))!;
    expect(general.allow).toBe("/");
    expect(general.disallow).toEqual(PRIVATE_ROBOT_PATHS);

    const ai = rules.find((rule) => agents(rule).includes("OAI-SearchBot"))!;
    expect(agents(ai)).toEqual(AI_SEARCH_CRAWLERS);
    expect(ai.allow).toBe("/");
    expect(ai.disallow).toEqual(PRIVATE_ROBOT_PATHS);

    const training = rules.find((rule) => agents(rule).includes("GPTBot"))!;
    expect(agents(training)).toEqual(MODEL_TRAINING_CRAWLERS);
    expect(training.disallow).toBe("/");
    expect(training.allow).toBeUndefined();
  });

  it("always disallows private paths for every allowed crawler group", () => {
    const policy = robotsPolicy(config({ allowModelTrainingCrawlers: true }), BASE);
    for (const rule of rulesOf(policy)) {
      if (rule.allow === "/") {
        expect(rule.disallow).toEqual(PRIVATE_ROBOT_PATHS);
        expect(rule.disallow).toContain("/admin");
        expect(rule.disallow).toContain("/dashboard");
        expect(rule.disallow).toContain("/login");
        expect(rule.disallow).toContain("/create");
        expect(rule.disallow).toContain("/payment");
        expect(rule.disallow).toContain("/api/");
        expect(rule.disallow).not.toContain("/w/");
        expect(rule.disallow).not.toContain("/blog");
      }
    }
  });

  it("can block AI search crawlers separately from search visibility", () => {
    const policy = robotsPolicy(config({ allowAiSearchCrawlers: false }), BASE);
    const rules = rulesOf(policy);
    const ai = rules.find((rule) => agents(rule).includes("OAI-SearchBot"))!;
    expect(ai.disallow).toBe("/");
    expect(ai.allow).toBeUndefined();

    const general = rules.find((rule) => agents(rule).includes("*"))!;
    expect(general.allow).toBe("/");

    const training = rules.find((rule) => agents(rule).includes("GPTBot"))!;
    expect(training.disallow).toBe("/");
  });

  it("allows model training crawlers only when explicitly switched on", () => {
    const policy = robotsPolicy(config({ allowModelTrainingCrawlers: true }), BASE);
    const training = rulesOf(policy).find((rule) => agents(rule).includes("GPTBot"))!;
    expect(training.allow).toBe("/");
    expect(training.disallow).toEqual(PRIVATE_ROBOT_PATHS);
  });

  it("blocks every crawler when the master search switch is off", () => {
    const policy = robotsPolicy(config({ allowSearchCrawlers: false, allowModelTrainingCrawlers: true }), BASE);
    for (const rule of rulesOf(policy)) {
      expect(rule.disallow).toBe("/");
      expect(rule.allow).toBeUndefined();
    }
    expect(rulesOf(policy).flatMap(agents)).toEqual(
      expect.arrayContaining(["*", "OAI-SearchBot", "PerplexityBot", "GPTBot", "Google-Extended"]),
    );
  });
});

describe("siteIndexingState", () => {
  it("treats a default public website as indexable", () => {
    expect(siteIndexingState({ privacy: { siteAccess: "public" } }, config())).toBe("indexable");
    expect(siteIndexingState({}, config())).toBe("indexable");
    expect(isPublishedSiteIndexable(undefined, config())).toBe(true);
  });

  it("never indexes password-protected websites", () => {
    expect(siteIndexingState({ privacy: { siteAccess: "password", searchIndexing: true } }, config())).toBe("password");
  });

  it("respects the owner's search indexing preference", () => {
    expect(siteIndexingState({ privacy: { siteAccess: "public", searchIndexing: false } }, config())).toBe("opted-out");
  });

  it("treats global switches as overriding every website", () => {
    const optedIn = { privacy: { siteAccess: "public", searchIndexing: true } };
    expect(siteIndexingState(optedIn, config({ allowCelebrationIndexing: false }))).toBe("disabled");
    expect(siteIndexingState(optedIn, config({ allowSearchCrawlers: false }))).toBe("disabled");
  });
});

describe("seoMetadata", () => {
  it("builds canonical, robots, Open Graph and Twitter metadata", () => {
    const meta = seoMetadata(
      {
        title: "Pricing & Packages",
        description: "One-time packages for every celebration.",
        path: "/pricing",
        imageAlt: "Celebora pricing",
      },
      config(),
    );
    expect(meta.title).toBe("Pricing & Packages");
    expect(meta.description).toBe("One-time packages for every celebration.");
    expect(meta.alternates?.canonical).toBe(`${BASE}/pricing`);
    expect(meta.robots).toEqual({ index: true, follow: true });
    const og = meta.openGraph as Record<string, unknown>;
    expect(og.type).toBe("website");
    expect(og.url).toBe(`${BASE}/pricing`);
    expect(og.siteName).toBe("Celebora");
    const ogImages = og.images as Array<Record<string, unknown>>;
    expect(ogImages[0].url).toBe(`${BASE}${DEFAULT_OG_IMAGE}`);
    expect(ogImages[0].width).toBe(1200);
    expect(ogImages[0].height).toBe(630);
    expect(ogImages[0].alt).toBe("Celebora pricing");
    const twitter = meta.twitter as Record<string, unknown>;
    expect(twitter.card).toBe("summary_large_image");
    expect(twitter.images).toEqual([`${BASE}${DEFAULT_OG_IMAGE}`]);
  });

  it("supports absolute titles, noindex and article metadata", () => {
    const meta = seoMetadata(
      {
        title: { absolute: "Custom homepage title" },
        description: "Desc",
        path: "/blog/post",
        image: "/images/cover.webp",
        type: "article",
        publishedTime: "2026-01-01T00:00:00.000Z",
        modifiedTime: "2026-01-02T00:00:00.000Z",
        authors: ["Celebora Editorial"],
        noindex: true,
      },
      config(),
    );
    expect(meta.title).toEqual({ absolute: "Custom homepage title" });
    expect(meta.robots).toEqual({ index: false, follow: false });
    expect(meta.alternates?.canonical).toBe(`${BASE}/blog/post`);
    const og = meta.openGraph as Record<string, unknown>;
    expect(og.type).toBe("article");
    expect(og.title).toBe("Custom homepage title");
    expect(og.publishedTime).toBe("2026-01-01T00:00:00.000Z");
    expect(og.modifiedTime).toBe("2026-01-02T00:00:00.000Z");
    expect(og.authors).toEqual(["Celebora Editorial"]);
    const images = og.images as Array<Record<string, unknown>>;
    expect(images[0].url).toBe(`${BASE}/images/cover.webp`);
  });

  it("resolves share images against the canonical base", () => {
    expect(absoluteUrl("/templates")).toBe(`${BASE}/templates`);
    expect(absoluteUrl("https://other.example/x")).toBe("https://other.example/x");
    expect(resolveShareImage(undefined, config({ defaultOgImage: "/images/custom.jpg" }))).toBe(
      `${BASE}/images/custom.jpg`,
    );
    expect(resolveShareImage("/images/custom.jpg", config())).toBe(`${BASE}/images/custom.jpg`);
  });
});

describe("JSON-LD builders", () => {
  it("escapes script-closing characters", () => {
    const json = serializeJsonLd({ text: "</script><script>alert(1)</script>" });
    expect(json).not.toContain("</script>");
    expect(json).toContain("\\u003c/script>");
  });

  it("describes the organisation and website from real settings", () => {
    const org = organizationJsonLd(
      config({ socialProfiles: ["https://instagram.com/celebora"], organisationName: "Celebora" }),
    );
    expect(org["@type"]).toBe("Organization");
    expect(org.name).toBe("Celebora");
    expect(org.url).toBe(BASE);
    expect(org.logo).toBe(`${BASE}/icon.svg`);
    expect(org.sameAs).toEqual(["https://instagram.com/celebora"]);

    const withoutSocials = organizationJsonLd(config());
    expect("sameAs" in withoutSocials).toBe(false);

    const site = websiteJsonLd(config());
    expect(site["@type"]).toBe("WebSite");
    expect(site.url).toBe(BASE);
    expect(site.inLanguage).toBe("en");
  });

  it("describes the software without invented ratings, reviews or offers", () => {
    const app = softwareApplicationJsonLd(config());
    expect(app["@type"]).toBe("SoftwareApplication");
    expect(app.applicationCategory).toBe("LifestyleApplication");
    expect(Array.isArray(app.featureList)).toBe(true);
    expect(JSON.stringify(app)).not.toMatch(/aggregateRating|review|offers|price/i);
  });

  it("numbers breadcrumb items in order with absolute URLs", () => {
    const crumbs = breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Templates", path: "/templates" },
    ]);
    expect(crumbs["@type"]).toBe("BreadcrumbList");
    expect(crumbs.itemListElement).toEqual([
      { "@type": "ListItem", position: 1, name: "Home", item: `${BASE}/` },
      { "@type": "ListItem", position: 2, name: "Templates", item: `${BASE}/templates` },
    ]);
  });

  it("builds FAQPage entries from the questions shown on the page", () => {
    const faq = faqJsonLd([{ question: "Is it free to start?", answer: "Choose a package when you are ready." }]);
    expect(faq["@type"]).toBe("FAQPage");
    expect(faq.mainEntity[0]).toEqual({
      "@type": "Question",
      name: "Is it free to start?",
      acceptedAnswer: { "@type": "Answer", text: "Choose a package when you are ready." },
    });
  });

  it("builds Article structured data with author, publisher and dates", () => {
    const article = articleJsonLd(
      {
        title: "How to create a wedding website",
        description: "A practical guide.",
        path: "/blog/how-to-create-a-wedding-website",
        image: "/images/286ee71d993eb283.webp",
        datePublished: "2026-01-01T00:00:00.000Z",
        dateModified: "2026-01-02T00:00:00.000Z",
        authorName: "Celebora Editorial",
        authorRole: "Celebora Editorial Team",
        section: "Weddings & Invitations",
      },
      config(),
    );
    expect(article["@type"]).toBe("Article");
    expect(article.headline).toBe("How to create a wedding website");
    expect(article.url).toBe(`${BASE}/blog/how-to-create-a-wedding-website`);
    expect(article.image).toEqual([`${BASE}/images/286ee71d993eb283.webp`]);
    expect(article.author).toEqual({
      "@type": "Person",
      name: "Celebora Editorial",
      jobTitle: "Celebora Editorial Team",
    });
    expect(article.articleSection).toBe("Weddings & Invitations");
    expect(article.mainEntityOfPage).toEqual({
      "@type": "WebPage",
      "@id": `${BASE}/blog/how-to-create-a-wedding-website`,
    });
    expect((article.publisher as { "@type": string })["@type"]).toBe("Organization");
  });

  it("builds Event structured data only from supplied real details", () => {
    const event = eventJsonLd(
      {
        name: "Ada & Tunde's Wedding",
        description: "Join us to celebrate.",
        path: "/w/ada-and-tunde",
        startDate: "2026-12-20T14:00:00",
        image: "/images/hero.webp",
        venueName: "Eko Hotel",
        address: "Victoria Island, Lagos",
        hostName: "Ada",
        eventType: "Wedding",
      },
      config(),
    );
    expect(event["@type"]).toBe("Event");
    expect(event.startDate).toBe("2026-12-20T14:00:00");
    expect(event.url).toBe(`${BASE}/w/ada-and-tunde`);
    expect(event.organizer).toEqual({ "@type": "Person", name: "Ada" });
    expect(event.location).toEqual({
      "@type": "Place",
      name: "Eko Hotel",
      address: "Victoria Island, Lagos",
    });
    expect("isAccessibleForFree" in event).toBe(false);
    expect("offers" in event).toBe(false);

    const fallbackOrganizer = eventJsonLd(
      { name: "Graduation", description: "Join us.", path: "/w/grad", startDate: "2026-07-01" },
      config(),
    );
    expect((fallbackOrganizer.organizer as { "@type": string })["@type"]).toBe("Organization");
    expect("location" in fallbackOrganizer).toBe(false);
  });

  it("falls back to organisation defaults when no host or venue is given", () => {
    const event = eventJsonLd(
      { name: "Party", description: "Join us.", path: "/w/party", startDate: "2026-10-10", location: "Abuja" },
      config(),
    );
    expect(event.location).toEqual({ "@type": "Place", name: "Abuja", address: "Abuja" });
  });
});

describe("parseEventDate", () => {
  it("accepts real calendar dates and valid times", () => {
    expect(parseEventDate("2026-12-20")).toBe("2026-12-20");
    expect(parseEventDate("2026-12-20", "14:30")).toBe("2026-12-20T14:30:00");
    expect(parseEventDate("2026-12-20T10:00:00.000Z", "09:05")).toBe("2026-12-20T09:05:00");
    expect(parseEventDate("2028-02-29")).toBe("2028-02-29");
  });

  it("rejects impossible dates", () => {
    expect(parseEventDate("2026-02-31")).toBeNull();
    expect(parseEventDate("2026-13-01")).toBeNull();
    expect(parseEventDate("2027-02-29")).toBeNull();
  });

  it("returns null for missing or malformed values and falls back to the date for bad times", () => {
    expect(parseEventDate("")).toBeNull();
    expect(parseEventDate(null)).toBeNull();
    expect(parseEventDate("next Saturday")).toBeNull();
    expect(parseEventDate("20-12-2026")).toBeNull();
    expect(parseEventDate("2026-12-26", "25:00")).toBe("2026-12-26");
    expect(parseEventDate("2026-12-26", "noon")).toBe("2026-12-26");
  });
});

describe("landingMetadataInput", () => {
  const landing = {
    slug: "wedding-website",
    metaTitle: "Default wedding title",
    metaDescription: "Default wedding description",
    image: "/images/423.webp",
    imageAlt: "Wedding image alt",
  };

  it("uses the landing defaults when no override exists", () => {
    const input = landingMetadataInput(landing, config());
    expect(input.title).toBe("Default wedding title");
    expect(input.description).toBe("Default wedding description");
    expect(input.path).toBe("/wedding-website");
    expect(input.image).toBe("/images/423.webp");
  });

  it("applies admin overrides per landing", () => {
    const configured = config({
      landingOverrides: { "wedding-website": { title: "Override title", description: "" } },
    });
    const input = landingMetadataInput(landing, configured);
    expect(input.title).toBe("Override title");
    expect(input.description).toBe("Default wedding description");
  });
});

describe("site config canonical", () => {
  it("uses a clean https base without a trailing slash and ships a default OG image", () => {
    expect(siteConfig.url).toMatch(/^https:\/\/[a-z0-9.-]+$/i);
    expect(DEFAULT_OG_IMAGE).toBe("/og/celebora-og.jpg");
  });
});
