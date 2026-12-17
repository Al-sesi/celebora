import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import type { Metadata } from "next";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import {
  DEFAULT_SEO_CONFIG,
  SEO_SETTINGS_KEY,
  readSeoConfig,
  siteIndexingState,
  type SeoConfig,
  type SiteIndexingState,
} from "@/lib/seo-config";
import { seoMetadata, type SeoMetadataInput } from "@/lib/seo";
import { siteConfig } from "@/lib/site";

/** Cached SEO configuration for rendering pages and metadata. */
export async function getSeoConfig(): Promise<SeoConfig> {
  "use cache";
  cacheTag("seo");
  cacheLife({ stale: 300, revalidate: 60, expire: 3600 });
  try {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("platform_settings")
      .select("value")
      .eq("key", SEO_SETTINGS_KEY)
      .maybeSingle();
    if (error || !data) return { ...DEFAULT_SEO_CONFIG };
    return readSeoConfig(data.value);
  } catch {
    return { ...DEFAULT_SEO_CONFIG };
  }
}

/** Uncached config read for request-time routes (robots.txt, sitemap.xml). */
export async function readSeoConfigFresh(): Promise<SeoConfig> {
  try {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("platform_settings")
      .select("value")
      .eq("key", SEO_SETTINGS_KEY)
      .maybeSingle();
    if (error || !data) return { ...DEFAULT_SEO_CONFIG };
    return readSeoConfig(data.value);
  } catch {
    return { ...DEFAULT_SEO_CONFIG };
  }
}

export async function saveSeoConfig(config: SeoConfig): Promise<{ ok: boolean; error?: string }> {
  try {
    const admin = createSupabaseAdminClient();
    const { error } = await admin
      .from("platform_settings")
      .upsert({ key: SEO_SETTINGS_KEY, value: config }, { onConflict: "key" });
    if (error) return { ok: false, error: "SEO configuration could not be saved. Please try again." };
    return { ok: true };
  } catch {
    return { ok: false, error: "SEO configuration could not be saved right now." };
  }
}

/** Builds page metadata with the admin-managed share image fallback applied. */
export async function pageMetadata(input: SeoMetadataInput): Promise<Metadata> {
  const config = await getSeoConfig();
  return seoMetadata(input, config);
}

type PrivacyShape = { siteAccess?: unknown; searchIndexing?: unknown };

function privacyOf(settings: unknown): PrivacyShape {
  if (!settings || typeof settings !== "object") return {};
  const privacy = (settings as { privacy?: unknown }).privacy;
  if (!privacy || typeof privacy !== "object") return {};
  return privacy as PrivacyShape;
}

/** Applies the column-backed preference onto a settings blob for policy checks. */
function settingsWithIndexing(settings: unknown, columnValue: unknown): unknown {
  if (!settings || typeof settings !== "object") return {};
  const privacy = privacyOf(settings);
  return {
    ...(settings as object),
    privacy: { ...privacy, searchIndexing: columnValue !== false },
  };
}

export type IndexableSite = {
  slug: string;
  updatedAt: string;
  title: string;
};

type SiteRow = {
  slug: string | null;
  title: string | null;
  status: string | null;
  settings: unknown;
  search_indexing: unknown;
  published_at: string | null;
  updated_at: string | null;
};

async function fetchProjectSiteRows(): Promise<SiteRow[]> {
  try {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("projects")
      .select("slug, title, status, settings, search_indexing, published_at, updated_at")
      .not("slug", "is", null)
      .limit(5000);
    if (error || !data) return [];
    return data as SiteRow[];
  } catch {
    return [];
  }
}

/** Published, owner-opted-in, non-password websites that search engines may list. */
export async function listIndexablePublishedSites(config: SeoConfig): Promise<IndexableSite[]> {
  const rows = await fetchProjectSiteRows();
  const sites: IndexableSite[] = [];
  for (const row of rows) {
    const slug = (row.slug ?? "").trim();
    if (!slug || row.status !== "published") continue;
    const state = siteIndexingState(settingsWithIndexing(row.settings, row.search_indexing), config);
    if (state !== "indexable") continue;
    sites.push({
      slug,
      title: (row.title ?? "").trim(),
      updatedAt: row.updated_at ?? row.published_at ?? "",
    });
  }
  return sites;
}

export type SeoProjectRow = {
  id: string;
  title: string;
  slug: string | null;
  status: "draft" | "published";
  state: SiteIndexingState;
  searchIndexing: boolean;
  updatedAt: string | null;
};

/** Project rows for the admin SEO indexing table. */
export async function listSeoProjectRows(config: SeoConfig): Promise<SeoProjectRow[]> {
  try {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("projects")
      .select("id, title, slug, status, settings, search_indexing, updated_at")
      .order("updated_at", { ascending: false })
      .limit(200);
    if (error || !data) return [];
    return (data as Array<Record<string, unknown>>).map((row) => {
      const searchIndexing = row.search_indexing !== false;
      return {
        id: String(row.id),
        title: String(row.title ?? ""),
        slug: row.slug ? String(row.slug) : null,
        status: row.status === "published" ? "published" : "draft",
        state: siteIndexingState(settingsWithIndexing(row.settings, row.search_indexing), config),
        searchIndexing,
        updatedAt: typeof row.updated_at === "string" ? row.updated_at : null,
      };
    });
  } catch {
    return [];
  }
}

export type SitemapStatus = {
  generatedAt: string;
  baseUrl: string;
  indexableSites: number;
  optedOutSites: number;
  passwordSites: number;
  draftSites: number;
  staticRoutes: number;
  landingPages: number;
  templatePages: number;
  publishedArticles: number;
  draftArticles: number;
};

/** Live overview of what the sitemap currently includes. */
export async function getSitemapStatus(config: SeoConfig, staticRouteCount: number, landingCount: number, templateCount: number): Promise<SitemapStatus> {
  let rows: SiteRow[] = [];
  try {
    const admin = createSupabaseAdminClient();
    const { data } = await admin
      .from("projects")
      .select("slug, title, status, settings, search_indexing, published_at, updated_at, id")
      .limit(5000);
    rows = (data ?? []) as SiteRow[];
  } catch {
    rows = [];
  }
  let indexableSites = 0;
  let optedOutSites = 0;
  let passwordSites = 0;
  let draftSites = 0;
  for (const row of rows) {
    if (row.status !== "published" || !(row.slug ?? "").trim()) {
      draftSites += 1;
      continue;
    }
    const state = siteIndexingState(settingsWithIndexing(row.settings, row.search_indexing), config);
    if (state === "indexable") indexableSites += 1;
    else if (state === "password") passwordSites += 1;
    else optedOutSites += 1;
  }

  let publishedArticles = 0;
  let draftArticles = 0;
  try {
    const admin = createSupabaseAdminClient();
    const { data } = await admin.from("blog_articles").select("status");
    for (const row of data ?? []) {
      if ((row as { status?: string }).status === "published") publishedArticles += 1;
      else draftArticles += 1;
    }
  } catch {
    // counts stay zero when the blog tables are unavailable
  }

  return {
    generatedAt: new Date().toISOString(),
    baseUrl: siteConfig.url,
    indexableSites,
    optedOutSites,
    passwordSites,
    draftSites,
    staticRoutes: staticRouteCount,
    landingPages: landingCount,
    templatePages: templateCount,
    publishedArticles,
    draftArticles,
  };
}
