import { afterEach, describe, expect, it } from "vitest";
import {
  complimentaryEmails,
  complimentaryPlanSlug,
  isComplimentaryEmail,
  withComplimentaryPlan,
} from "@/lib/complimentary";
import { DEFAULT_PACKAGES, entitlementsFromPlan, resolveEffectivePlan, type Package } from "@/lib/packages";

const COMP_EMAIL = "abdulmajeedsesiadam@gmail.com";
const PLAIN_PROFILE = { plan: "none", plan_status: "none", plan_started_at: null, plan_expires_at: null };

afterEach(() => {
  delete process.env.COMPLIMENTARY_EMAILS;
});

describe("complimentary access", () => {
  it("allows the configured account regardless of case or surrounding spaces", () => {
    expect(isComplimentaryEmail(COMP_EMAIL)).toBe(true);
    expect(isComplimentaryEmail("AbdulmajeedSesiAdam@Gmail.com")).toBe(true);
    expect(isComplimentaryEmail(`  ${COMP_EMAIL}  `)).toBe(true);
    expect(isComplimentaryEmail("someone@example.com")).toBe(false);
    expect(isComplimentaryEmail("")).toBe(false);
    expect(isComplimentaryEmail(null)).toBe(false);
    expect(isComplimentaryEmail(undefined)).toBe(false);
  });

  it("accepts additional addresses from COMPLIMENTARY_EMAILS", () => {
    process.env.COMPLIMENTARY_EMAILS = "Extra@Example.com, second@example.com";
    expect(complimentaryEmails()).toContain(COMP_EMAIL);
    expect(isComplimentaryEmail("extra@example.com")).toBe(true);
    expect(isComplimentaryEmail("SECOND@EXAMPLE.COM")).toBe(true);
    expect(isComplimentaryEmail("third@example.com")).toBe(false);
  });

  it("picks the highest active package tier, falling back sensibly", () => {
    expect(complimentaryPlanSlug(DEFAULT_PACKAGES)).toBe("luxury");
    const withoutLuxury = DEFAULT_PACKAGES.map((p) =>
      p.slug === "luxury" ? ({ ...p, status: "inactive" } as Package) : p,
    );
    expect(complimentaryPlanSlug(withoutLuxury)).toBe("premium");
    const allInactive = DEFAULT_PACKAGES.map((p) => ({ ...p, status: "inactive" }) as Package);
    expect(complimentaryPlanSlug(allInactive)).toBe("luxury");
    expect(complimentaryPlanSlug([])).toBe("luxury");
  });

  it("upgrades a complimentary profile to the top active plan with no expiry", () => {
    const upgraded = withComplimentaryPlan({ ...PLAIN_PROFILE, plan_expires_at: "2020-01-01T00:00:00.000Z" }, COMP_EMAIL, DEFAULT_PACKAGES);
    expect(upgraded.plan).toBe("luxury");
    expect(upgraded.plan_status).toBe("active");
    expect(upgraded.plan_expires_at).toBeNull();

    const effective = resolveEffectivePlan(upgraded, DEFAULT_PACKAGES);
    expect(effective.status).toBe("active");
    expect(effective.planSlug).toBe("luxury");

    const entitlements = entitlementsFromPlan(upgraded, DEFAULT_PACKAGES);
    expect(entitlements.active).toBe(true);
    expect(entitlements.planName).toBe("Luxury");
    expect(entitlements.storageLimitBytes).toBe(30 * 1024 * 1024 * 1024);
    expect(entitlements.customDomainEnabled).toBe(true);
    expect(entitlements.guestUploadsEnabled).toBe(true);
    expect(entitlements.rsvpEnabled).toBe(true);
  });

  it("revives an expired or cancelled plan for a complimentary account", () => {
    const cancelled = withComplimentaryPlan(
      { plan: "classic", plan_status: "cancelled", plan_started_at: "2026-01-01T00:00:00.000Z", plan_expires_at: null },
      COMP_EMAIL,
      DEFAULT_PACKAGES,
    );
    expect(cancelled.plan).toBe("luxury");
    expect(cancelled.plan_status).toBe("active");
    expect(cancelled.plan_expires_at).toBeNull();
    expect(resolveEffectivePlan(cancelled, DEFAULT_PACKAGES).status).toBe("active");
  });

  it("leaves other accounts untouched", () => {
    const original = { plan: "classic", plan_status: "active", plan_started_at: null, plan_expires_at: null };
    expect(withComplimentaryPlan(original, "someone@example.com", DEFAULT_PACKAGES)).toBe(original);
    expect(withComplimentaryPlan(original, null, DEFAULT_PACKAGES)).toBe(original);

    const free = withComplimentaryPlan(PLAIN_PROFILE, "someone@example.com", DEFAULT_PACKAGES);
    expect(free).toBe(PLAIN_PROFILE);
    expect(entitlementsFromPlan(free, DEFAULT_PACKAGES).active).toBe(false);
  });
});
