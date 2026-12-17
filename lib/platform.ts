import { DEFAULT_CURRENCY, SUPPORTED_CURRENCIES, isCurrencyCode } from "@/lib/currencies";
import {
  DRAFT_MAX_RETENTION_DAYS,
  DRAFT_RETENTION_DAYS,
  DRAFT_STORAGE_LIMIT_MB_DEFAULT,
  DRAFT_STORAGE_LIMIT_MB_MAX,
  DRAFT_STORAGE_LIMIT_MB_MIN,
} from "@/lib/drafts";

export type PlatformSettings = {
  platformName: string;
  tagline: string;
  contactEmail: string;
  contactPhone: string;
  contactLocation: string;
  pricingHeading: string;
  pricingDescription: string;
  pricingNote: string;
  pricingEyebrow: string;
  defaultCurrency: string;
  supportedCurrencies: string[];
  emailFrom: string;
  emailNotifications: {
    welcome: boolean;
    paymentSuccess: boolean;
    paymentFailed: boolean;
    websitePublished: boolean;
    rsvpReceived: boolean;
    guestContribution: boolean;
    storageWarning: boolean;
    packageExpiry: boolean;
    draftExpiring3d: boolean;
    draftExpiring24h: boolean;
    draftExpired: boolean;
  };
  customDomainTarget: string;
  hostingNote: string;
  /** Unpaid, unpublished drafts are permanently deleted after this many days (1–14). */
  draftRetentionDays: number;
  /** Temporary upload allowance for accounts without an active package, in MB. */
  draftStorageLimitMb: number;
  /** When on, publishing requires a verified package covering the chosen design. */
  publishRequiresPayment: boolean;
};

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  platformName: "Celebora",
  tagline: "Your special moments deserve a beautiful place.",
  contactEmail: "celebora01@gmail.com",
  contactPhone: "",
  contactLocation: "Online · Available everywhere",
  pricingEyebrow: "Packages",
  pricingHeading: "Three experiences, one beautiful celebration.",
  pricingDescription:
    "Choose the level of detail that suits your day. Every package begins with a website you will be proud to share with everyone you love.",
  pricingNote:
    "One-time payment per celebration. Prices are shown in Nigerian Naira; storage and hosting allowances are listed with each package.",
  defaultCurrency: DEFAULT_CURRENCY,
  supportedCurrencies: SUPPORTED_CURRENCIES,
  emailFrom: "Celebora <hello@celebora.com.ng>",
  emailNotifications: {
    welcome: true,
    paymentSuccess: true,
    paymentFailed: true,
    websitePublished: true,
    rsvpReceived: true,
    guestContribution: true,
    storageWarning: true,
    packageExpiry: true,
    draftExpiring3d: true,
    draftExpiring24h: true,
    draftExpired: true,
  },
  customDomainTarget: "cname.vercel-dns.com",
  hostingNote:
    "Websites stay online for the hosting period included in the package. When a package lapses, published websites remain readable while RSVP and uploads pause until the package is renewed.",
  draftRetentionDays: DRAFT_RETENTION_DAYS,
  draftStorageLimitMb: DRAFT_STORAGE_LIMIT_MB_DEFAULT,
  publishRequiresPayment: true,
};

export const SETTINGS_KEY = "platform";

export function readPlatformSettings(raw: unknown): PlatformSettings {
  const base = DEFAULT_PLATFORM_SETTINGS;
  if (!raw || typeof raw !== "object") return { ...base, emailNotifications: { ...base.emailNotifications } };
  const input = raw as Partial<PlatformSettings>;
  const notifications = { ...base.emailNotifications, ...(input.emailNotifications ?? {}) };
  const currencies = Array.isArray(input.supportedCurrencies)
    ? input.supportedCurrencies.map((c) => String(c).toUpperCase()).filter(isCurrencyCode)
    : base.supportedCurrencies;
  const supported = Array.from(new Set([...currencies, base.defaultCurrency, "NGN"]));
  const fallback = base.defaultCurrency;
  const def = isCurrencyCode(input.defaultCurrency) ? input.defaultCurrency : fallback;
  return {
    platformName: str(input.platformName, base.platformName, 60),
    tagline: str(input.tagline, base.tagline, 180),
    contactEmail: str(input.contactEmail, base.contactEmail, 120),
    contactPhone: str(input.contactPhone, base.contactPhone, 60),
    contactLocation: str(input.contactLocation, base.contactLocation, 120),
    pricingEyebrow: str(input.pricingEyebrow, base.pricingEyebrow, 40),
    pricingHeading: str(input.pricingHeading, base.pricingHeading, 120),
    pricingDescription: str(input.pricingDescription, base.pricingDescription, 400),
    pricingNote: str(input.pricingNote, base.pricingNote, 400),
    defaultCurrency: def,
    supportedCurrencies: supported,
    emailFrom: str(input.emailFrom, base.emailFrom, 160),
    emailNotifications: {
      welcome: notifications.welcome !== false,
      paymentSuccess: notifications.paymentSuccess !== false,
      paymentFailed: notifications.paymentFailed !== false,
      websitePublished: notifications.websitePublished !== false,
      rsvpReceived: notifications.rsvpReceived !== false,
      guestContribution: notifications.guestContribution !== false,
      storageWarning: notifications.storageWarning !== false,
      packageExpiry: notifications.packageExpiry !== false,
      draftExpiring3d: notifications.draftExpiring3d !== false,
      draftExpiring24h: notifications.draftExpiring24h !== false,
      draftExpired: notifications.draftExpired !== false,
    },
    customDomainTarget: str(input.customDomainTarget, base.customDomainTarget, 120),
    hostingNote: str(input.hostingNote, base.hostingNote, 500),
    draftRetentionDays: intInRange(input.draftRetentionDays, base.draftRetentionDays, 1, DRAFT_MAX_RETENTION_DAYS),
    draftStorageLimitMb: intInRange(input.draftStorageLimitMb, base.draftStorageLimitMb, DRAFT_STORAGE_LIMIT_MB_MIN, DRAFT_STORAGE_LIMIT_MB_MAX),
    publishRequiresPayment: input.publishRequiresPayment !== false,
  };
}

function str(value: unknown, fallback: string, max: number): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, max) : fallback;
}

function intInRange(value: unknown, fallback: number, min: number, max: number): number {
  const num = typeof value === "number" ? value : typeof value === "string" && value.trim() !== "" ? Number(value) : NaN;
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.round(num)));
}
