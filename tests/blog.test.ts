import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  BLOG_SLUG_RE,
  articleDateLabel,
  articleSlugFromTitle,
  articleToCard,
  estimateReadingMinutes,
  isAllowedCoverImage,
  publishReadinessError,
  type BlogArticle,
} from "@/lib/blog";
import { BLOG_SEED_ARTICLES, BLOG_SEED_CATEGORIES } from "@/lib/blog-seed";
import { collectInternalLinks, parseMarkdown, safeHref } from "@/lib/markdown";
import { occasionCategories } from "@/lib/occasions";
import { FOOTER_LANDINGS, SEO_LANDINGS, SEO_LANDING_SLUGS, getSeoLanding } from "@/lib/seo-landings";
import { TEMPLATES } from "@/lib/templates";

const publicFile = (path: string) => existsSync(join(process.cwd(), "public", path));

describe("blog helpers", () => {
  it("estimates reading time with a floor of one minute", () => {
    expect(estimateReadingMinutes("")).toBe(1);
    expect(estimateReadingMinutes("one two three")).toBe(1);
    expect(estimateReadingMinutes(Array.from({ length: 600 }, () => "word").join(" "))).toBe(3);
  });

  it("formats dates in UTC so the day never shifts", () => {
    expect(articleDateLabel("2026-12-17T23:30:00.000Z")).toBe("17 December 2026");
    expect(articleDateLabel("2026-01-01T00:05:00.000Z")).toBe("1 January 2026");
    expect(articleDateLabel(null)).toBe("");
    expect(articleDateLabel("not a date")).toBe("");
  });

  it("builds clean slugs from titles", () => {
    expect(articleSlugFromTitle("How to Create a Wedding Website")).toBe("how-to-create-a-wedding-website");
    expect(articleSlugFromTitle("Ada & Tunde's Big Day!")).toBe("ada-and-tunde-s-big-day");
    expect(articleSlugFromTitle("  ")).toBe("");
    const long = articleSlugFromTitle("a".repeat(120) + " end");
    expect(long.length).toBeLessThanOrEqual(80);
    expect(long.endsWith("-")).toBe(false);
  });

  it("only accepts local content images or Supabase storage objects as covers", () => {
    expect(isAllowedCoverImage("")).toBe(true);
    expect(isAllowedCoverImage("/images/286ee71d993eb283.webp")).toBe(true);
    expect(isAllowedCoverImage("https://bqlmgoponxjyinsrmmxk.supabase.co/storage/v1/object/public/covers/a.jpg")).toBe(true);
    expect(isAllowedCoverImage("https://evil.example/cover.jpg")).toBe(false);
    expect(isAllowedCoverImage("http://bqlmgoponxjyinsrmmxk.supabase.co/storage/v1/object/public/covers/a.jpg")).toBe(false);
    expect(isAllowedCoverImage("/images/../secret.jpg")).toBe(false);
    expect(isAllowedCoverImage("//evil.example/x.jpg")).toBe(false);
    expect(isAllowedCoverImage("javascript:alert(1)")).toBe(false);
  });

  it("blocks publishing until the summary, body and cover alt text are ready", () => {
    const ready = { excerpt: "A".repeat(40), body: "B".repeat(300), coverImage: "/images/a.webp", coverAlt: "Alt" };
    expect(publishReadinessError(ready)).toBeNull();
    expect(publishReadinessError({ ...ready, excerpt: "too short" })).toMatch(/summary of at least 40/);
    expect(publishReadinessError({ ...ready, body: "short body" })).toMatch(/at least 300 characters/);
    expect(publishReadinessError({ ...ready, coverAlt: "  " })).toMatch(/alt text/);
    expect(publishReadinessError({ ...ready, coverImage: "", coverAlt: "" })).toBeNull();
  });

  it("drops the body when building list cards", () => {
    const article: BlogArticle = {
      id: "a1",
      slug: "slug",
      title: "Title",
      excerpt: "Excerpt",
      body: Array.from({ length: 400 }, () => "word").join(" "),
      category: null,
      coverImage: "",
      coverAlt: "",
      authorName: "Author",
      authorRole: "Role",
      seoTitle: "",
      seoDescription: "",
      status: "published",
      publishedAt: null,
      createdAt: null,
      updatedAt: null,
    };
    const card = articleToCard(article);
    expect("body" in card).toBe(false);
    expect(card.readingMinutes).toBe(2);
    expect(card.title).toBe("Title");
  });
});

describe("markdown rendering safety", () => {
  it("allows only safe link targets", () => {
    expect(safeHref("/templates")).toBe("/templates");
    expect(safeHref("#section")).toBe("#section");
    expect(safeHref("https://celebora.com.ng")).toBe("https://celebora.com.ng");
    expect(safeHref("mailto:hello@celebora.com.ng")).toBe("mailto:hello@celebora.com.ng");
    expect(safeHref("javascript:alert(1)")).toBeNull();
    expect(safeHref("data:text/html,hi")).toBeNull();
    expect(safeHref("//evil.example/path")).toBeNull();
    expect(safeHref("vbscript:msgbox(1)")).toBeNull();
  });

  it("parses headings, paragraphs, lists, quotes and dividers", () => {
    const blocks = parseMarkdown(
      ["## First heading", "", "A paragraph with **bold** and a [link](/pricing).", "", "- One", "- Two", "", "1. First", "2. Second", "", "> A quote", "", "---"].join("\n"),
    );
    expect(blocks.map((block) => block.type)).toEqual([
      "heading",
      "paragraph",
      "list",
      "list",
      "quote",
      "divider",
    ]);
    const heading = blocks[0];
    expect(heading).toEqual({ type: "heading", level: 2, children: [{ type: "text", text: "First heading" }] });
    const paragraph = blocks[1];
    expect(paragraph.type === "paragraph" && paragraph.children.map((node) => node.type)).toEqual([
      "text",
      "strong",
      "text",
      "link",
      "text",
    ]);
    const list = blocks[2];
    expect(list.type === "list" && list.ordered).toBe(false);
    expect(blocks[3].type === "list" && blocks[3].ordered).toBe(true);
  });

  it("never emits a link node for an unsafe URL", () => {
    const blocks = parseMarkdown("Click [here](javascript:alert(1)) now.");
    expect(blocks).toHaveLength(1);
    expect(blocks[0].type === "paragraph" && blocks[0].children.some((node) => node.type === "link")).toBe(false);
  });

  it("caps markdown headings at H3 so the article title stays the only H1", () => {
    const blocks = parseMarkdown("# One\n## Two\n### Three\n#### Four");
    const levels = blocks.map((block) => (block.type === "heading" ? block.level : null));
    expect(levels).toEqual([2, 2, 3, null]);
    expect(blocks[3].type).toBe("paragraph");
  });

  it("parses pipe tables with column alignment and inline links in cells", () => {
    const blocks = parseMarkdown(
      [
        "Intro text",
        "| Package | Storage |",
        "| ------- | ------: |",
        "| Classic | 5 GB |",
        "| [Premium](/pricing) | 15 GB |",
        "",
        "After table",
      ].join("\n"),
    );
    expect(blocks.map((block) => block.type)).toEqual(["paragraph", "table", "paragraph"]);
    const table = blocks[1];
    if (table.type !== "table") throw new Error("expected a table block");
    expect(table.align).toEqual(["left", "right"]);
    expect(table.header).toEqual([
      [{ type: "text", text: "Package" }],
      [{ type: "text", text: "Storage" }],
    ]);
    expect(table.rows).toHaveLength(2);
    expect(table.rows[1][0]).toEqual([{ type: "link", href: "/pricing", children: [{ type: "text", text: "Premium" }] }]);
  });

  it("collects internal links from table cells", () => {
    const links = collectInternalLinks("| Page | Note |\n| --- | --- |\n| [Pricing](/pricing) | ok |");
    expect(links).toEqual(["/pricing"]);
  });
});

describe("blog seed content", () => {
  it("ships four categories and ten draft-ready articles with unique slugs", () => {
    expect(BLOG_SEED_CATEGORIES).toHaveLength(4);
    expect(BLOG_SEED_ARTICLES).toHaveLength(10);
    const slugs = BLOG_SEED_ARTICLES.map((article) => article.slug);
    expect(new Set(slugs).size).toBe(10);
    expect(new Set(BLOG_SEED_CATEGORIES.map((category) => category.slug)).size).toBe(4);
  });

  it("has publish-ready metadata and existing cover images for every article", () => {
    const categorySlugs = new Set(BLOG_SEED_CATEGORIES.map((category) => category.slug));
    for (const article of BLOG_SEED_ARTICLES) {
      expect(article.slug).toMatch(BLOG_SLUG_RE);
      expect(article.slug.length).toBeLessThanOrEqual(80);
      expect(categorySlugs.has(article.categorySlug)).toBe(true);
      expect(article.title.length).toBeGreaterThanOrEqual(10);
      expect(article.excerpt.length).toBeGreaterThanOrEqual(40);
      expect(article.excerpt.length).toBeLessThanOrEqual(400);
      expect(article.body.length).toBeGreaterThanOrEqual(300);
      expect(article.seoTitle.length).toBeGreaterThan(0);
      expect(article.seoTitle.length).toBeLessThanOrEqual(70);
      expect(article.seoDescription.length).toBeGreaterThan(40);
      expect(article.seoDescription.length).toBeLessThanOrEqual(180);
      expect(article.authorName.length).toBeGreaterThan(0);
      expect(publishReadinessError({ ...article, coverAlt: article.coverAlt })).toBeNull();
      expect(publicFile(article.coverImage)).toBe(true);
      expect(article.coverAlt.trim().length).toBeGreaterThan(10);
    }
  });

  it("uses structured headings and real body depth in every article", () => {
    for (const article of BLOG_SEED_ARTICLES) {
      const blocks = parseMarkdown(article.body);
      const headings = blocks.filter((block) => block.type === "heading");
      expect(headings.length).toBeGreaterThanOrEqual(3);
      expect(blocks.filter((block) => block.type === "paragraph").length).toBeGreaterThanOrEqual(8);
    }
  });

  it("only links to real public routes", () => {
    const allowed = new Set<string>([
      "/",
      "/templates",
      "/occasions",
      "/pricing",
      "/blog",
      "/create",
      ...SEO_LANDING_SLUGS.map((slug) => `/${slug}`),
      ...BLOG_SEED_ARTICLES.map((article) => `/blog/${article.slug}`),
      ...TEMPLATES.flatMap((template) => [`/templates/${template.slug}`, `/template-preview/${template.slug}`]),
    ]);
    for (const article of BLOG_SEED_ARTICLES) {
      const links = collectInternalLinks(article.body);
      expect(links.length).toBeGreaterThanOrEqual(3);
      for (const href of links) {
        expect(allowed.has(href), `${article.slug} links to unknown route ${href}`).toBe(true);
      }
    }
  });
});

describe("SEO landing pages", () => {
  const REQUIRED = [
    "wedding-website",
    "birthday-website",
    "graduation-website",
    "naming-ceremony-website",
    "event-website",
    "digital-event-invitations",
    "online-wedding-invitations",
    "digital-event-memory-book",
    "event-photo-sharing",
    "celebration-website-builder",
  ];

  it("defines exactly the ten planned landing pages", () => {
    expect([...SEO_LANDING_SLUGS].sort()).toEqual([...REQUIRED].sort());
    expect(SEO_LANDINGS).toHaveLength(10);
    for (const slug of REQUIRED) expect(getSeoLanding(slug)?.slug).toBe(slug);
    expect(getSeoLanding("not-a-landing")).toBeUndefined();
  });

  it("keeps titles and descriptions within search-friendly limits", () => {
    for (const landing of SEO_LANDINGS) {
      expect(landing.metaTitle.length).toBeGreaterThanOrEqual(30);
      expect(landing.metaTitle.length).toBeLessThanOrEqual(70);
      expect(landing.metaDescription.length).toBeGreaterThanOrEqual(120);
      expect(landing.metaDescription.length).toBeLessThanOrEqual(180);
      expect(landing.h1.length).toBeGreaterThan(20);
      expect(landing.imageAlt.length).toBeGreaterThan(20);
    }
  });

  it("uses real images, templates, FAQs, benefits and internal links", () => {
    const templateSlugs = new Set(TEMPLATES.map((template) => template.slug));
    const seedSlugs = new Set(BLOG_SEED_ARTICLES.map((article) => article.slug));
    const occasionSlugs = new Set(occasionCategories.flatMap((category) => [category.slug, ...category.subOccasions.map((sub) => sub.slug)]));

    for (const landing of SEO_LANDINGS) {
      expect(publicFile(landing.image), `${landing.slug} image missing`).toBe(true);
      expect(landing.features.length).toBeGreaterThanOrEqual(5);
      expect(landing.faqs.length).toBeGreaterThanOrEqual(4);
      expect(landing.benefits.length).toBe(3);
      expect(landing.problemPoints.length).toBeGreaterThanOrEqual(3);
      expect(landing.templateSlugs.length).toBeGreaterThanOrEqual(3);
      for (const slug of landing.templateSlugs) expect(templateSlugs.has(slug)).toBe(true);
      expect(templateSlugs.has(landing.demo.templateSlug)).toBe(true);
      expect(landing.templateSlugs.includes(landing.demo.templateSlug)).toBe(true);

      expect(landing.related.length).toBeGreaterThanOrEqual(2);
      for (const slug of landing.related) {
        expect(slug).not.toBe(landing.slug);
        expect(SEO_LANDING_SLUGS.includes(slug)).toBe(true);
      }

      expect(landing.createHref.startsWith("/create")).toBe(true);
      const query = landing.createHref.split("?occasion=")[1];
      if (query) expect(occasionSlugs.has(query), `${landing.slug} points to unknown occasion ${query}`).toBe(true);
    }

    for (const link of FOOTER_LANDINGS) expect(SEO_LANDING_SLUGS.includes(link.slug)).toBe(true);
    expect(seedSlugs.size).toBe(10);
  });
});
