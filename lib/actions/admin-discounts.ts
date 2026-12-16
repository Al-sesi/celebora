"use server";

import { auditAs, requireAdmin } from "@/lib/admin";
import { majorToMinor } from "@/lib/currencies";
import { getPlatformSettings } from "@/lib/packages-server";
import { isUuid } from "@/lib/projects-server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export type DiscountSaveInput = {
  id?: string | null;
  code: string;
  description: string;
  type: string;
  /** Percent: 1–100. Fixed: major units in the platform default currency. */
  value: number;
  startsAt: string;
  expiresAt: string;
  maxUses: number | string;
  packageSlugs: string[];
  active: boolean;
};

export type DiscountSaveResult = { ok: true; id: string } | { ok: false; error: string };
export type AdminActionResult = { ok: true } | { ok: false; error: string };

function parseOptionalDate(value: string): { ok: true; iso: string | null } | { ok: false; error: string } {
  const raw = String(value ?? "").trim();
  if (!raw) return { ok: true, iso: null };
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return { ok: false, error: "Enter valid start and expiry dates." };
  return { ok: true, iso: date.toISOString() };
}

export async function saveDiscount(input: DiscountSaveInput): Promise<DiscountSaveResult> {
  const guard = await requireAdmin("discounts.manage");
  if (!guard.ok) return { ok: false, error: guard.error };
  const session = guard.session;

  const code = String(input.code ?? "").trim().toUpperCase();
  if (!/^[A-Z0-9][A-Z0-9_-]{2,39}$/.test(code)) {
    return { ok: false, error: "Use 3–40 letters, numbers, hyphens or underscores for the code." };
  }
  const type = input.type === "fixed" ? "fixed" : input.type === "percent" ? "percent" : "";
  if (!type) return { ok: false, error: "Choose a discount type." };

  const settings = await getPlatformSettings();
  let value: number;
  if (type === "percent") {
    const pct = Number(input.value);
    if (!Number.isFinite(pct) || pct < 1 || pct > 100 || Math.round(pct) !== pct) {
      return { ok: false, error: "A percentage discount must be a whole number from 1 to 100." };
    }
    value = pct;
  } else {
    const major = Number(input.value);
    if (!Number.isFinite(major) || major <= 0) return { ok: false, error: "Enter a fixed discount amount greater than zero." };
    value = majorToMinor(major, settings.defaultCurrency);
    if (value <= 0) return { ok: false, error: "Enter a fixed discount amount greater than zero." };
  }

  const starts = parseOptionalDate(input.startsAt);
  if (!starts.ok) return { ok: false, error: starts.error };
  const expires = parseOptionalDate(input.expiresAt);
  if (!expires.ok) return { ok: false, error: expires.error };
  if (starts.iso && expires.iso && new Date(expires.iso).getTime() <= new Date(starts.iso).getTime()) {
    return { ok: false, error: "The expiry date must be after the start date." };
  }

  let maxUses: number | null = null;
  if (input.maxUses !== "" && input.maxUses !== null && input.maxUses !== undefined) {
    const n = Number(input.maxUses);
    if (!Number.isFinite(n) || n < 1 || Math.round(n) !== n || n > 1_000_000) {
      return { ok: false, error: "Maximum uses must be a whole number of 1 or more, or blank for unlimited." };
    }
    maxUses = n;
  }

  const packageSlugs = Array.isArray(input.packageSlugs)
    ? Array.from(new Set(input.packageSlugs.map((s) => String(s).trim().toLowerCase()).filter((s) => s && s.length <= 40)))
    : [];

  const patch = {
    code,
    description: String(input.description ?? "").trim().slice(0, 300) || null,
    type,
    value,
    starts_at: starts.iso,
    expires_at: expires.iso,
    max_uses: maxUses,
    package_slugs: packageSlugs,
    active: input.active !== false,
  };

  try {
    const admin = createSupabaseAdminClient();
    if (input.id) {
      if (!isUuid(input.id)) return { ok: false, error: "Discount not found." };
      const { data: existing } = await admin.from("discounts").select("*").eq("id", input.id).maybeSingle();
      if (!existing) return { ok: false, error: "Discount not found." };
      if (code !== String(existing.code).toUpperCase()) {
        const { data: clash } = await admin.from("discounts").select("id").ilike("code", code).neq("id", input.id).maybeSingle();
        if (clash) return { ok: false, error: "Another discount already uses that code." };
      }
      const { error } = await admin.from("discounts").update(patch).eq("id", input.id);
      if (error) return { ok: false, error: "The discount could not be saved. Please try again." };

      const changed: string[] = [];
      const check = (key: string, before: unknown, after: unknown) => {
        if (JSON.stringify(before ?? null) !== JSON.stringify(after ?? null)) changed.push(key);
      };
      check("code", String(existing.code).toUpperCase(), code);
      check("description", existing.description, patch.description);
      check("type", existing.type, type);
      check("value", existing.value, value);
      check("starts_at", existing.starts_at, starts.iso);
      check("expires_at", existing.expires_at, expires.iso);
      check("max_uses", existing.max_uses, maxUses);
      check("package_slugs", existing.package_slugs, packageSlugs);
      check("active", existing.active, patch.active);
      await auditAs(session, "discount.updated", "discount", String(existing.id), { code, changed, value, type });
      return { ok: true, id: String(existing.id) };
    }

    const { data: clash } = await admin.from("discounts").select("id").ilike("code", code).maybeSingle();
    if (clash) return { ok: false, error: "A discount with that code already exists." };

    const { data: inserted, error } = await admin
      .from("discounts")
      .insert({ ...patch, created_by: session.profile.id })
      .select("id")
      .single();
    if (error || !inserted) return { ok: false, error: "The discount could not be created. Please try again." };
    await auditAs(session, "discount.created", "discount", String(inserted.id), { code, type, value, active: patch.active, package_slugs: packageSlugs });
    return { ok: true, id: String(inserted.id) };
  } catch {
    return { ok: false, error: "The discount could not be saved right now." };
  }
}

export async function setDiscountActive(input: { id: string; active: boolean }): Promise<AdminActionResult> {
  const guard = await requireAdmin("discounts.manage");
  if (!guard.ok) return { ok: false, error: guard.error };
  const session = guard.session;
  if (!isUuid(input.id)) return { ok: false, error: "Discount not found." };
  try {
    const admin = createSupabaseAdminClient();
    const { data: existing } = await admin.from("discounts").select("id, code, active").eq("id", input.id).maybeSingle();
    if (!existing) return { ok: false, error: "Discount not found." };
    const active = Boolean(input.active);
    const { error } = await admin.from("discounts").update({ active }).eq("id", input.id);
    if (error) return { ok: false, error: "The discount could not be updated. Please try again." };
    await auditAs(session, active ? "discount.activated" : "discount.deactivated", "discount", String(existing.id), { code: existing.code });
    return { ok: true };
  } catch {
    return { ok: false, error: "The discount could not be updated right now." };
  }
}

export async function deleteDiscount(input: { id: string }): Promise<AdminActionResult> {
  const guard = await requireAdmin("discounts.manage");
  if (!guard.ok) return { ok: false, error: guard.error };
  const session = guard.session;
  if (!isUuid(input.id)) return { ok: false, error: "Discount not found." };
  try {
    const admin = createSupabaseAdminClient();
    const { data: existing } = await admin.from("discounts").select("id, code, uses").eq("id", input.id).maybeSingle();
    if (!existing) return { ok: false, error: "Discount not found." };
    const { error } = await admin.from("discounts").delete().eq("id", input.id);
    if (error) return { ok: false, error: "The discount could not be deleted. Please try again." };
    await auditAs(session, "discount.deleted", "discount", String(existing.id), { code: existing.code, uses: existing.uses ?? 0 });
    return { ok: true };
  } catch {
    return { ok: false, error: "The discount could not be deleted right now." };
  }
}
