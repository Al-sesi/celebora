import { describe, expect, it } from "vitest";
import {
  ABANDONED_AFTER_MS,
  BYTES_PER_GB,
  DEFAULT_PACKAGES,
  FREE_ENTITLEMENTS,
  FREE_STORAGE_BYTES,
  bytesToGb,
  computeDiscountMinor,
  entitlementsFromPlan,
  formatDurationDays,
  formatStorageAllowance,
  isStalePending,
  normalizePackageSlug,
  priceLabelFor,
  resolveEffectivePlan,
  sanitiseCurrency,
  storageGbToBytes,
  storageUsageSummary,
  storageWarningLevel,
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

describe("storage limits", () => {
  const now = new Date("2026-12-15T12:00:00Z");
  const GB = 1_073_741_824;

  it("ships 5 GB, 15 GB and 30 GB allowances using 1 GB = 1,073,741,824 bytes", () => {
    expect(BYTES_PER_GB).toBe(GB);
    expect(CLASSIC.storage_limit_bytes).toBe(5 * GB);
    expect(PREMIUM.storage_limit_bytes).toBe(15 * GB);
    expect(LUXURY.storage_limit_bytes).toBe(30 * GB);
    expect(CLASSIC.storage_limit_bytes).toBe(5_368_709_120);
    expect(PREMIUM.storage_limit_bytes).toBe(16_106_127_360);
    expect(LUXURY.storage_limit_bytes).toBe(32_212_254_720);
    expect(storageGbToBytes(5)).toBe(5 * GB);
    expect(storageGbToBytes(15)).toBe(15 * GB);
    expect(storageGbToBytes(30)).toBe(30 * GB);
    expect(bytesToGb(CLASSIC.storage_limit_bytes)).toBe(5);
    expect(bytesToGb(PREMIUM.storage_limit_bytes)).toBe(15);
    expect(bytesToGb(LUXURY.storage_limit_bytes)).toBe(30);
  });

  it("lists the storage allowance in each package's features", () => {
    expect(CLASSIC.features.some((f) => f.includes("5 GB photo storage"))).toBe(true);
    expect(PREMIUM.features.some((f) => f.includes("15 GB photo storage"))).toBe(true);
    expect(LUXURY.features.some((f) => f.includes("30 GB photo storage"))).toBe(true);
  });

  it("formats storage allowances in GB and MB", () => {
    expect(formatStorageAllowance(5 * GB)).toBe("5 GB");
    expect(formatStorageAllowance(15 * GB)).toBe("15 GB");
    expect(formatStorageAllowance(30 * GB)).toBe("30 GB");
    expect(formatStorageAllowance(2.5 * GB)).toBe("2.5 GB");
    expect(formatStorageAllowance(100 * 1024 * 1024)).toBe("100 MB");
    expect(formatStorageAllowance(0)).toBe("0 MB");
  });

  it("applies each package's storage allowance to active subscribers", () => {
    const snapshot = (plan: string) => ({ plan, plan_status: "active", plan_expires_at: "2028-01-01T00:00:00Z" });
    expect(entitlementsFromPlan(snapshot("classic"), DEFAULT_PACKAGES, now).storageLimitBytes).toBe(5 * GB);
    expect(entitlementsFromPlan(snapshot("premium"), DEFAULT_PACKAGES, now).storageLimitBytes).toBe(15 * GB);
    expect(entitlementsFromPlan(snapshot("luxury"), DEFAULT_PACKAGES, now).storageLimitBytes).toBe(30 * GB);
    // Expired packages fall back to the 100 MB draft allowance.
    const expired = entitlementsFromPlan({ plan: "luxury", plan_status: "active", plan_expires_at: "2026-01-01T00:00:00Z" }, DEFAULT_PACKAGES, now);
    expect(expired.storageLimitBytes).toBe(FREE_STORAGE_BYTES);
  });

  it("flags warnings at 80% and critical at 95%", () => {
    const limit = 5 * GB;
    expect(storageWarningLevel(0, limit)).toBe(0);
    expect(storageWarningLevel(limit * 0.79, limit)).toBe(0);
    expect(storageWarningLevel(limit * 0.8, limit)).toBe(80);
    expect(storageWarningLevel(limit * 0.94, limit)).toBe(80);
    expect(storageWarningLevel(limit * 0.95, limit)).toBe(95);
    expect(storageWarningLevel(limit * 1.2, limit)).toBe(95);
    expect(storageWarningLevel(GB, 0)).toBe(0);
  });

  it("summarises used, remaining and status for the dashboard", () => {
    const limit = 5 * GB;
    const ok = storageUsageSummary(GB, limit);
    expect(ok.limitLabel).toBe("5 GB");
    expect(ok.remainingBytes).toBe(4 * GB);
    expect(ok.percent).toBe(20);
    expect(ok.status).toBe("ok");
    expect(ok.warningLevel).toBe(0);

    const warning = storageUsageSummary(Math.round(limit * 0.85), limit);
    expect(warning.status).toBe("warning");
    expect(warning.warningLevel).toBe(80);
    expect(warning.percent).toBe(85);

    const critical = storageUsageSummary(Math.round(limit * 0.97), limit);
    expect(critical.status).toBe("critical");
    expect(critical.warningLevel).toBe(95);

    const full = storageUsageSummary(limit, limit);
    expect(full.status).toBe("full");
    expect(full.remainingBytes).toBe(0);
    expect(full.remainingLabel).toBe("0 MB");
    expect(full.percent).toBe(100);

    const over = storageUsageSummary(limit * 2, limit);
    expect(over.status).toBe("full");
    expect(over.percent).toBe(100);
    expect(over.remainingBytes).toBe(0);

    const empty = storageUsageSummary(0, 0);
    expect(empty.percent).toBe(0);
    expect(empty.status).toBe("ok");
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
