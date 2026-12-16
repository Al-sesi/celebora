import { describe, expect, it } from "vitest";
import {
  ABANDONED_AFTER_MS,
  DEFAULT_PACKAGES,
  FREE_ENTITLEMENTS,
  FREE_STORAGE_BYTES,
  bytesToGb,
  computeDiscountMinor,
  entitlementsFromPlan,
  formatDurationDays,
  isStalePending,
  normalizePackageSlug,
  priceLabelFor,
  resolveEffectivePlan,
  sanitiseCurrency,
  storageGbToBytes,
  validateDiscountForPurchase,
  validatePackageSlug,
  type DiscountLike,
  type Package,
} from "@/lib/packages";

const PREMIUM = DEFAULT_PACKAGES.find((p) => p.slug === "premium") as Package;
const CLASSIC = DEFAULT_PACKAGES.find((p) => p.slug === "classic") as Package;
const LUXURY = DEFAULT_PACKAGES.find((p) => p.slug === "luxury") as Package;

function discount(overrides: Partial<DiscountLike> = {}): DiscountLike {
  return {
    code: "WELCOME10",
    type: "percent",
    value: 10,
    active: true,
    starts_at: null,
    expires_at: null,
    max_uses: null,
    package_slugs: [],
    ...overrides,
  };
}

describe("package catalogue", () => {
  it("seeds Classic, Premium and Luxury in minor units", () => {
    expect(DEFAULT_PACKAGES.map((p) => p.slug)).toEqual(["classic", "premium", "luxury"]);
    expect(CLASSIC.price_minor).toBe(2_500_000);
    expect(PREMIUM.price_minor).toBe(5_500_000);
    expect(LUXURY.price_minor).toBe(12_000_000);
    expect(PREMIUM.featured).toBe(true);
    expect(CLASSIC.rsvp_enabled).toBe(true);
    expect(CLASSIC.guest_uploads_enabled).toBe(false);
    expect(LUXURY.custom_domain_enabled).toBe(true);
  });

  it("formats durations and price labels", () => {
    expect(formatDurationDays(0)).toBe("");
    expect(formatDurationDays(365)).toBe("12 months");
    expect(formatDurationDays(730)).toBe("2 years");
    expect(formatDurationDays(1095)).toBe("3 years");
    expect(formatDurationDays(45)).toBe("45 days");
    expect(priceLabelFor({ price_minor: 0, currency: "NGN" })).toBe("Free");
    expect(priceLabelFor({ price_minor: 2_500_000, currency: "NGN" })).toContain("25,000");
  });

  it("normalises and validates package slugs", () => {
    expect(normalizePackageSlug("  Premium Plus!! ")).toBe("premium-plus");
    expect(normalizePackageSlug("---")).toBe("");
    expect(validatePackageSlug("premium")).toBeNull();
    expect(validatePackageSlug("")).toBeTruthy();
    expect(validatePackageSlug("a")).toBeTruthy();
    expect(validatePackageSlug("none")).toBeTruthy();
    expect(validatePackageSlug("free")).toBeTruthy();
    expect(validatePackageSlug("archived")).toBeTruthy();
  });

  it("converts between GB and bytes and sanitises currencies", () => {
    expect(storageGbToBytes(1)).toBe(1073741824);
    expect(storageGbToBytes(0)).toBe(0);
    expect(bytesToGb(5368709120)).toBe(5);
    expect(sanitiseCurrency("usd")).toBe("USD");
    expect(sanitiseCurrency("zzz")).toBe("NGN");
    expect(sanitiseCurrency("")).toBe("NGN");
  });
});

describe("resolveEffectivePlan", () => {
  const now = new Date("2026-12-15T12:00:00Z");

  it("returns none for empty or unknown plans", () => {
    expect(resolveEffectivePlan({ plan: null }, DEFAULT_PACKAGES, now)).toEqual({ status: "none", planSlug: "none", package: null });
    expect(resolveEffectivePlan({ plan: "none" }, DEFAULT_PACKAGES, now).status).toBe("none");
    expect(resolveEffectivePlan({ plan: "ghost", plan_status: "active" }, DEFAULT_PACKAGES, now).status).toBe("none");
  });

  it("treats a future expiry as active", () => {
    const result = resolveEffectivePlan(
      { plan: "premium", plan_status: "active", plan_expires_at: "2027-01-01T00:00:00Z" },
      DEFAULT_PACKAGES,
      now,
    );
    expect(result.status).toBe("active");
    expect(result.package?.slug).toBe("premium");
  });

  it("treats a past expiry as expired even if status still says active", () => {
    const result = resolveEffectivePlan(
      { plan: "classic", plan_status: "active", plan_expires_at: "2026-12-01T00:00:00Z" },
      DEFAULT_PACKAGES,
      now,
    );
    expect(result.status).toBe("expired");
    expect(result.package?.slug).toBe("classic");
  });

  it("honours cancelled status", () => {
    const result = resolveEffectivePlan(
      { plan: "luxury", plan_status: "cancelled", plan_expires_at: "2027-06-01T00:00:00Z" },
      DEFAULT_PACKAGES,
      now,
    );
    expect(result.status).toBe("cancelled");
  });

  it("accepts active plans without an expiry timestamp", () => {
    const result = resolveEffectivePlan({ plan: "classic", plan_status: "active" }, DEFAULT_PACKAGES, now);
    expect(result.status).toBe("active");
    expect(result.package?.slug).toBe("classic");
  });

  it("returns none when neither expiry nor active status is present", () => {
    expect(resolveEffectivePlan({ plan: "classic", plan_status: "none" }, DEFAULT_PACKAGES, now).status).toBe("none");
  });
});

describe("entitlementsFromPlan", () => {
  const now = new Date("2026-12-15T12:00:00Z");

  it("falls back to free draft limits without an active package", () => {
    const free = entitlementsFromPlan({ plan: "premium", plan_status: "active", plan_expires_at: "2026-01-01T00:00:00Z" }, DEFAULT_PACKAGES, now);
    expect(free).toEqual(FREE_ENTITLEMENTS);
    expect(free.active).toBe(false);
    expect(free.storageLimitBytes).toBe(FREE_STORAGE_BYTES);
    expect(free.rsvpEnabled).toBe(false);
  });

  it("copies limits from the active package", () => {
    const ent = entitlementsFromPlan(
      { plan: "premium", plan_status: "active", plan_started_at: "2026-12-01T00:00:00Z", plan_expires_at: "2028-12-01T00:00:00Z" },
      DEFAULT_PACKAGES,
      now,
    );
    expect(ent.active).toBe(true);
    expect(ent.planSlug).toBe("premium");
    expect(ent.planName).toBe("Premium");
    expect(ent.storageLimitBytes).toBe(PREMIUM.storage_limit_bytes);
    expect(ent.guestUploadsEnabled).toBe(true);
    expect(ent.galleryLimit).toBe(300);
    expect(ent.expiresAt).toBe("2028-12-01T00:00:00Z");
  });
});

describe("discounts", () => {
  const now = new Date("2026-12-15T12:00:00Z");

  it("computes percentage and fixed discounts with clamps", () => {
    expect(computeDiscountMinor({ type: "percent", value: 10 }, 5_500_000)).toBe(550_000);
    expect(computeDiscountMinor({ type: "percent", value: 150 }, 5_500_000)).toBe(5_500_000);
    expect(computeDiscountMinor({ type: "percent", value: -5 }, 5_500_000)).toBe(0);
    expect(computeDiscountMinor({ type: "fixed", value: 500_000 }, 5_500_000)).toBe(500_000);
    expect(computeDiscountMinor({ type: "fixed", value: 99_000_000 }, 5_500_000)).toBe(5_500_000);
    expect(computeDiscountMinor({ type: "percent", value: 15 }, 2_500_000)).toBe(375_000);
  });

  it("accepts a valid percentage code", () => {
    const result = validateDiscountForPurchase({ discount: discount(), packageSlug: "premium", priceMinor: 5_500_000, usesSoFar: 0, now });
    expect(result).toEqual({ ok: true, discountMinor: 550_000, finalMinor: 4_950_000 });
  });

  it("accepts a valid fixed code restricted to matching packages", () => {
    const result = validateDiscountForPurchase({
      discount: discount({ code: "LUXE1M", type: "fixed", value: 1_000_000, package_slugs: ["luxury", "premium"] }),
      packageSlug: "luxury",
      priceMinor: 12_000_000,
      usesSoFar: 3,
      now,
    });
    expect(result).toEqual({ ok: true, discountMinor: 1_000_000, finalMinor: 11_000_000 });
  });

  it("rejects missing, inactive, scheduled, expired, exhausted and mis-targeted codes", () => {
    const base = { packageSlug: "premium", priceMinor: 5_500_000, usesSoFar: 0, now };
    expect(validateDiscountForPurchase({ ...base, discount: null }).ok).toBe(false);
    expect(validateDiscountForPurchase({ ...base, discount: discount({ active: false }) }).ok).toBe(false);
    expect(validateDiscountForPurchase({ ...base, discount: discount({ starts_at: "2027-01-01T00:00:00Z" }) }).ok).toBe(false);
    expect(validateDiscountForPurchase({ ...base, discount: discount({ expires_at: "2026-12-01T00:00:00Z" }) }).ok).toBe(false);
    expect(validateDiscountForPurchase({ ...base, discount: discount({ max_uses: 5 }), usesSoFar: 5 }).ok).toBe(false);
    expect(validateDiscountForPurchase({ ...base, discount: discount({ package_slugs: ["luxury"] }) }).ok).toBe(false);
    expect(validateDiscountForPurchase({ ...base, discount: discount({ max_uses: 5 }), usesSoFar: 4 }).ok).toBe(true);
  });
});

describe("transaction status helper", () => {
  it("treats pending checkouts older than 30 minutes as stale", () => {
    const now = new Date("2026-12-15T12:00:00Z");
    const stale = new Date(now.getTime() - ABANDONED_AFTER_MS - 1000).toISOString();
    const fresh = new Date(now.getTime() - 5 * 60 * 1000).toISOString();
    expect(isStalePending("pending", stale, now)).toBe(true);
    expect(isStalePending("pending", fresh, now)).toBe(false);
    expect(isStalePending("success", stale, now)).toBe(false);
    expect(isStalePending("pending", null, now)).toBe(false);
  });
});
