import { describe, expect, it } from "vitest";
import {
  discountedPriceMinor,
  promotionBadgeLabel,
  promotionStatus,
  resolvePromotionForPackage,
  resolvePromotionsByPackage,
  type Promotion,
} from "@/lib/promotions";

const NOW = new Date("2026-06-10T12:00:00.000Z");
const PAST = "2026-06-01T00:00:00.000Z";
const FUTURE_START = "2026-06-12T00:00:00.000Z";
const FUTURE_END = "2026-06-15T00:00:00.000Z";

function makePromotion(overrides: Partial<Promotion> = {}): Promotion {
  return {
    id: "promo-1",
    name: "Launch offer",
    description: "",
    message: "Special Launch Discount",
    discountType: "percent",
    discountValue: 28,
    startsAt: null,
    expiresAt: FUTURE_END,
    active: true,
    activatedAt: PAST,
    items: [{ packageSlug: "premium", originalMinor: 2_500_000, discountedMinor: 1_800_000, currency: "NGN" }],
    ...overrides,
  };
}

describe("promotionStatus", () => {
  it("is draft when never activated", () => {
    expect(promotionStatus({ active: false, activatedAt: null, startsAt: null, expiresAt: FUTURE_END }, NOW)).toBe("draft");
  });

  it("is paused when deactivated after activation", () => {
    expect(promotionStatus({ active: false, activatedAt: PAST, startsAt: null, expiresAt: FUTURE_END }, NOW)).toBe("paused");
  });

  it("is scheduled when active but the start is in the future", () => {
    expect(promotionStatus({ active: true, activatedAt: PAST, startsAt: FUTURE_START, expiresAt: FUTURE_END }, NOW)).toBe("scheduled");
  });

  it("is active when active and inside the window", () => {
    expect(promotionStatus({ active: true, activatedAt: PAST, startsAt: PAST, expiresAt: FUTURE_END }, NOW)).toBe("active");
    expect(promotionStatus({ active: true, activatedAt: PAST, startsAt: null, expiresAt: FUTURE_END }, NOW)).toBe("active");
  });

  it("is expired at and after the expiry instant, regardless of the switch", () => {
    expect(promotionStatus({ active: true, activatedAt: PAST, startsAt: null, expiresAt: NOW.toISOString() }, NOW)).toBe("expired");
    expect(promotionStatus({ active: true, activatedAt: PAST, startsAt: null, expiresAt: PAST }, NOW)).toBe("expired");
    expect(promotionStatus({ active: false, activatedAt: PAST, startsAt: null, expiresAt: PAST }, NOW)).toBe("expired");
  });
});

describe("discountedPriceMinor and promotionBadgeLabel", () => {
  it("computes 28% off ₦25,000", () => {
    const discounted = discountedPriceMinor("percent", 28, 2_500_000);
    expect(discounted).toBe(1_800_000);
    expect(promotionBadgeLabel("percent", 2_500_000, discounted, "NGN")).toBe("Save 28%");
  });

  it("supports 100% off and never goes below zero", () => {
    expect(discountedPriceMinor("percent", 100, 2_500_000)).toBe(0);
    expect(discountedPriceMinor("fixed", 99_999_999, 2_500_000)).toBe(0);
  });

  it("computes a fixed discount and labels the amount saved", () => {
    const discounted = discountedPriceMinor("fixed", 700_000, 5_500_000);
    expect(discounted).toBe(4_800_000);
    expect(promotionBadgeLabel("fixed", 5_500_000, discounted, "NGN")).toBe("Save ₦7,000");
  });

  it("rounds the percentage badge from the actual prices", () => {
    expect(promotionBadgeLabel("percent", 2_500_000, 1_800_000, "NGN")).toBe("Save 28%");
  });
});

describe("resolvePromotionForPackage", () => {
  it("returns null when no promotions exist", () => {
    expect(resolvePromotionForPackage([], "premium", 5_500_000, "NGN", NOW)).toBeNull();
  });

  it("hides draft promotions", () => {
    const promo = makePromotion({ active: false, activatedAt: null });
    expect(resolvePromotionForPackage([promo], "premium", 5_500_000, "NGN", NOW)).toBeNull();
  });

  it("hides paused promotions", () => {
    const promo = makePromotion({ active: false, activatedAt: PAST });
    expect(resolvePromotionForPackage([promo], "premium", 5_500_000, "NGN", NOW)).toBeNull();
  });

  it("hides scheduled promotions before their start", () => {
    const promo = makePromotion({ startsAt: FUTURE_START });
    expect(resolvePromotionForPackage([promo], "premium", 5_500_000, "NGN", NOW)).toBeNull();
  });

  it("hides promotions at and after expiry", () => {
    expect(resolvePromotionForPackage([makePromotion({ expiresAt: NOW.toISOString() })], "premium", 5_500_000, "NGN", NOW)).toBeNull();
    expect(resolvePromotionForPackage([makePromotion({ expiresAt: PAST })], "premium", 5_500_000, "NGN", NOW)).toBeNull();
  });

  it("reveals active promotions only for included plans", () => {
    const promo = makePromotion();
    expect(resolvePromotionForPackage([promo], "classic", 2_500_000, "NGN", NOW)).toBeNull();
    const resolved = resolvePromotionForPackage([promo], "premium", 2_500_000, "NGN", NOW);
    expect(resolved).not.toBeNull();
    expect(resolved?.discountedMinor).toBe(1_800_000);
    expect(resolved?.originalMinor).toBe(2_500_000);
    expect(resolved?.savedMinor).toBe(700_000);
    expect(resolved?.badgeLabel).toBe("Save 28%");
    expect(resolved?.message).toBe("Special Launch Discount");
    expect(resolved?.expiresAt).toBe(FUTURE_END);
  });

  it("ignores promotions for a different currency", () => {
    const promo = makePromotion();
    expect(resolvePromotionForPackage([promo], "premium", 2_500_000, "USD", NOW)).toBeNull();
  });

  it("ignores promotions that do not lower the catalogue price", () => {
    const higher = makePromotion({
      items: [{ packageSlug: "premium", originalMinor: 2_500_000, discountedMinor: 2_500_000, currency: "NGN" }],
    });
    expect(resolvePromotionForPackage([higher], "premium", 2_500_000, "NGN", NOW)).toBeNull();
    const notCheaper = makePromotion({
      items: [{ packageSlug: "premium", originalMinor: 2_500_000, discountedMinor: 1_800_000, currency: "NGN" }],
    });
    expect(resolvePromotionForPackage([notCheaper], "premium", 1_800_000, "NGN", NOW)).toBeNull();
  });

  it("picks the lowest discounted price when multiple promotions are active", () => {
    const a = makePromotion({ id: "a" });
    const b = makePromotion({
      id: "b",
      items: [{ packageSlug: "premium", originalMinor: 2_500_000, discountedMinor: 1_500_000, currency: "NGN" }],
      expiresAt: "2026-06-20T00:00:00.000Z",
    });
    const resolved = resolvePromotionForPackage([a, b], "premium", 2_500_000, "NGN", NOW);
    expect(resolved?.promotionId).toBe("b");
    expect(resolved?.discountedMinor).toBe(1_500_000);
  });

  it("resolves per package and omits unaffected plans", () => {
    const promo = makePromotion({
      items: [
        { packageSlug: "premium", originalMinor: 2_500_000, discountedMinor: 1_800_000, currency: "NGN" },
        { packageSlug: "classic", originalMinor: 1_000_000, discountedMinor: 800_000, currency: "NGN" },
      ],
    });
    const map = resolvePromotionsByPackage(
      [promo],
      [
        { slug: "classic", price_minor: 1_000_000, currency: "NGN" },
        { slug: "premium", price_minor: 2_500_000, currency: "NGN" },
        { slug: "luxury", price_minor: 12_000_000, currency: "NGN" },
      ],
      NOW,
    );
    expect(Object.keys(map).sort()).toEqual(["classic", "premium"]);
    expect(map.classic.discountedMinor).toBe(800_000);
    expect(map.premium.discountedMinor).toBe(1_800_000);
  });
});
