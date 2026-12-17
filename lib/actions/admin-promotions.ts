"use server";

import { auditAs, requireAdmin } from "@/lib/admin";
import { majorToMinor } from "@/lib/currencies";
import { getPlatformSettings } from "@/lib/packages-server";
import { discountedPriceMinor, type PromotionDiscountType } from "@/lib/promotions";
import { isUuid } from "@/lib/projects-server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export type PromotionPlanInput = {
  packageSlug: string;
  /** Original (strikethrough) price in major units of the package currency. */
  originalPrice: number;
};

export type PromotionSaveInput = {
  id?: string | null;
  name: string;
  message: string;
  description: string;
  discountType: string;
  /** Percent: whole number 1–100. Fixed: major units in the platform default currency. */
  discountValue: number;
  startsAt: string;
  expiresAt: string;
  active: boolean;
  plans: PromotionPlanInput[];
};

export type PromotionSaveResult = { ok: true; id: string } | { ok: false; error: string };
export type AdminActionResult = { ok: true } | { ok: false; error: string };

const MAX_MAJOR_PRICE = 100_000_000;

function parseDate(value: string, label: string): { ok: true; iso: string | null } | { ok: false; error: string } {
  const raw = String(value ?? "").trim();
  if (!raw) return { ok: true, iso: null };
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return { ok: false, error: `Enter a valid ${label}.` };
  return { ok: true, iso: date.toISOString() };
}

export async function savePromotion(input: PromotionSaveInput): Promise<PromotionSaveResult> {
  const guard = await requireAdmin("promotions.manage");
  if (!guard.ok) return { ok: false, error: guard.error };
  const session = guard.session;

  const name = String(input.name ?? "").trim().slice(0, 80);
  if (name.length < 2) return { ok: false, error: "Give the promotion a name of at least 2 characters." };

  const message = String(input.message ?? "").trim().slice(0, 60) || "Limited-Time Offer";
  const description = String(input.description ?? "").trim().slice(0, 300) || null;

  const discountType: PromotionDiscountType | null =
    input.discountType === "percent" ? "percent" : input.discountType === "fixed" ? "fixed" : null;
  if (!discountType) return { ok: false, error: "Choose a discount type." };

  const settings = await getPlatformSettings();
  const rawValue = Number(input.discountValue);
  let value: number;
  if (discountType === "percent") {
    if (!Number.isFinite(rawValue) || rawValue < 1 || rawValue > 100 || Math.round(rawValue) !== rawValue) {
      return { ok: false, error: "A percentage discount must be a whole number from 1 to 100." };
    }
    value = rawValue;
  } else {
    if (!Number.isFinite(rawValue) || rawValue <= 0 || rawValue > MAX_MAJOR_PRICE) {
      return { ok: false, error: "Enter a fixed discount amount greater than zero." };
    }
    value = majorToMinor(rawValue, settings.defaultCurrency);
    if (value <= 0) return { ok: false, error: "Enter a fixed discount amount greater than zero." };
  }

  const now = new Date();
  const starts = parseDate(input.startsAt, "start date");
  if (!starts.ok) return { ok: false, error: starts.error };
  const expires = parseDate(input.expiresAt, "expiry date");
  if (!expires.ok) return { ok: false, error: expires.error };
  if (!expires.iso) return { ok: false, error: "Set the date and time the promotion ends." };
  if (new Date(expires.iso).getTime() <= now.getTime()) {
    return { ok: false, error: "The expiry date and time must be in the future." };
  }
  if (starts.iso && new Date(expires.iso).getTime() <= new Date(starts.iso).getTime()) {
    return { ok: false, error: "The expiry date must be after the start date." };
  }

  try {
    const admin = createSupabaseAdminClient();
    const { data: packageRows, error: packageError } = await admin
      .from("packages")
      .select("slug, name, currency, status")
      .order("sort_order", { ascending: true });
    if (packageError || !Array.isArray(packageRows)) {
      return { ok: false, error: "The promotion could not be saved. Please try again." };
    }
    const packages = new Map(
      (packageRows as Record<string, unknown>[]).map((row) => [
        String(row.slug ?? ""),
        { name: String(row.name ?? ""), currency: String(row.currency ?? "NGN").toUpperCase(), status: String(row.status ?? "") },
      ]),
    );

    const seen = new Set<string>();
    const items: {
      package_slug: string;
      original_price_minor: number;
      discounted_price_minor: number;
      currency: string;
    }[] = [];

    for (const plan of Array.isArray(input.plans) ? input.plans : []) {
      const slug = String(plan?.packageSlug ?? "").trim().toLowerCase();
      if (!slug || seen.has(slug)) continue;
      seen.add(slug);
      const pkg = packages.get(slug);
      if (!pkg || pkg.status !== "active") {
        return { ok: false, error: "Only active packages can be included in a promotion." };
      }
      const originalMajor = Number(plan?.originalPrice);
      if (!Number.isFinite(originalMajor) || originalMajor <= 0 || originalMajor > MAX_MAJOR_PRICE) {
        return { ok: false, error: `Enter a valid original price for ${pkg.name || slug}.` };
      }
      const originalMinor = majorToMinor(originalMajor, pkg.currency);
      if (originalMinor <= 0) return { ok: false, error: `Enter a valid original price for ${pkg.name || slug}.` };
      const discountedMinor = discountedPriceMinor(discountType, value, originalMinor);
      if (discountedMinor >= originalMinor) {
        return { ok: false, error: `The discount must reduce the original price of ${pkg.name || slug}.` };
      }
      items.push({
        package_slug: slug,
        original_price_minor: originalMinor,
        discounted_price_minor: discountedMinor,
        currency: pkg.currency,
      });
    }
    if (items.length === 0) return { ok: false, error: "Select at least one package for this promotion." };

    const active = input.active === true;
    const nowIso = now.toISOString();

    if (input.id) {
      if (!isUuid(input.id)) return { ok: false, error: "Promotion not found." };
      const { data: existing } = await admin.from("promotions").select("*").eq("id", input.id).maybeSingle();
      if (!existing) return { ok: false, error: "Promotion not found." };

      const activatedAt = active ? ((existing.activated_at as string | null) ?? nowIso) : ((existing.activated_at as string | null) ?? null);
      const patch = {
        name,
        description,
        message,
        discount_type: discountType,
        value,
        starts_at: starts.iso,
        expires_at: expires.iso,
        active,
        activated_at: activatedAt,
      };
      const { error } = await admin.from("promotions").update(patch).eq("id", input.id);
      if (error) return { ok: false, error: "The promotion could not be saved. Please try again." };

      const { error: deleteError } = await admin.from("promotion_packages").delete().eq("promotion_id", input.id);
      if (deleteError) return { ok: false, error: "The promotion could not be saved. Please try again." };
      const { error: insertError } = await admin
        .from("promotion_packages")
        .insert(items.map((item) => ({ ...item, promotion_id: input.id })));
      if (insertError) return { ok: false, error: "The promotion could not be saved. Please try again." };

      const changed: string[] = [];
      const check = (key: string, before: unknown, after: unknown) => {
        if (JSON.stringify(before ?? null) !== JSON.stringify(after ?? null)) changed.push(key);
      };
      check("name", existing.name, name);
      check("description", existing.description, description);
      check("message", existing.message, message);
      check("discount_type", existing.discount_type, discountType);
      check("value", existing.value, value);
      check("starts_at", existing.starts_at, starts.iso);
      check("expires_at", existing.expires_at, expires.iso);
      check("active", existing.active, active);

      await auditAs(session, "promotion.updated", "promotion", String(existing.id), {
        name,
        discount_type: discountType,
        value,
        active,
        changed,
        plans: items.map((item) => ({
          package_slug: item.package_slug,
          original_price_minor: item.original_price_minor,
          discounted_price_minor: item.discounted_price_minor,
        })),
      });
      return { ok: true, id: String(existing.id) };
    }

    const { data: inserted, error } = await admin
      .from("promotions")
      .insert({
        name,
        description,
        message,
        discount_type: discountType,
        value,
        starts_at: starts.iso,
        expires_at: expires.iso,
        active,
        activated_at: active ? nowIso : null,
        created_by: session.profile.id,
      })
      .select("id")
      .single();
    if (error || !inserted) return { ok: false, error: "The promotion could not be created. Please try again." };

    const { error: insertError } = await admin
      .from("promotion_packages")
      .insert(items.map((item) => ({ ...item, promotion_id: inserted.id })));
    if (insertError) {
      await admin.from("promotions").delete().eq("id", inserted.id);
      return { ok: false, error: "The promotion could not be created. Please try again." };
    }

    await auditAs(session, "promotion.created", "promotion", String(inserted.id), {
      name,
      discount_type: discountType,
      value,
      active,
      starts_at: starts.iso,
      expires_at: expires.iso,
      plans: items.map((item) => ({
        package_slug: item.package_slug,
        original_price_minor: item.original_price_minor,
        discounted_price_minor: item.discounted_price_minor,
      })),
    });
    return { ok: true, id: String(inserted.id) };
  } catch {
    return { ok: false, error: "The promotion could not be saved right now." };
  }
}

export async function setPromotionActive(input: { id: string; active: boolean }): Promise<AdminActionResult> {
  const guard = await requireAdmin("promotions.manage");
  if (!guard.ok) return { ok: false, error: guard.error };
  const session = guard.session;
  if (!isUuid(input.id)) return { ok: false, error: "Promotion not found." };
  try {
    const admin = createSupabaseAdminClient();
    const { data: existing } = await admin
      .from("promotions")
      .select("id, name, active, activated_at, expires_at")
      .eq("id", input.id)
      .maybeSingle();
    if (!existing) return { ok: false, error: "Promotion not found." };

    const active = Boolean(input.active);
    const nowIso = new Date().toISOString();
    if (active && new Date(String(existing.expires_at)).getTime() <= Date.now()) {
      return { ok: false, error: "This promotion has expired. Edit its expiry date to run it again." };
    }

    const patch = {
      active,
      activated_at: active ? ((existing.activated_at as string | null) ?? nowIso) : ((existing.activated_at as string | null) ?? null),
    };
    const { error } = await admin.from("promotions").update(patch).eq("id", input.id);
    if (error) return { ok: false, error: "The promotion could not be updated. Please try again." };

    await auditAs(session, active ? "promotion.activated" : "promotion.paused", "promotion", String(existing.id), {
      name: existing.name,
    });
    return { ok: true };
  } catch {
    return { ok: false, error: "The promotion could not be updated right now." };
  }
}

export async function deletePromotion(input: { id: string }): Promise<AdminActionResult> {
  const guard = await requireAdmin("promotions.manage");
  if (!guard.ok) return { ok: false, error: guard.error };
  const session = guard.session;
  if (!isUuid(input.id)) return { ok: false, error: "Promotion not found." };
  try {
    const admin = createSupabaseAdminClient();
    const { data: existing } = await admin.from("promotions").select("id, name").eq("id", input.id).maybeSingle();
    if (!existing) return { ok: false, error: "Promotion not found." };
    const { error } = await admin.from("promotions").delete().eq("id", input.id);
    if (error) return { ok: false, error: "The promotion could not be deleted. Please try again." };
    await auditAs(session, "promotion.deleted", "promotion", String(existing.id), { name: existing.name });
    return { ok: true };
  } catch {
    return { ok: false, error: "The promotion could not be deleted right now." };
  }
}
