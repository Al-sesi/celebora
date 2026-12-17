import { describe, expect, it } from "vitest";
import {
  DRAFT_RETENTION_DAYS,
  DRAFT_STORAGE_LIMIT_MB_DEFAULT,
  PUBLISH_STATE_LABELS,
  draftExpiresAt,
  draftReminderEmailKey,
  draftReminderMarkerColumn,
  draftReminderStage,
  draftRemaining,
  draftStorageLimitBytesFromMb,
  isExpiryExempt,
  isPublishState,
  projectDisplayState,
} from "@/lib/drafts";
import { DEFAULT_PACKAGES, type Package } from "@/lib/packages";
import {
  canPublishTemplateWithPlan,
  packageRankForSlug,
  requiredPackageSlugForTemplate,
} from "@/lib/publish-access";
import { DEFAULT_PLATFORM_SETTINGS, readPlatformSettings } from "@/lib/platform";

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

describe("draft expiry math", () => {
  it("expires exactly 14 days (336 hours) after creation", () => {
    const created = "2026-12-01T10:00:00.000Z";
    expect(DRAFT_RETENTION_DAYS).toBe(14);
    expect(draftExpiresAt(created)).toBe("2026-12-15T10:00:00.000Z");
    expect(new Date(draftExpiresAt(created)).getTime() - new Date(created).getTime()).toBe(336 * HOUR_MS);
  });

  it("clamps configured retention between 1 and 14 days", () => {
    const created = "2026-12-01T10:00:00.000Z";
    expect(draftExpiresAt(created, 30)).toBe("2026-12-15T10:00:00.000Z");
    expect(draftExpiresAt(created, 0)).toBe("2026-12-02T10:00:00.000Z");
    expect(draftExpiresAt(created, 7)).toBe("2026-12-08T10:00:00.000Z");
    expect(draftExpiresAt("not a date")).toBe("");
  });

  it("derives remaining time labels from an expiry timestamp", () => {
    const expiresAt = "2026-12-15T10:00:00.000Z";
    const now = new Date("2026-12-12T10:00:00.000Z").getTime();
    const threeDays = draftRemaining(expiresAt, now);
    expect(threeDays?.days).toBe(3);
    expect(threeDays?.shortLabel).toBe("3 days left");
    expect(threeDays?.leftPhrase).toBe("3 days");
    expect(threeDays?.dateLabel).toContain("UTC");
    expect(threeDays?.expired).toBe(false);

    const almostDay = draftRemaining(expiresAt, new Date("2026-12-14T11:00:00.000Z").getTime());
    expect(almostDay?.days).toBe(0);
    expect(almostDay?.shortLabel).toBe("23 hours left");
    expect(almostDay?.leftPhrase).toBe("23 hours");

    const minutes = draftRemaining(expiresAt, new Date("2026-12-15T09:48:00.000Z").getTime());
    expect(minutes?.shortLabel).toBe("12 min left");
    expect(minutes?.leftPhrase).toBe("12 minutes");

    const expired = draftRemaining(expiresAt, new Date("2026-12-15T10:00:01.000Z").getTime());
    expect(expired?.expired).toBe(true);
    expect(expired?.msLeft).toBe(0);
    expect(expired?.shortLabel).toBe("Expired");
    expect(draftRemaining(null, now)).toBeNull();
  });

  it("picks the reminder stage from the time left and sent markers", () => {
    const now = new Date("2026-12-01T10:00:00.000Z").getTime();
    const at = (msLeft: number) => new Date(now + msLeft).toISOString();
    expect(draftReminderStage(at(10 * DAY_MS), now)).toBeNull();
    expect(draftReminderStage(at(4 * DAY_MS), now)).toBeNull();
    expect(draftReminderStage(at(3 * DAY_MS), now)).toBe("3d");
    expect(draftReminderStage(at(2 * DAY_MS), now)).toBe("3d");
    expect(draftReminderStage(at(2 * DAY_MS), now, { threeDaySent: true })).toBeNull();
    expect(draftReminderStage(at(25 * HOUR_MS), now, { threeDaySent: true })).toBeNull();
    expect(draftReminderStage(at(25 * HOUR_MS), now)).toBe("3d");
    expect(draftReminderStage(at(20 * HOUR_MS), now, { threeDaySent: true })).toBe("24h");
    expect(draftReminderStage(at(12 * HOUR_MS), now, { threeDaySent: true })).toBe("24h");
    expect(draftReminderStage(at(12 * HOUR_MS), now, { threeDaySent: true, daySent: true })).toBeNull();
    expect(draftReminderStage(at(0), now)).toBe("expired");
    expect(draftReminderStage(at(-HOUR_MS), now)).toBe("expired");
    expect(draftReminderStage(null, now)).toBeNull();
  });

  it("maps reminder stages to email keys and marker columns", () => {
    expect(draftReminderEmailKey("3d")).toBe("draft_expiring_3d");
    expect(draftReminderEmailKey("24h")).toBe("draft_expiring_24h");
    expect(draftReminderEmailKey("expired")).toBe("draft_expired");
    expect(draftReminderMarkerColumn("3d")).toBe("draft_reminder_3d_sent_at");
    expect(draftReminderMarkerColumn("24h")).toBe("draft_reminder_24h_sent_at");
  });

  it("treats published and previously published projects as exempt", () => {
    expect(isExpiryExempt({ status: "published", published_at: null })).toBe(true);
    expect(isExpiryExempt({ status: "draft", published_at: "2026-12-10T00:00:00Z" })).toBe(true);
    expect(isExpiryExempt({ status: "draft", published_at: null })).toBe(false);
  });

  it("derives user-facing lifecycle states", () => {
    expect(projectDisplayState({ status: "published", published_at: "2026-12-10T00:00:00Z" })).toBe("published");
    expect(projectDisplayState({ status: "draft", published_at: "2026-12-10T00:00:00Z", publish_state: "paid" })).toBe("unpublished");
    expect(projectDisplayState({ status: "draft", published_at: null, publish_state: "paid" })).toBe("paid");
    expect(projectDisplayState({ status: "draft", published_at: null, publish_state: "awaiting_payment" })).toBe("awaiting_payment");
    expect(projectDisplayState({ status: "draft", published_at: null, publish_state: "unpublished" })).toBe("draft");
    expect(projectDisplayState({ status: "draft", published_at: null, publish_state: null })).toBe("draft");
    expect(Object.values(PUBLISH_STATE_LABELS)).toEqual(["Draft", "Awaiting payment", "Paid", "Published", "Unpublished"]);
    expect(isPublishState("published")).toBe(true);
    expect(isPublishState("deleted")).toBe(false);
  });

  it("sizes draft storage allowances in MB with clamps", () => {
    expect(draftStorageLimitBytesFromMb(DRAFT_STORAGE_LIMIT_MB_DEFAULT)).toBe(100 * 1024 * 1024);
    expect(draftStorageLimitBytesFromMb(1)).toBe(10 * 1024 * 1024);
    expect(draftStorageLimitBytesFromMb(99999)).toBe(2048 * 1024 * 1024);
    expect(draftStorageLimitBytesFromMb(Number.NaN)).toBe(DRAFT_STORAGE_LIMIT_MB_DEFAULT * 1024 * 1024);
  });
});

describe("publish access hierarchy", () => {
  const packages = DEFAULT_PACKAGES;

  it("ranks packages Classic → Premium → Luxury", () => {
    expect(packageRankForSlug("classic", packages)).toBe(0);
    expect(packageRankForSlug("premium", packages)).toBe(1);
    expect(packageRankForSlug("luxury", packages)).toBe(2);
    expect(packageRankForSlug("unknown", packages)).toBe(-1);
  });

  it("resolves the required package slug for a template", () => {
    expect(requiredPackageSlugForTemplate({ packages: [] }, packages)).toBe("classic");
    expect(requiredPackageSlugForTemplate(null, packages)).toBe("classic");
    expect(requiredPackageSlugForTemplate({ packages: ["luxury"] }, packages)).toBe("luxury");
    expect(requiredPackageSlugForTemplate({ packages: ["luxury", "premium"] }, packages)).toBe("premium");
    expect(requiredPackageSlugForTemplate({ packageSlugs: ["classic", "premium"] }, packages)).toBe("classic");
  });

  it("blocks publishing for accounts without an active package", () => {
    const result = canPublishTemplateWithPlan({ active: false, planSlug: "none" }, { packages: ["premium"] }, packages);
    expect(result).toEqual({ ok: false, requiredSlug: "premium", requiredName: "Premium" });
  });

  it("allows each tier to publish its own and lower-ranked designs", () => {
    const classic = { active: true, planSlug: "classic" };
    const premium = { active: true, planSlug: "premium" };
    const luxury = { active: true, planSlug: "luxury" };
    expect(canPublishTemplateWithPlan(classic, { packages: ["classic"] }, packages).ok).toBe(true);
    expect(canPublishTemplateWithPlan(classic, { packages: ["premium"] }, packages)).toMatchObject({ ok: false, requiredSlug: "premium" });
    expect(canPublishTemplateWithPlan(classic, { packages: ["luxury"] }, packages)).toMatchObject({ ok: false, requiredSlug: "luxury" });
    expect(canPublishTemplateWithPlan(premium, { packages: ["classic"] }, packages).ok).toBe(true);
    expect(canPublishTemplateWithPlan(premium, { packages: ["premium"] }, packages).ok).toBe(true);
    expect(canPublishTemplateWithPlan(premium, { packages: ["luxury"] }, packages)).toMatchObject({ ok: false, requiredSlug: "luxury" });
    expect(canPublishTemplateWithPlan(luxury, { packages: ["classic"] }, packages).ok).toBe(true);
    expect(canPublishTemplateWithPlan(luxury, { packages: ["premium"] }, packages).ok).toBe(true);
    expect(canPublishTemplateWithPlan(luxury, { packages: ["luxury"] }, packages).ok).toBe(true);
  });

  it("lets any active package publish designs with no package restriction", () => {
    expect(canPublishTemplateWithPlan({ active: true, planSlug: "classic" }, { packages: [] }, packages).ok).toBe(true);
    expect(canPublishTemplateWithPlan({ active: true, planSlug: "classic" }, undefined, packages).ok).toBe(true);
  });

  it("falls back to explicit membership when a template references unknown packages", () => {
    const custom: Package[] = packages.map((p) => ({ ...p }));
    expect(canPublishTemplateWithPlan({ active: true, planSlug: "premium" }, { packages: ["vip"] }, custom).ok).toBe(false);
    expect(canPublishTemplateWithPlan({ active: true, planSlug: "vip" }, { packages: ["vip"] }, custom).ok).toBe(true);
  });
});

describe("platform draft and publishing settings", () => {
  it("defaults to 14-day retention, 100 MB draft storage and payment before publishing", () => {
    expect(DEFAULT_PLATFORM_SETTINGS.draftRetentionDays).toBe(14);
    expect(DEFAULT_PLATFORM_SETTINGS.draftStorageLimitMb).toBe(100);
    expect(DEFAULT_PLATFORM_SETTINGS.publishRequiresPayment).toBe(true);
    expect(DEFAULT_PLATFORM_SETTINGS.emailNotifications.draftExpiring3d).toBe(true);
    expect(DEFAULT_PLATFORM_SETTINGS.emailNotifications.draftExpiring24h).toBe(true);
    expect(DEFAULT_PLATFORM_SETTINGS.emailNotifications.draftExpired).toBe(true);
  });

  it("clamps admin-configured retention above the 14-day maximum and draft storage", () => {
    const settings = readPlatformSettings({ draftRetentionDays: 30, draftStorageLimitMb: 5, publishRequiresPayment: false });
    expect(settings.draftRetentionDays).toBe(14);
    expect(settings.draftStorageLimitMb).toBe(10);
    expect(settings.publishRequiresPayment).toBe(false);
    expect(readPlatformSettings({ draftRetentionDays: "7", draftStorageLimitMb: "5000" })).toMatchObject({
      draftRetentionDays: 7,
      draftStorageLimitMb: 2048,
    });
  });

  it("keeps draft reminder switches unless explicitly disabled", () => {
    const settings = readPlatformSettings({
      emailNotifications: { draftExpiring3d: false, draftExpiring24h: false, draftExpired: false },
    });
    expect(settings.emailNotifications.draftExpiring3d).toBe(false);
    expect(settings.emailNotifications.draftExpiring24h).toBe(false);
    expect(settings.emailNotifications.draftExpired).toBe(false);
    expect(settings.emailNotifications.welcome).toBe(true);
  });
});
