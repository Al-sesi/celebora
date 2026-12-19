import type { MetadataRoute } from "next";
import { listPublishedArticleEntries } from "@/lib/blog-server";
import { STATIC_SITEMAP_PATHS } from "@/lib/seo-config";
import { SEO_LANDINGS } from "@/lib/seo-landings";
import { listIndexablePublishedSites, readSeoConfigFresh } from "@/lib/seo-server";
import { absoluteUrl } from "@/lib/seo";
import { listPublicTemplateCards } from "@/lib/template-catalog";

const STATIC_PRIORITY: Record<string, number> = {
  "/": 1,
  "/templates": 0.9,
  "/occasions": 0.8,
  "/pricing": 0.8,
  "/blog": 0.8,
  "/terms": 0.3,
  "/privacy": 0.3,
};

/**
 * Generated per request so newly published articles, landing changes and
 * owner indexing preferences are reflected immediately. Listing a URL here
 * only makes it discoverable — it does not mean search engines have indexed it.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const config = await readSeoConfigFresh();
  const [templates, articles, sites] = await Promise.all([
    listPublicTemplateCards(),
    listPublishedArticleEntries(),
    listIndexablePublishedSites(config),
  ]);

  const now = new Date();
  const entries: MetadataRoute.Sitemap = [];

  for (const path of STATIC_SITEMAP_PATHS) {
    entries.push({
      url: absoluteUrl(path),
      lastModified: now,
      changeFrequency: path === "/" || path === "/templates" || path === "/pricing" ? "weekly" : "monthly",
      priority: STATIC_PRIORITY[path] ?? 0.7,
    });
  }

  for (const landing of SEO_LANDINGS) {
    entries.push({
      url: absoluteUrl(`/${landing.slug}`),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.9,
    });
  }

  for (const template of templates) {
    entries.push({
      url: absoluteUrl(`/templates/${template.slug}`),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    });
    entries.push({
      url: absoluteUrl(`/template-preview/${template.slug}`),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.5,
    });
  }

  for (const article of articles) {
    entries.push({
      url: absoluteUrl(`/blog/${article.slug}`),
      lastModified: article.updatedAt ?? article.publishedAt ?? now,
      changeFrequency: "monthly",
      priority: 0.7,
      images: article.coverImage ? [absoluteUrl(article.coverImage)] : undefined,
    });
  }

  for (const site of sites) {
    entries.push({
      url: absoluteUrl(`/w/${encodeURIComponent(site.slug)}`),
      lastModified: site.updatedAt || now,
      changeFrequency: "weekly",
      priority: 0.6,
    });
  }

  return entries;
}
