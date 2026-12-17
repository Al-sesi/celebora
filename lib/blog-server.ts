import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import {
  articleToCard,
  type BlogArticle,
  type BlogArticleCard,
  type BlogCategory,
  type BlogStatus,
} from "@/lib/blog";

type Row = Record<string, unknown>;

function str(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function nullableStr(value: unknown): string | null {
  return typeof value === "string" && value ? value : null;
}

function rowToCategory(row: Row): BlogCategory {
  return {
    id: String(row.id ?? ""),
    slug: str(row.slug),
    name: str(row.name),
    description: str(row.description),
    sortOrder: Number(row.sort_order) || 0,
  };
}

function rowToArticle(row: Row, categories: Map<string, BlogCategory>): BlogArticle {
  const categoryId = nullableStr(row.category_id);
  return {
    id: String(row.id ?? ""),
    slug: str(row.slug),
    title: str(row.title),
    excerpt: str(row.excerpt),
    body: str(row.body),
    category: categoryId ? categories.get(categoryId) ?? null : null,
    coverImage: str(row.cover_image),
    coverAlt: str(row.cover_alt),
    authorName: str(row.author_name),
    authorRole: str(row.author_role),
    seoTitle: str(row.seo_title),
    seoDescription: str(row.seo_description),
    status: (row.status === "published" ? "published" : "draft") as BlogStatus,
    publishedAt: nullableStr(row.published_at),
    createdAt: nullableStr(row.created_at),
    updatedAt: nullableStr(row.updated_at),
  };
}

async function fetchCategories(): Promise<Map<string, BlogCategory>> {
  try {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("blog_categories")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true });
    if (error || !data) return new Map();
    const map = new Map<string, BlogCategory>();
    for (const row of data as Row[]) {
      const category = rowToCategory(row);
      map.set(category.id, category);
    }
    return map;
  } catch {
    return new Map();
  }
}

/** Published articles, newest first. Cached; invalidated by `updateTag("blog")`. */
export async function listPublishedArticles(): Promise<BlogArticleCard[]> {
  "use cache";
  cacheTag("blog");
  cacheLife({ stale: 300, revalidate: 60, expire: 3600 });
  try {
    const admin = createSupabaseAdminClient();
    const [categories, { data, error }] = await Promise.all([
      fetchCategories(),
      admin
        .from("blog_articles")
        .select("*")
        .eq("status", "published")
        .order("published_at", { ascending: false }),
    ]);
    if (error || !data) return [];
    return (data as Row[]).map((row) => articleToCard(rowToArticle(row, categories)));
  } catch {
    return [];
  }
}

/** A single published article by slug, or null. Cached with the blog tag. */
export async function getPublishedArticleBySlug(slug: string): Promise<BlogArticle | null> {
  "use cache";
  cacheTag("blog");
  cacheLife({ stale: 300, revalidate: 60, expire: 3600 });
  try {
    const admin = createSupabaseAdminClient();
    const [{ data, error }, categories] = await Promise.all([
      admin.from("blog_articles").select("*").eq("slug", slug).eq("status", "published").maybeSingle(),
      fetchCategories(),
    ]);
    if (error || !data) return null;
    return rowToArticle(data as Row, categories);
  } catch {
    return null;
  }
}

/** Uncached list of published articles for the sitemap. */
export async function listPublishedArticleEntries(): Promise<
  Array<{ slug: string; title: string; publishedAt: string | null; updatedAt: string | null; coverImage: string }>
> {
  try {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("blog_articles")
      .select("slug, title, published_at, updated_at, cover_image")
      .eq("status", "published")
      .order("published_at", { ascending: false });
    if (error || !data) return [];
    return (data as Row[]).map((row) => ({
      slug: str(row.slug),
      title: str(row.title),
      publishedAt: nullableStr(row.published_at),
      updatedAt: nullableStr(row.updated_at),
      coverImage: str(row.cover_image),
    }));
  } catch {
    return [];
  }
}

/* -------------------------------------------------------------------------- */
/* Admin reads (always fresh)                                                  */
/* -------------------------------------------------------------------------- */

export async function listAdminArticles(): Promise<BlogArticleCard[]> {
  try {
    const admin = createSupabaseAdminClient();
    const [categories, { data, error }] = await Promise.all([
      fetchCategories(),
      admin
        .from("blog_articles")
        .select("*")
        .order("updated_at", { ascending: false })
        .limit(500),
    ]);
    if (error || !data) return [];
    return (data as Row[]).map((row) => articleToCard(rowToArticle(row, categories)));
  } catch {
    return [];
  }
}

export type AdminCategory = BlogCategory & { articleCount: number };

export async function listAdminCategories(): Promise<AdminCategory[]> {
  try {
    const admin = createSupabaseAdminClient();
    const [categories, articles] = await Promise.all([
      admin.from("blog_categories").select("*").order("sort_order", { ascending: true }).order("name", { ascending: true }),
      admin.from("blog_articles").select("category_id"),
    ]);
    if (categories.error || !categories.data) return [];
    const counts = new Map<string, number>();
    for (const row of (articles.data ?? []) as Array<{ category_id?: string | null }>) {
      if (row.category_id) counts.set(row.category_id, (counts.get(row.category_id) ?? 0) + 1);
    }
    return (categories.data as Row[]).map((row) => {
      const category = rowToCategory(row);
      return { ...category, articleCount: counts.get(category.id) ?? 0 };
    });
  } catch {
    return [];
  }
}

export async function getAdminArticle(id: string): Promise<BlogArticle | null> {
  if (!id) return null;
  try {
    const admin = createSupabaseAdminClient();
    const [{ data, error }, categories] = await Promise.all([
      admin.from("blog_articles").select("*").eq("id", id).maybeSingle(),
      fetchCategories(),
    ]);
    if (error || !data) return null;
    return rowToArticle(data as Row, categories);
  } catch {
    return null;
  }
}
