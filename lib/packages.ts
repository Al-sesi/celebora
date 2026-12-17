import { DEFAULT_CURRENCY, formatMoney, isCurrencyCode } from "@/lib/currencies";
import { formatBytes } from "@/lib/format";

/** 1 GB is always 1,073,741,824 bytes (binary gigabytes). */
export const BYTES_PER_GB = 1024 * 1024 * 1024;
export const STORAGE_WARNING_RATIO = 0.8;
export const STORAGE_CRITICAL_RATIO = 0.95;

export type PackageStatus = "active" | "inactive" | "archived";

export type Package = {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  price_minor: number;
  currency: string;
  billing_note: string;
  cta_label: string;
  features: string[];
  storage_limit_bytes: number;
  hosting_duration_days: number;
  /** 0 means every template is available. */
  max_templates: number;
  rsvp_enabled: boolean;
  guest_uploads_enabled: boolean;
  gallery_limit: number;
  video_limit: number;
  custom_domain_enabled: boolean;
  max_events: number;
  status: PackageStatus;
  featured: boolean;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
};

export type PackageInput = Omit<Package, "id" | "created_at" | "updated_at">;

/** Defaults mirror the rows seeded by 0004_billing_admin.sql. Used only as a
 *  server-side fallback before Supabase is configured, never in components. */
export const DEFAULT_PACKAGES: Package[] = [
  {
    id: "default-classic",
    slug: "classic",
    name: "Classic",
    tagline: "Everything you need for a beautiful celebration page.",
    description:
      "A polished celebration website with the essentials — your story, photos, event details and RSVP.",
    price_minor: 2500000,
    currency: "NGN",
    billing_note: "One-time payment",
    cta_label: "Create Your Website",
    features: [
      "One beautifully designed celebration website",
      "Your story, photos and event details",
      "Up to 2 events in the schedule",
      "Unique shareable link with QR code",
      "RSVP and guest messages",
      "5 GB photo storage · online for 12 months",
    ],
    storage_limit_bytes: 5368709120,
    hosting_duration_days: 365,
    max_templates: 6,
    rsvp_enabled: true,
    guest_uploads_enabled: false,
    gallery_limit: 60,
    video_limit: 3,
    custom_domain_enabled: false,
    max_events: 2,
    status: "active",
    featured: false,
    sort_order: 1,
  },
  {
    id: "default-premium",
    slug: "premium",
    name: "Premium",
    tagline: "For celebrations with more to share.",
    description:
      "More designs, guest photo uploads, larger galleries and more events for multi-day celebrations.",
    price_minor: 5500000,
    currency: "NGN",
    billing_note: "One-time payment",
    cta_label: "Create Your Website",
    features: [
      "Everything in Classic",
      "Every classic and premium design",
      "Up to 8 events in the schedule",
      "Guest photo and video uploads with moderation",
      "Galleries up to 300 photos and 15 videos",
      "15 GB photo storage · online for 24 months",
    ],
    storage_limit_bytes: 16106127360,
    hosting_duration_days: 730,
    max_templates: 0,
    rsvp_enabled: true,
    guest_uploads_enabled: true,
    gallery_limit: 300,
    video_limit: 15,
    custom_domain_enabled: false,
    max_events: 8,
    status: "active",
    featured: true,
    sort_order: 2,
  },
  {
    id: "default-luxury",
    slug: "luxury",
    name: "Luxury",
    tagline: "The full, bespoke celebration experience.",
    description:
      "The complete digital memories platform: expanded media, custom domain and priority hosting.",
    price_minor: 12000000,
    currency: "NGN",
    billing_note: "One-time payment",
    cta_label: "Create Your Website",
    features: [
      "Everything in Premium",
      "Every design, including the luxury collection",
      "Custom domain support",
      "Galleries up to 2,000 photos and 100 videos",
      "Up to 30 events in the schedule",
      "30 GB photo storage · online for 36 months",
      "Priority assistance throughout",
    ],
    storage_limit_bytes: 32212254720,
    hosting_duration_days: 1095,
    max_templates: 0,
    rsvp_enabled: true,
    guest_uploads_enabled: true,
    gallery_limit: 2000,
    video_limit: 100,
    custom_domain_enabled: true,
    max_events: 30,
    status: "active",
    featured: false,
    sort_order: 3,
  },
];

export type Entitlements = {
  /** True when a paid, unexpired package is attached to the account. */
  active: boolean;
  planSlug: string;
  planName: string;
  startedAt: string | null;
  expiresAt: string | null;
  storageLimitBytes: number;
  hostingDurationDays: number;
  maxTemplates: number;
  rsvpEnabled: boolean;
  guestUploadsEnabled: boolean;
  galleryLimit: number;
  videoLimit: number;
  customDomainEnabled: boolean;
  maxEvents: number;
};

export const FREE_STORAGE_BYTES = 100 * 1024 * 1024;

/** Limits while drafting without a paid package. Publishing requires a package. */
export const FREE_ENTITLEMENTS: Entitlements = {
  active: false,
  planSlug: "none",
  planName: "Free draft",
  startedAt: null,
  expiresAt: null,
  storageLimitBytes: FREE_STORAGE_BYTES,
  hostingDurationDays: 0,
  maxTemplates: 4,
  rsvpEnabled: false,
  guestUploadsEnabled: false,
  galleryLimit: 6,
  videoLimit: 0,
  customDomainEnabled: false,
  maxEvents: 1,
};

export type PlanSnapshot = {
  plan: string | null | undefined;
  plan_status?: string | null;
  plan_started_at?: string | null;
  plan_expires_at?: string | null;
};

export type EffectivePlan = {
  status: "none" | "active" | "expired" | "cancelled";
  planSlug: string;
  package: Package | null;
};

/** Pure resolution of a profile's plan against the package catalogue and clock. */
export function resolveEffectivePlan(profile: PlanSnapshot, packages: Package[], now: Date = new Date()): EffectivePlan {
  const slug = (profile.plan ?? "").trim();
  const pkg = packages.find((p) => p.slug === slug) ?? null;
  if (!slug || slug === "none" || !pkg) {
    return { status: "none", planSlug: "none", package: null };
  }
  if (profile.plan_status === "cancelled") {
    return { status: "cancelled", planSlug: slug, package: pkg };
  }
  if (profile.plan_expires_at) {
    const expires = new Date(profile.plan_expires_at).getTime();
    if (Number.isFinite(expires) && expires <= now.getTime()) {
      return { status: "expired", planSlug: slug, package: pkg };
    }
  } else if (profile.plan_status !== "active") {
    return { status: "none", planSlug: "none", package: null };
  }
  return { status: "active", planSlug: slug, package: pkg };
}

export function entitlementsFromPlan(profile: PlanSnapshot, packages: Package[], now: Date = new Date()): Entitlements {
  const effective = resolveEffectivePlan(profile, packages, now);
  if (effective.status !== "active" || !effective.package) {
    return { ...FREE_ENTITLEMENTS };
  }
  const pkg = effective.package;
  return {
    active: true,
    planSlug: pkg.slug,
    planName: pkg.name,
    startedAt: profile.plan_started_at ?? null,
    expiresAt: profile.plan_expires_at ?? null,
    storageLimitBytes: pkg.storage_limit_bytes,
    hostingDurationDays: pkg.hosting_duration_days,
    maxTemplates: pkg.max_templates,
    rsvpEnabled: pkg.rsvp_enabled,
    guestUploadsEnabled: pkg.guest_uploads_enabled,
    galleryLimit: pkg.gallery_limit,
    videoLimit: pkg.video_limit,
    customDomainEnabled: pkg.custom_domain_enabled,
    maxEvents: pkg.max_events,
  };
}

export function formatDurationDays(days: number): string {
  if (!days || days <= 0) return "";
  if (days % 365 === 0) return days === 365 ? "12 months" : `${days / 365} years`;
  if (days % 30 === 0) return `${days / 30} months`;
  return `${days} day${days === 1 ? "" : "s"}`;
}

export function priceLabelFor(pkg: Pick<Package, "price_minor" | "currency">): string {
  if (pkg.price_minor <= 0) return "Free";
  return formatMoney(pkg.price_minor, pkg.currency);
}

export function normalizePackageSlug(input: string): string {
  return String(input ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

export function validatePackageSlug(slug: string): string | null {
  if (!slug) return "Give the package a short identifier.";
  if (slug.length < 2) return "The identifier must be at least 2 characters.";
  if (["none", "free", "archived"].includes(slug)) return "That identifier is reserved.";
  return null;
}

export function sanitiseCurrency(value: string): string {
  const code = String(value ?? "").trim().toUpperCase();
  return isCurrencyCode(code) ? code : DEFAULT_CURRENCY;
}

export function storageGbToBytes(gb: number): number {
  return Math.max(0, Math.round((Number(gb) || 0) * BYTES_PER_GB));
}

export function bytesToGb(bytes: number): number {
  return Math.round(((Number(bytes) || 0) / BYTES_PER_GB) * 100) / 100;
}

/** Formats a storage allowance for display: "5 GB", "2.5 GB", "100 MB". */
export function formatStorageAllowance(bytes: number): string {
  const value = Math.max(0, Number(bytes) || 0);
  if (value <= 0) return "0 MB";
  if (value < BYTES_PER_GB) {
    const mb = value / (1024 * 1024);
    return `${Number.isInteger(mb) ? mb : Math.round(mb * 10) / 10} MB`;
  }
  return `${bytesToGb(value)} GB`;
}

export type StorageWarningLevel = 0 | 80 | 95;

/** 0 = comfortable, 80 = approaching the limit, 95 = almost full. */
export function storageWarningLevel(usedBytes: number, limitBytes: number): StorageWarningLevel {
  const limit = Math.max(0, Number(limitBytes) || 0);
  if (limit <= 0) return 0;
  const ratio = Math.max(0, Number(usedBytes) || 0) / limit;
  if (ratio >= STORAGE_CRITICAL_RATIO) return 95;
  if (ratio >= STORAGE_WARNING_RATIO) return 80;
  return 0;
}

export type StorageSummary = {
  usedBytes: number;
  limitBytes: number;
  remainingBytes: number;
  percent: number;
  usedLabel: string;
  limitLabel: string;
  remainingLabel: string;
  warningLevel: StorageWarningLevel;
  status: "ok" | "warning" | "critical" | "full";
};

/** Used / remaining / warning state for the dashboard and billing storage indicator. */
export function storageUsageSummary(usedBytes: number, limitBytes: number): StorageSummary {
  const used = Math.max(0, Math.round(Number(usedBytes) || 0));
  const limit = Math.max(0, Math.round(Number(limitBytes) || 0));
  const remaining = Math.max(0, limit - used);
  const percent = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  const level = storageWarningLevel(used, limit);
  const status: StorageSummary["status"] =
    limit > 0 && used >= limit ? "full" : level === 95 ? "critical" : level === 80 ? "warning" : "ok";
  return {
    usedBytes: used,
    limitBytes: limit,
    remainingBytes: remaining,
    percent,
    usedLabel: formatBytes(used),
    limitLabel: formatStorageAllowance(limit),
    remainingLabel: formatBytes(remaining),
    warningLevel: level,
    status,
  };
}

/* ---------------------------------------------------------------------------
   Discounts (pure maths shared by checkout, tests and admin previews)
--------------------------------------------------------------------------- */
export type DiscountLike = {
  code: string;
  type: "percent" | "fixed";
  value: number;
  active: boolean;
  starts_at: string | null;
  expires_at: string | null;
  max_uses: number | null;
  package_slugs: string[];
};

export type DiscountValidation =
  | { ok: true; discountMinor: number; finalMinor: number }
  | { ok: false; error: string };

export function computeDiscountMinor(
  discount: Pick<DiscountLike, "type" | "value">,
  priceMinor: number,
): number {
  const price = Math.max(0, Math.round(priceMinor));
  if (discount.type === "percent") {
    const pct = Math.min(100, Math.max(0, Math.round(discount.value)));
    return Math.min(price, Math.round((price * pct) / 100));
  }
  return Math.min(price, Math.max(0, Math.round(discount.value)));
}

export function validateDiscountForPurchase(input: {
  discount: DiscountLike | null;
  packageSlug: string;
  priceMinor: number;
  usesSoFar: number;
  now?: Date;
}): DiscountValidation {
  const { discount, packageSlug, priceMinor, usesSoFar } = input;
  const now = input.now ?? new Date();
  if (!discount) return { ok: false, error: "That discount code is not valid." };
  if (!discount.active) return { ok: false, error: "That discount code is no longer active." };
  const code = discount.code;
  if (discount.starts_at) {
    const start = new Date(discount.starts_at).getTime();
    if (Number.isFinite(start) && start > now.getTime()) {
      return { ok: false, error: `Discount code ${code} is not active yet.` };
    }
  }
  if (discount.expires_at) {
    const end = new Date(discount.expires_at).getTime();
    if (Number.isFinite(end) && end <= now.getTime()) {
      return { ok: false, error: `Discount code ${code} has expired.` };
    }
  }
  if (discount.max_uses !== null && discount.max_uses !== undefined && usesSoFar >= discount.max_uses) {
    return { ok: false, error: `Discount code ${code} has reached its usage limit.` };
  }
  if (Array.isArray(discount.package_slugs) && discount.package_slugs.length > 0 && !discount.package_slugs.includes(packageSlug)) {
    return { ok: false, error: `Discount code ${code} does not apply to this package.` };
  }
  const discountMinor = computeDiscountMinor(discount, priceMinor);
  return { ok: true, discountMinor, finalMinor: Math.max(0, priceMinor - discountMinor) };
}

/* ---------------------------------------------------------------------------
   Transaction status helpers
--------------------------------------------------------------------------- */
export type TransactionStatus = "pending" | "success" | "failed" | "abandoned" | "refunded";

export const STATUS_LABELS: Record<TransactionStatus, string> = {
  pending: "Pending",
  success: "Successful",
  failed: "Failed",
  abandoned: "Abandoned",
  refunded: "Refunded",
};

/** Pending checkouts older than this are shown/treated as abandoned. */
export const ABANDONED_AFTER_MS = 30 * 60 * 1000;

export function isStalePending(status: string, createdAt: string | null | undefined, now: Date = new Date()): boolean {
  if (status !== "pending" || !createdAt) return false;
  const created = new Date(createdAt).getTime();
  if (!Number.isFinite(created)) return false;
  return now.getTime() - created > ABANDONED_AFTER_MS;
}
