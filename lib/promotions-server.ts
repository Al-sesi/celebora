import "server-only";

import type { Package } from "@/lib/packages";
import {
  resolvePromotionForPackage,
  type Promotion,
  type PromotionItem,
  type PublicPromotionPrice,
} from "@/lib/promotions";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

type Row = Record<string, unknown>;

function str(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function num(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function rowToPromotionItem(row: Row): PromotionItem {
  return {
    packageSlug: str(row.package_slug),
    originalMinor: Math.max(0, Math.round(num(row.original_price_minor))),
    discountedMinor: Math.max(0, Math.round(num(row.discounted_price_minor))),
    currency: str(row.currency, "NGN").toUpperCase(),
  };
}

export function rowToPromotion(row: Row, items: PromotionItem[]): Promotion {
  return {
    id: String(row.id ?? ""),
    name: str(row.name),
    description: str(row.description),
    message: str(row.message) || "Limited-Time Offer",
    discountType: row.discount_type === "fixed" ? "fixed" : "percent",
    discountValue: Math.max(0, Math.round(num(row.value))),
    startsAt: typeof row.starts_at === "string" ? row.starts_at : null,
    expiresAt: typeof row.expires_at === "string" ? row.expires_at : "",
    active: row.active === true,
    activatedAt: typeof row.activated_at === "string" ? row.activated_at : null,
    items,
    createdAt: typeof row.created_at === "string" ? row.created_at : undefined,
    updatedAt: typeof row.updated_at === "string" ? row.updated_at : undefined,
  };
}

/**
 * Reads promotions that could be live right now (switched on and not yet
 * expired). Deliberately uncached: status is derived per request from server
 * time so expiry and pausing take effect immediately.
 */
export async function listActivePromotions(now: Date = new Date()): Promise<Promotion[]> {
  try {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("promotions")
      .select("*")
      .eq("active", true)
      .gt("expires_at", now.toISOString())
      .order("created_at", { ascending: false })
      .limit(50);
    if (error || !Array.isArray(data) || data.length === 0) return [];

    const ids = data.map((row) => String(row.id));
    const { data: itemRows, error: itemsError } = await admin
      .from("promotion_packages")
      .select("*")
      .in("promotion_id", ids)
      .order("created_at", { ascending: true });
    if (itemsError) return [];

    const itemsByPromotion = new Map<string, PromotionItem[]>();
    for (const item of itemRows ?? []) {
      const promotionId = String(item.promotion_id);
      const list = itemsByPromotion.get(promotionId) ?? [];
      list.push(rowToPromotionItem(item as Row));
      itemsByPromotion.set(promotionId, list);
    }

    return data.map((row) => rowToPromotion(row as Row, itemsByPromotion.get(String(row.id)) ?? []));
  } catch {
    return [];
  }
}

/** Active promotion price for one package at checkout time, or null for normal pricing. */
export async function getActivePromotionForPackage(pkg: Package, now: Date = new Date()): Promise<PublicPromotionPrice | null> {
  const promotions = await listActivePromotions(now);
  return resolvePromotionForPackage(promotions, pkg.slug, pkg.price_minor, pkg.currency, now);
}
