import { formatMoney } from "@/lib/currencies";
import { computeDiscountMinor } from "@/lib/packages";

export type PromotionDiscountType = "percent" | "fixed";

export type PromotionStatus = "draft" | "scheduled" | "active" | "expired" | "paused";

export const PROMOTION_STATUS_LABELS: Record<PromotionStatus, string> = {
  draft: "Draft",
  scheduled: "Scheduled",
  active: "Active",
  expired: "Expired",
  paused: "Paused",
};

export type PromotionItem = {
  packageSlug: string;
  originalMinor: number;
  discountedMinor: number;
  currency: string;
};

export type Promotion = {
  id: string;
  name: string;
  description: string;
  /** Short public label shown on the pricing card, e.g. "Limited-Time Offer". */
  message: string;
  discountType: PromotionDiscountType;
  discountValue: number;
  startsAt: string | null;
  expiresAt: string;
  /** Manual switch. False with no activatedAt = Draft; false after activation = Paused. */
  active: boolean;
  activatedAt: string | null;
  items: PromotionItem[];
  createdAt?: string;
  updatedAt?: string;
};

/** Promotion pricing resolved for one package at a point in server time. */
export type PublicPromotionPrice = {
  promotionId: string;
  promotionName: string;
  message: string;
  discountType: PromotionDiscountType;
  discountValue: number;
  badgeLabel: string;
  originalMinor: number;
  discountedMinor: number;
  savedMinor: number;
  currency: string;
  expiresAt: string;
};

export function promotionStatus(
  promo: Pick<Promotion, "active" | "activatedAt" | "startsAt" | "expiresAt">,
  now: Date = new Date(),
): PromotionStatus {
  const expires = new Date(promo.expiresAt).getTime();
  if (!Number.isFinite(expires) || expires <= now.getTime()) return "expired";
  if (!promo.active) return promo.activatedAt ? "paused" : "draft";
  if (promo.startsAt) {
    const starts = new Date(promo.startsAt).getTime();
    if (Number.isFinite(starts) && starts > now.getTime()) return "scheduled";
  }
  return "active";
}

/** Discounted price for a plan, derived from the discount rule (never trusted from the client). */
export function discountedPriceMinor(type: PromotionDiscountType, value: number, originalMinor: number): number {
  const original = Math.max(0, Math.round(originalMinor));
  const discount = computeDiscountMinor({ type, value }, original);
  return Math.max(0, original - discount);
}

export function promotionBadgeLabel(
  type: PromotionDiscountType,
  originalMinor: number,
  discountedMinor: number,
  currency: string,
): string {
  const original = Math.max(0, Math.round(originalMinor));
  const saved = Math.max(0, original - Math.round(discountedMinor));
  if (type === "percent") {
    const pct = original > 0 ? Math.round((saved / original) * 100) : 0;
    return `Save ${pct}%`;
  }
  return `Save ${formatMoney(saved, currency)}`;
}

/**
 * Resolves a promotion onto a package for public display or checkout. Returns
 * null unless the promotion is Active right now, covers the package, matches
 * its currency and actually lowers the price the customer would otherwise pay.
 */
export function resolvePromotionForPackage(
  promotions: Promotion[],
  packageSlug: string,
  packagePriceMinor: number,
  packageCurrency: string,
  now: Date = new Date(),
): PublicPromotionPrice | null {
  const price = Math.max(0, Math.round(packagePriceMinor));
  const currency = String(packageCurrency ?? "").toUpperCase();
  let best: PublicPromotionPrice | null = null;

  for (const promo of promotions) {
    if (promotionStatus(promo, now) !== "active") continue;
    const item = promo.items.find((entry) => entry.packageSlug === packageSlug);
    if (!item) continue;
    if (String(item.currency ?? "").toUpperCase() !== currency) continue;

    const original = Math.max(0, Math.round(item.originalMinor));
    const discounted = Math.max(0, Math.round(item.discountedMinor));
    if (original <= 0 || discounted >= original) continue;
    if (discounted >= price) continue;

    const saved = original - discounted;
    const candidate: PublicPromotionPrice = {
      promotionId: promo.id,
      promotionName: promo.name,
      message: promo.message || "Limited-Time Offer",
      discountType: promo.discountType,
      discountValue: promo.discountValue,
      badgeLabel: promotionBadgeLabel(promo.discountType, original, discounted, currency),
      originalMinor: original,
      discountedMinor: discounted,
      savedMinor: saved,
      currency,
      expiresAt: promo.expiresAt,
    };

    if (
      !best ||
      candidate.discountedMinor < best.discountedMinor ||
      (candidate.discountedMinor === best.discountedMinor &&
        new Date(candidate.expiresAt).getTime() < new Date(best.expiresAt).getTime())
    ) {
      best = candidate;
    }
  }

  return best;
}

export function resolvePromotionsByPackage(
  promotions: Promotion[],
  packages: { slug: string; price_minor: number; currency: string }[],
  now: Date = new Date(),
): Record<string, PublicPromotionPrice> {
  const result: Record<string, PublicPromotionPrice> = {};
  for (const pkg of packages) {
    const promo = resolvePromotionForPackage(promotions, pkg.slug, pkg.price_minor, pkg.currency, now);
    if (promo) result[pkg.slug] = promo;
  }
  return result;
}
