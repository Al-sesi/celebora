import { describe, expect, it } from "vitest";
import { DEFAULT_PLATFORM_SETTINGS, readPlatformSettings } from "@/lib/platform";

describe("platform settings", () => {
  it("returns defaults for missing or non-object input", () => {
    expect(readPlatformSettings(null)).toEqual(DEFAULT_PLATFORM_SETTINGS);
    expect(readPlatformSettings("oops")).toEqual(DEFAULT_PLATFORM_SETTINGS);
  });

  it("trims strings and falls back when blank", () => {
    const settings = readPlatformSettings({ platformName: "  Acme Events  ", tagline: "   ", pricingHeading: "x".repeat(500) });
    expect(settings.platformName).toBe("Acme Events");
    expect(settings.tagline).toBe(DEFAULT_PLATFORM_SETTINGS.tagline);
    expect(settings.pricingHeading.length).toBeLessThanOrEqual(120);
  });

  it("sanitises currencies", () => {
    const settings = readPlatformSettings({ defaultCurrency: "ZZZ", supportedCurrencies: ["usd", "FAKE", "USD"] });
    expect(settings.defaultCurrency).toBe("NGN");
    expect(settings.supportedCurrencies).toContain("USD");
    expect(settings.supportedCurrencies).toContain("NGN");
    expect(settings.supportedCurrencies).not.toContain("FAKE");
  });

  it("keeps notification switches unless explicitly disabled", () => {
    const settings = readPlatformSettings({ emailNotifications: { welcome: false, packageExpiry: false } });
    expect(settings.emailNotifications.welcome).toBe(false);
    expect(settings.emailNotifications.packageExpiry).toBe(false);
    expect(settings.emailNotifications.paymentSuccess).toBe(true);
    expect(settings.emailNotifications.rsvpReceived).toBe(true);
  });
});
