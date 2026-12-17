"use server";

import { updateTag } from "next/cache";
import { auditAs, requireAdmin, type AdminActionResult } from "@/lib/admin";
import {
  BLOG_SLUG_RE,
  articleSlugFromTitle,
  isAllowedCoverImage,
  publishReadinessError,
  type BlogStatus,
} from "@/lib/blog";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export type SaveArticleResult = { ok: true; id: string; slug: string } | { ok: false; error: string };

type ArticleInput = {
  id?: string | null;
  title?: unknown;
  slug?: unknown;
  excerpt?: unknown;
  body?: unknown;
  categoryId?: unknown;
  coverImage?: unknown;
  coverAlt?: unknown;
  authorName?: unknown;
  authorRole?: unknown;
  seoTitle?: unknown;
  seoDescription?: unknown;
  status?: unknown;
};

function text(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function parseStatus(value: unknown): BlogStatus {
  return value === "published" ? "published" : "draft";
}

function uniqueSlug(base: string, existing: string[]): string {
  let candidate = base.slice(0, 80).replace(/-+$/g, "") || "article";
  let suffix = 2;
  while (existing.includes(candidate)) {
    const tail = `-${suffix}`;
    candidate = `${base.slice(0, 80 - tail.length).replace(/-+$/g, "")}${tail}`;
    suffix += 1;
  }
  return candidate;
}

export async function saveArticle(input: ArticleInput): Promise<SaveArticleResult> {
  const guard = await requireAdmin("blog.manage");
  if (!guard.ok) return { ok: false, error: guard.error };
  const session = guard.session;

  const id = typeof input?.id === "string" && input.id ? input.id : null;
  const title = text(input?.title, 140);
  if (title.length < 3) return { ok: false, error: "Add a title of at least 3 characters." };

  const excerpt = text(input?.excerpt, 400);
  const body = typeof input?.body === "string" ? input.body.replace(/\r\n/g, "\n").trim().slice(0, 60000) : "";
  const coverImage = text(input?.coverImage, 400);
  const coverAlt = text(input?.coverAlt, 200);
  const seoTitle = text(input?.seoTitle, 70);
  const seoDescription = text(input?.seoDescription, 180);
  const status = parseStatus(input?.status);
  const authorName = text(input?.authorName, 80) || "Celebora Editorial";
  const authorRole = text(input?.authorRole, 80) || "Celebora Editorial Team";
  const categoryId = typeof input?.categoryId === "string" && input.categoryId ? input.categoryId : null;

  if (!isAllowedCoverImage(coverImage)) {
    return { ok: false, error: "Cover images must be a site image or a Supabase storage file." };
  }

  if (status === "published") {
    const readiness = publishReadinessError({ excerpt, body, coverImage, coverAlt });
    if (readiness) return { ok: false, error: readiness };
  }

  const rawSlug = text(input?.slug, 100).toLowerCase();
  let baseSlug = rawSlug || articleSlugFromTitle(title);
  if (!baseSlug) baseSlug = "article";
  if (!BLOG_SLUG_RE.test(baseSlug) || baseSlug.length > 80) {
    return { ok: false, error: "The URL slug may only contain lowercase letters, numbers and single hyphens." };
  }

  try {
    const admin = createSupabaseAdminClient();

    if (categoryId) {
      const { data: category } = await admin.from("blog_categories").select("id").eq("id", categoryId).maybeSingle();
      if (!category) return { ok: false, error: "The selected category no longer exists." };
    }

    const { data: slugRows } = await admin.from("blog_articles").select("id, slug");
    const others = ((slugRows ?? []) as Array<{ id: string; slug: string }>).filter((row) => row.id !== id).map((row) => row.slug);

    let slug = baseSlug;
    if (others.includes(slug)) {
      if (rawSlug) return { ok: false, error: `The slug "${slug}" is already used by another article.` };
      slug = uniqueSlug(baseSlug, others);
    }

    if (id) {
      const { data: existing } = await admin
        .from("blog_articles")
        .select("id, published_at, status, slug")
        .eq("id", id)
        .maybeSingle();
      if (!existing) return { ok: false, error: "That article could not be found." };

      const publishedAt =
        status === "published"
          ? (existing.published_at as string | null) ?? new Date().toISOString()
          : (existing.published_at as string | null);

      const { error } = await admin
        .from("blog_articles")
        .update({
          slug,
          title,
          excerpt,
          body,
          category_id: categoryId,
          cover_image: coverImage,
          cover_alt: coverAlt,
          author_name: authorName,
          author_role: authorRole,
          seo_title: seoTitle,
          seo_description: seoDescription,
          status,
          published_at: publishedAt,
        })
        .eq("id", id);
      if (error) return { ok: false, error: "The article could not be saved. Please try again." };

      await auditAs(session, "blog.article_saved", "blog_article", id, { slug, status });
      updateTag("blog");
      return { ok: true, id, slug };
    }

    const { data: created, error } = await admin
      .from("blog_articles")
      .insert({
        slug,
        title,
        excerpt,
        body,
        category_id: categoryId,
        cover_image: coverImage,
        cover_alt: coverAlt,
        author_name: authorName,
        author_role: authorRole,
        seo_title: seoTitle,
        seo_description: seoDescription,
        status,
        published_at: status === "published" ? new Date().toISOString() : null,
      })
      .select("id")
      .maybeSingle();
    if (error || !created) return { ok: false, error: "The article could not be created. Please try again." };

    const newId = String((created as { id: string }).id);
    await auditAs(session, "blog.article_created", "blog_article", newId, { slug, status });
    updateTag("blog");
    return { ok: true, id: newId, slug };
  } catch {
    return { ok: false, error: "The article could not be saved right now." };
  }
}

export async function setArticleStatus(id: string, status: BlogStatus): Promise<AdminActionResult> {
  const guard = await requireAdmin("blog.manage");
  if (!guard.ok) return { ok: false, error: guard.error };
  const session = guard.session;

  const articleId = String(id ?? "");
  if (!articleId) return { ok: false, error: "That article could not be found." };
  const next: BlogStatus = status === "published" ? "published" : "draft";

  try {
    const admin = createSupabaseAdminClient();
    const { data: existing } = await admin
      .from("blog_articles")
      .select("id, excerpt, body, cover_image, cover_alt, published_at, status")
      .eq("id", articleId)
      .maybeSingle();
    if (!existing) return { ok: false, error: "That article could not be found." };
    const row = existing as {
      excerpt?: string;
      body?: string;
      cover_image?: string;
      cover_alt?: string;
      published_at?: string | null;
      status?: string;
    };

    if (next === "published") {
      const readiness = publishReadinessError({
        excerpt: row.excerpt ?? "",
        body: row.body ?? "",
        coverImage: row.cover_image ?? "",
        coverAlt: row.cover_alt ?? "",
      });
      if (readiness) return { ok: false, error: readiness };
    }

    const publishedAt = next === "published" ? row.published_at ?? new Date().toISOString() : row.published_at ?? null;
    const { error } = await admin
      .from("blog_articles")
      .update({ status: next, published_at: publishedAt })
      .eq("id", articleId);
    if (error) return { ok: false, error: "The article status could not be changed." };

    await auditAs(session, next === "published" ? "blog.article_published" : "blog.article_unpublished", "blog_article", articleId, {});
    updateTag("blog");
    return { ok: true };
  } catch {
    return { ok: false, error: "The article status could not be changed right now." };
  }
}

export async function deleteArticle(id: string): Promise<AdminActionResult> {
  const guard = await requireAdmin("blog.manage");
  if (!guard.ok) return { ok: false, error: guard.error };
  const session = guard.session;

  const articleId = String(id ?? "");
  if (!articleId) return { ok: false, error: "That article could not be found." };
  try {
    const admin = createSupabaseAdminClient();
    const { error } = await admin.from("blog_articles").delete().eq("id", articleId);
    if (error) return { ok: false, error: "The article could not be deleted." };
    await auditAs(session, "blog.article_deleted", "blog_article", articleId, {});
    updateTag("blog");
    return { ok: true };
  } catch {
    return { ok: false, error: "The article could not be deleted right now." };
  }
}

export async function saveCategory(input: {
  id?: string | null;
  slug?: unknown;
  name?: unknown;
  description?: unknown;
  sortOrder?: unknown;
}): Promise<AdminActionResult> {
  const guard = await requireAdmin("blog.manage");
  if (!guard.ok) return { ok: false, error: guard.error };
  const session = guard.session;

  const id = typeof input?.id === "string" && input.id ? input.id : null;
  const name = text(input?.name, 60);
  if (name.length < 2) return { ok: false, error: "Add a category name." };
  const description = text(input?.description, 240);
  const sortOrder = Math.max(0, Math.min(999, Math.round(Number(input?.sortOrder) || 0)));
  let slug = text(input?.slug, 60).toLowerCase() || articleSlugFromTitle(name).slice(0, 60).replace(/-+$/g, "");
  if (!slug) slug = "category";
  if (!BLOG_SLUG_RE.test(slug)) {
    return { ok: false, error: "The category slug may only contain lowercase letters, numbers and single hyphens." };
  }

  try {
    const admin = createSupabaseAdminClient();
    const { data: rows } = await admin.from("blog_categories").select("id, slug");
    const taken = ((rows ?? []) as Array<{ id: string; slug: string }>).some((row) => row.id !== id && row.slug === slug);
    if (taken) return { ok: false, error: `The slug "${slug}" is already used by another category.` };

    if (id) {
      const { error } = await admin.from("blog_categories").update({ slug, name, description, sort_order: sortOrder }).eq("id", id);
      if (error) return { ok: false, error: "The category could not be saved." };
      await auditAs(session, "blog.category_saved", "blog_category", id, { slug });
    } else {
      const { data: created, error } = await admin
        .from("blog_categories")
        .insert({ slug, name, description, sort_order: sortOrder })
        .select("id")
        .maybeSingle();
      if (error || !created) return { ok: false, error: "The category could not be created." };
      await auditAs(session, "blog.category_created", "blog_category", String((created as { id: string }).id), { slug });
    }
    updateTag("blog");
    return { ok: true };
  } catch {
    return { ok: false, error: "The category could not be saved right now." };
  }
}

export async function deleteCategory(id: string): Promise<AdminActionResult> {
  const guard = await requireAdmin("blog.manage");
  if (!guard.ok) return { ok: false, error: guard.error };
  const session = guard.session;

  const categoryId = String(id ?? "");
  if (!categoryId) return { ok: false, error: "That category could not be found." };
  try {
    const admin = createSupabaseAdminClient();
    const { error } = await admin.from("blog_categories").delete().eq("id", categoryId);
    if (error) return { ok: false, error: "The category could not be deleted." };
    await auditAs(session, "blog.category_deleted", "blog_category", categoryId, {});
    updateTag("blog");
    return { ok: true };
  } catch {
    return { ok: false, error: "The category could not be deleted right now." };
  }
}
