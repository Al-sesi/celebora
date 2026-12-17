import { slugify } from "@/lib/slug";

export type BlogStatus = "draft" | "published";

export type BlogCategory = {
  id: string;
  slug: string;
  name: string;
  description: string;
  sortOrder: number;
};

export type BlogArticle = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  category: BlogCategory | null;
  coverImage: string;
  coverAlt: string;
  authorName: string;
  authorRole: string;
  seoTitle: string;
  seoDescription: string;
  status: BlogStatus;
  publishedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};

export type BlogArticleCard = Omit<BlogArticle, "body"> & { readingMinutes: number };

export const BLOG_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function articleToCard(article: BlogArticle): BlogArticleCard {
  const { body, ...rest } = article;
  return { ...rest, readingMinutes: estimateReadingMinutes(body) };
}

export function estimateReadingMinutes(body: string): number {
  const words = String(body ?? "").trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

export function articleDateLabel(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(date);
}

export function articleSlugFromTitle(title: string): string {
  return slugify(title).slice(0, 80).replace(/-+$/g, "");
}

/**
 * Cover images must be local content-hashed assets or Supabase storage objects
 * so next/image can serve them. Anything else is rejected.
 */
export function isAllowedCoverImage(value: string): boolean {
  const v = value.trim();
  if (!v) return true;
  if (v.startsWith("/images/")) {
    if (v.includes("..") || v.includes("//")) return false;
    return /^\/images\/[a-zA-Z0-9/_\-.]+$/.test(v);
  }
  try {
    const url = new URL(v);
    return url.protocol === "https:" && url.hostname.endsWith(".supabase.co") && url.pathname.startsWith("/storage/v1/");
  } catch {
    return false;
  }
}

export function articleStatusLabel(status: BlogStatus): string {
  return status === "published" ? "Published" : "Draft";
}

/** Returns a human-readable reason when an article is not ready to publish. */
export function publishReadinessError(article: { excerpt: string; body: string; coverAlt: string; coverImage: string }): string | null {
  if (article.excerpt.trim().length < 40) return "Add a summary of at least 40 characters before publishing.";
  if (article.body.trim().length < 300) return "The article body needs at least 300 characters before publishing.";
  if (article.coverImage.trim() && !article.coverAlt.trim()) return "Add alt text for the cover image before publishing.";
  return null;
}
