import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { TEMPLATES, getTemplate, templateTier, type TemplateDef } from "@/lib/templates";
import { occasionCategories } from "@/lib/occasions";
import { signStoragePaths } from "@/lib/public-site";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import type { Template as MarketingTemplate } from "@/lib/site";
import type { OccasionCategorySlug } from "@/lib/types";

export type CatalogTemplate = TemplateDef & {
  active: boolean;
  featured: boolean;
  packageSlugs: string[];
  sortOrder: number;
  baseSlug: string;
};

function isExternal(ref: string): boolean {
  return /^(https?:\/\/|\/|data:|blob:)/i.test(ref);
}

const FEATURED_SLUGS = [
  "aurelia", "rosalie", "monarch", "nocturne", "celeste",
  // Occasion-collection flagships so every celebration has featured designs.
  "reverie", "gilded", "oriki", "evermore", "jubilee", "scholar", "sanctuary", "barakah",
  "accolade", "launchpad", "emeritus", "homecoming", "hearth", "praise", "remembrance", "canvas",
  "quadrangle", "keynote", "chancellor", "rally", "jolt", "limelight",
];
const POPULAR_SLUGS = [
  "aurelia", "adaeze", "rosalie", "fete", "zuri", "soleil", "nocturne", "celeste",
  "laurel", "meridian", "reverie", "gilded", "oriki", "scholar", "evermore", "accolade",
  "quadrangle", "archway", "keynote", "guild", "rally", "jolt",
];

function codeEntry(t: TemplateDef, sortOrder: number): CatalogTemplate {
  return {
    ...t,
    active: true,
    featured: FEATURED_SLUGS.includes(t.slug),
    packageSlugs: t.packages ?? [],
    sortOrder,
    baseSlug: t.slug,
  };
}

function codeFallback(includeInactive: boolean): CatalogTemplate[] {
  void includeInactive;
  return TEMPLATES.map((t, index) => codeEntry(t, index + 1));
}

function toCategories(value: unknown): OccasionCategorySlug[] | null {
  if (!Array.isArray(value)) return null;
  const valid: OccasionCategorySlug[] = [
    "weddings", "birthdays", "family", "education", "academic-events", "student-events", "corporate", "other",
  ];
  const list = value.map((v) => String(v)).filter((v): v is OccasionCategorySlug => valid.includes(v as OccasionCategorySlug));
  return list.length > 0 ? list : null;
}

function toFeatures(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null;
  const list = value.map((v) => String(v).trim()).filter(Boolean).slice(0, 12);
  return list.length > 0 ? list : null;
}

/**
 * Admin-managed template catalogue merged over the built-in designs. Without
 * Supabase (or before the migration is applied) the built-in ten are used.
 */
export async function getCatalog(opts: { includeInactive?: boolean } = {}): Promise<CatalogTemplate[]> {
  "use cache";
  cacheTag("templates");
  // Signed preview URLs live for 2h, so the cache must expire well before that.
  cacheLife({ stale: 300, revalidate: 300, expire: 1800 });
  const includeInactive = Boolean(opts.includeInactive);
  let rows: Record<string, unknown>[] = [];
  try {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("templates")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });
    if (!error && Array.isArray(data) && data.length > 0) rows = data as Record<string, unknown>[];
  } catch {
    rows = [];
  }

  if (rows.length === 0) return codeFallback(includeInactive);

  const imagePaths: string[] = [];
  for (const row of rows) {
    const image = typeof row.image_url === "string" ? row.image_url : "";
    if (image && !isExternal(image)) imagePaths.push(image);
  }
  const signed = imagePaths.length > 0 ? await signStoragePaths(imagePaths) : {};

  const merged: CatalogTemplate[] = rows.map((row, index) => {
    const baseSlug = typeof row.base_slug === "string" && row.base_slug ? row.base_slug : String(row.slug ?? "");
    const base = getTemplate(baseSlug);
    const slug = String(row.slug ?? base.slug);
    const rawImage = typeof row.image_url === "string" ? row.image_url : "";
    const image = rawImage ? (isExternal(rawImage) ? rawImage : signed[rawImage] ?? base.image) : base.image;
    const categories = toCategories(row.categories) ?? base.categories;
    const packageSlugs = (() => {
      const rowPkgs = Array.isArray(row.package_slugs)
        ? row.package_slugs.map((s) => String(s)).filter(Boolean)
        : [];
      return rowPkgs.length > 0 ? rowPkgs : (base.packages ?? []);
    })();
    return {
      ...base,
      slug,
      name: String(row.name ?? base.name),
      style: typeof row.style === "string" && row.style ? row.style : base.style,
      description: typeof row.description === "string" && row.description ? row.description : base.description,
      features: toFeatures(row.features) ?? base.features,
      image,
      accent: typeof row.accent === "string" && row.accent ? row.accent : base.accent,
      categories,
      packages: packageSlugs,
      active: row.active !== false,
      featured: Boolean(row.featured),
      packageSlugs,
      sortOrder: Number.isFinite(Number(row.sort_order)) ? Number(row.sort_order) : index + 1,
      baseSlug,
    };
  });

  // Designs added in code after the DB seed still appear without a migration.
  const dbSlugs = new Set(merged.map((t) => t.slug));
  const extras = TEMPLATES.filter((t) => !dbSlugs.has(t.slug)).map((t, i) =>
    codeEntry(t, merged.length + i + 1),
  );
  const all = [...merged, ...extras];

  return includeInactive ? all : all.filter((t) => t.active);
}

/** Strips admin-only flags so a catalogue entry can be handed to client components. */
export function catalogTemplateDef(item: CatalogTemplate): TemplateDef {
  const { active: _active, featured: _featured, packageSlugs: _packageSlugs, sortOrder: _sortOrder, baseSlug: _baseSlug, ...def } = item;
  void _active;
  void _featured;
  void _packageSlugs;
  void _sortOrder;
  void _baseSlug;
  return def;
}

/** Maps a catalogue entry onto the marketing card shape used by the public template pages. */
export function toTemplateCard(item: CatalogTemplate): MarketingTemplate {
  const titles = item.categories
    .map((slug) => occasionCategories.find((c) => c.slug === slug)?.title)
    .filter((v): v is string => Boolean(v));
  return {
    slug: item.slug,
    name: item.name,
    style: item.style,
    occasion: titles.length > 0 ? titles.slice(0, 2).join(" · ") : item.occasionLabel,
    description: item.description,
    image: item.image,
    accent: item.accent,
    categories: item.categories,
    occasions: item.occasions ?? [],
    versatile: Boolean(item.versatile),
    isNew: Boolean(item.isNew),
    featured: item.featured || FEATURED_SLUGS.includes(item.slug),
    popular: POPULAR_SLUGS.includes(item.slug),
    tier: templateTier(item),
  };
}

/** Active catalogue templates as marketing cards. */
export async function listPublicTemplateCards(): Promise<MarketingTemplate[]> {
  return (await getCatalog()).map(toTemplateCard);
}

/** Picks related designs: shared celebrations first, then shared categories, preserving catalogue order. */
export function relatedCatalogTemplates(all: CatalogTemplate[], slug: string, limit = 2): CatalogTemplate[] {
  const current = all.find((item) => item.slug === slug);
  if (!current) return [];
  const occasionsOf = (item: CatalogTemplate) => (item.versatile ? [] : item.occasions ?? []);
  const currentOccasions = occasionsOf(current);
  const currentCategories: OccasionCategorySlug[] = current.categories.filter((c) => c !== "other");
  const score = (item: CatalogTemplate) => {
    const sharedOccasions = occasionsOf(item).filter((o) => currentOccasions.includes(o)).length;
    const sharedCategories = item.categories.filter((c) => currentCategories.includes(c)).length;
    return sharedOccasions * 10 + sharedCategories;
  };
  // On equal overlap, prefer designs with a similarly narrow focus (specialists before all-rounders).
  const spread = (item: CatalogTemplate) => Math.abs(occasionsOf(item).length - currentOccasions.length);
  return all
    .filter((item) => item.slug !== slug)
    .map((item, order) => ({ item, order, score: score(item), spread: spread(item) }))
    .sort((a, b) => b.score - a.score || a.spread - b.spread || a.order - b.order)
    .slice(0, limit)
    .map((row) => row.item);
}

/** Resolves any stored template slug (including inactive/admin-created ones) to a renderable definition. */
export async function resolveTemplate(slug: string | null | undefined): Promise<TemplateDef> {
  try {
    const all = await getCatalog({ includeInactive: true });
    const found = all.find((t) => t.slug === slug);
    if (found) return catalogTemplateDef(found);
  } catch {
    // fall through to built-in
  }
  return getTemplate(slug);
}

/** Resolves a slug from the active catalogue only (marketing pages treat inactive designs as missing). */
export async function resolvePublicTemplate(slug: string | null | undefined): Promise<CatalogTemplate | null> {
  const all = await getCatalog();
  return all.find((t) => t.slug === slug) ?? null;
}

export async function templateNameFor(slug: string): Promise<string> {
  return (await resolveTemplate(slug)).name;
}
