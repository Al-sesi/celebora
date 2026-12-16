"use server";

import { updateTag } from "next/cache";
import { auditAs, requireAdmin } from "@/lib/admin";
import { isOccasionCategorySlug } from "@/lib/occasions";
import { isUuid } from "@/lib/projects-server";
import { slugify, validateSlug } from "@/lib/slug";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { TEMPLATES, getTemplate } from "@/lib/templates";

export type TemplateSaveInput = {
  id?: string | null;
  slug: string;
  name: string;
  style: string;
  baseSlug: string;
  description: string;
  features: string[];
  imageUrl: string;
  accent: string;
  categories: string[];
  packageSlugs: string[];
  active: boolean;
  featured: boolean;
  sortOrder: number;
};

export type TemplateSaveResult = { ok: true; id: string } | { ok: false; error: string };

function cleanImage(value: unknown): string | null {
  const raw = String(value ?? "").trim().slice(0, 600);
  if (!raw) return "";
  if (/^https:\/\//i.test(raw) || raw.startsWith("/")) return raw;
  if (/^[a-zA-Z0-9][a-zA-Z0-9/_.-]*$/.test(raw) && !raw.includes("..")) return raw;
  return null;
}

export async function saveTemplate(input: TemplateSaveInput): Promise<TemplateSaveResult> {
  const guard = await requireAdmin("templates.manage");
  if (!guard.ok) return { ok: false, error: guard.error };
  const session = guard.session;

  const baseSlug = String(input.baseSlug ?? "").trim();
  const baseDef = TEMPLATES.find((t) => t.slug === baseSlug);
  if (!baseDef) return { ok: false, error: "Choose a base design from the built-in templates." };

  const slug = slugify(String(input.slug || input.name));
  const slugError = validateSlug(slug);
  if (slugError) return { ok: false, error: slugError };

  const name = String(input.name ?? "").trim().slice(0, 80);
  if (!name) return { ok: false, error: "Give the template a name." };
  const style = String(input.style ?? "").trim().slice(0, 60) || baseDef.style;
  const description = String(input.description ?? "").trim().slice(0, 600) || baseDef.description;

  const features = Array.isArray(input.features)
    ? input.features.map((f) => String(f).trim().slice(0, 140)).filter(Boolean).slice(0, 12)
    : [];
  const imageUrl = cleanImage(input.imageUrl);
  if (imageUrl === null) return { ok: false, error: "The preview image must be an https link, a site path or an uploaded file." };
  const accentRaw = String(input.accent ?? "").trim();
  const accent = /^#[0-9a-fA-F]{3,8}$/.test(accentRaw) ? accentRaw : baseDef.accent;

  const categories = Array.isArray(input.categories)
    ? Array.from(new Set(input.categories.map(String))).filter(isOccasionCategorySlug)
    : [];
  const packageSlugs = Array.isArray(input.packageSlugs)
    ? Array.from(new Set(input.packageSlugs.map((s) => String(s).trim().toLowerCase()).filter((s) => s && s.length <= 40)))
    : [];
  const sortOrder = Math.min(1000, Math.max(-1000, Math.round(Number(input.sortOrder) || 0)));
  const active = input.active !== false;
  const featured = Boolean(input.featured);

  const patch = {
    slug,
    name,
    style,
    base_slug: baseSlug,
    description,
    features,
    image_url: imageUrl,
    accent,
    categories,
    package_slugs: packageSlugs,
    active,
    featured,
    sort_order: sortOrder,
  };

  try {
    const admin = createSupabaseAdminClient();
    if (input.id) {
      if (!isUuid(input.id)) return { ok: false, error: "Template not found." };
      const { data: existing } = await admin.from("templates").select("*").eq("id", input.id).maybeSingle();
      if (!existing) return { ok: false, error: "Template not found." };
      if (slug !== existing.slug) {
        const { data: clash } = await admin.from("templates").select("id").ilike("slug", slug).neq("id", input.id).maybeSingle();
        if (clash) return { ok: false, error: "Another template already uses that link." };
      }
      const { error } = await admin.from("templates").update(patch).eq("id", input.id);
      if (error) return { ok: false, error: "The template could not be saved. Please try again." };

      const changed: string[] = [];
      const check = (key: string, before: unknown, after: unknown) => {
        if (JSON.stringify(before ?? null) !== JSON.stringify(after ?? null)) changed.push(key);
      };
      check("slug", existing.slug, slug);
      check("name", existing.name, name);
      check("style", existing.style, style);
      check("base_slug", existing.base_slug, baseSlug);
      check("description", existing.description, description);
      check("features", existing.features, features);
      check("image_url", existing.image_url, imageUrl);
      check("accent", existing.accent, accent);
      check("categories", existing.categories, categories);
      check("package_slugs", existing.package_slugs, packageSlugs);
      check("active", existing.active, active);
      check("featured", existing.featured, featured);
      check("sort_order", existing.sort_order, sortOrder);

      await auditAs(session, "template.updated", "template", String(existing.id), { slug, changed });
      updateTag("templates");
      return { ok: true, id: String(existing.id) };
    }

    const { data: clash } = await admin.from("templates").select("id").ilike("slug", slug).maybeSingle();
    if (clash) return { ok: false, error: "A template with that link already exists." };

    const { data: inserted, error } = await admin.from("templates").insert(patch).select("id").single();
    if (error || !inserted) return { ok: false, error: "The template could not be created. Please try again." };
    await auditAs(session, "template.created", "template", String(inserted.id), {
      slug,
      name,
      base_slug: baseSlug,
      active,
      featured,
      package_slugs: packageSlugs,
    });
    updateTag("templates");
    return { ok: true, id: String(inserted.id) };
  } catch {
    return { ok: false, error: "The template could not be saved right now." };
  }
}

export async function previewBaseTemplate(slug: string): Promise<{ ok: true; name: string; style: string; accent: string; description: string } | { ok: false; error: string }> {
  const guard = await requireAdmin("templates.view");
  if (!guard.ok) return { ok: false, error: guard.error };
  const def = getTemplate(slug);
  return { ok: true, name: def.name, style: def.style, accent: def.accent, description: def.description };
}
