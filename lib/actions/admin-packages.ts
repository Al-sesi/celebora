"use server";

import { updateTag } from "next/cache";
import { auditAs, requireAdmin } from "@/lib/admin";
import { isCurrencyCode, majorToMinor } from "@/lib/currencies";
import { storageGbToBytes, type PackageStatus } from "@/lib/packages";
import { listPackages } from "@/lib/packages-server";
import { isUuid } from "@/lib/projects-server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export type PackageSaveInput = {
  id?: string | null;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  priceMajor: string | number;
  currency: string;
  billingNote: string;
  ctaLabel: string;
  features: string[];
  storageGb: string | number;
  hostingDurationDays: number;
  maxTemplates: number;
  rsvpEnabled: boolean;
  guestUploadsEnabled: boolean;
  galleryLimit: number;
  videoLimit: number;
  customDomainEnabled: boolean;
  maxEvents: number;
  status: string;
  featured: boolean;
  sortOrder: number;
};

export type PackageSaveResult = { ok: true; id: string } | { ok: false; error: string };

const STATUSES: PackageStatus[] = ["active", "inactive", "archived"];

function clampInt(value: unknown, min: number, max: number, fallback = min): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.round(num)));
}

export async function savePackage(input: PackageSaveInput): Promise<PackageSaveResult> {
  const guard = await requireAdmin("packages.manage");
  if (!guard.ok) return { ok: false, error: guard.error };
  const session = guard.session;

  const currency = String(input.currency ?? "").trim().toUpperCase();
  if (!isCurrencyCode(currency)) return { ok: false, error: "Choose a supported currency." };

  const name = String(input.name ?? "").trim().slice(0, 80);
  if (!name) return { ok: false, error: "Give the package a name." };

  const priceMajor = Number(input.priceMajor);
  if (!Number.isFinite(priceMajor) || priceMajor < 0 || priceMajor > 100_000_000) {
    return { ok: false, error: "Enter a valid price of 0 or more." };
  }
  const priceMinor = majorToMinor(priceMajor, currency);

  const storageGb = Number(input.storageGb);
  if (!Number.isFinite(storageGb) || storageGb < 0 || storageGb > 10_240) {
    return { ok: false, error: "Enter a storage allowance between 0 and 10,240 GB." };
  }
  const storageBytes = storageGbToBytes(storageGb);

  const status = String(input.status ?? "");
  if (!STATUSES.includes(status as PackageStatus)) return { ok: false, error: "Choose a valid package status." };

  const features = Array.isArray(input.features)
    ? input.features.map((f) => String(f).trim().slice(0, 180)).filter(Boolean).slice(0, 20)
    : [];

  const row = {
    name,
    tagline: String(input.tagline ?? "").trim().slice(0, 160),
    description: String(input.description ?? "").trim().slice(0, 600),
    price_minor: priceMinor,
    currency,
    billing_note: String(input.billingNote ?? "").trim().slice(0, 80) || "One-time payment",
    cta_label: String(input.ctaLabel ?? "").trim().slice(0, 60) || "Choose plan",
    features,
    storage_limit_bytes: storageBytes,
    hosting_duration_days: clampInt(input.hostingDurationDays, 0, 3650, 365),
    max_templates: clampInt(input.maxTemplates, 0, 100, 0),
    rsvp_enabled: Boolean(input.rsvpEnabled),
    guest_uploads_enabled: Boolean(input.guestUploadsEnabled),
    gallery_limit: clampInt(input.galleryLimit, 1, 10000, 60),
    video_limit: clampInt(input.videoLimit, 0, 1000, 0),
    custom_domain_enabled: Boolean(input.customDomainEnabled),
    max_events: clampInt(input.maxEvents, 1, 200, 1),
    status,
    featured: Boolean(input.featured),
    sort_order: clampInt(input.sortOrder, -1000, 1000, 0),
  };

  try {
    const admin = createSupabaseAdminClient();
    if (input.id) {
      if (!isUuid(input.id)) return { ok: false, error: "Package not found." };
      const { data: existing } = await admin.from("packages").select("*").eq("id", input.id).maybeSingle();
      if (!existing) return { ok: false, error: "Package not found." };

      // Profiles store the package slug on the plan; renaming it would orphan existing customers.
      const { error } = await admin.from("packages").update(row).eq("id", input.id);
      if (error) return { ok: false, error: "The package could not be saved. Please try again." };

      const changed: string[] = [];
      const check = (key: string, before: unknown, after: unknown) => {
        if (JSON.stringify(before ?? null) !== JSON.stringify(after ?? null)) changed.push(key);
      };
      check("name", existing.name, row.name);
      check("tagline", existing.tagline, row.tagline);
      check("description", existing.description, row.description);
      check("price_minor", existing.price_minor, row.price_minor);
      check("currency", existing.currency, row.currency);
      check("billing_note", existing.billing_note, row.billing_note);
      check("cta_label", existing.cta_label, row.cta_label);
      check("features", existing.features, row.features);
      check("storage_limit_bytes", existing.storage_limit_bytes, row.storage_limit_bytes);
      check("hosting_duration_days", existing.hosting_duration_days, row.hosting_duration_days);
      check("max_templates", existing.max_templates, row.max_templates);
      check("rsvp_enabled", existing.rsvp_enabled, row.rsvp_enabled);
      check("guest_uploads_enabled", existing.guest_uploads_enabled, row.guest_uploads_enabled);
      check("gallery_limit", existing.gallery_limit, row.gallery_limit);
      check("video_limit", existing.video_limit, row.video_limit);
      check("custom_domain_enabled", existing.custom_domain_enabled, row.custom_domain_enabled);
      check("max_events", existing.max_events, row.max_events);
      check("status", existing.status, row.status);
      check("featured", existing.featured, row.featured);
      check("sort_order", existing.sort_order, row.sort_order);

      const priceChanged = changed.includes("price_minor") || changed.includes("currency");
      await auditAs(session, "package.updated", "package", String(existing.id), {
        slug: existing.slug,
        changed,
        ...(priceChanged
          ? {
              price_change: {
                from_minor: existing.price_minor,
                to_minor: row.price_minor,
                from_currency: existing.currency,
                to_currency: row.currency,
              },
            }
          : {}),
      });
      updateTag("packages");
      return { ok: true, id: String(existing.id) };
    }

    const slug = String(input.slug ?? "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
    if (slug.length < 2) return { ok: false, error: "Give the package an identifier of at least 2 characters." };
    if (["none", "free", "archived"].includes(slug)) return { ok: false, error: "That identifier is reserved." };

    const existingPackages = await listPackages();
    if (existingPackages.some((p) => p.slug === slug)) {
      return { ok: false, error: "A package with that identifier already exists." };
    }

    const { data: inserted, error } = await admin
      .from("packages")
      .insert({ ...row, slug })
      .select("id")
      .single();
    if (error || !inserted) return { ok: false, error: "The package could not be created. Please try again." };
    await auditAs(session, "package.created", "package", String(inserted.id), {
      slug,
      name,
      price_minor: priceMinor,
      currency,
      status,
    });
    updateTag("packages");
    return { ok: true, id: String(inserted.id) };
  } catch {
    return { ok: false, error: "The package could not be saved right now." };
  }
}
