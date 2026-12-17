import { beforeAll, describe, expect, it } from "vitest";
import { buildEmail, escapeHtml, type EmailTemplateKey } from "@/lib/email-templates";

const KEYS: EmailTemplateKey[] = [
  "welcome",
  "payment_success",
  "payment_failed",
  "website_published",
  "rsvp_received",
  "guest_contribution",
  "storage_warning",
  "package_expiry",
  "draft_expiring_3d",
  "draft_expiring_24h",
  "draft_expired",
];

const DATA: Record<EmailTemplateKey, Record<string, unknown>> = {
  welcome: { name: "Ada" },
  payment_success: { name: "Ada", packageName: "Premium", amountText: "₦50,000", reference: "ref_123", expiresAt: "2027-01-01T00:00:00Z" },
  payment_failed: { name: "Ada", packageName: "Premium", reason: "Card declined." },
  website_published: { name: "Ada", title: "Ada & Tobi", url: "https://celebora.com.ng/w/ada-tobi", projectId: "p1" },
  rsvp_received: { name: "Ada", guestName: "Bola", title: "Ada & Tobi", attending: true, guests: 2, message: "Can't wait!", projectId: "p1" },
  guest_contribution: { name: "Ada", guestName: "Bola", title: "Ada & Tobi", count: 3, projectId: "p1" },
  storage_warning: { name: "Ada", percent: 92, used: "4.6 GB", limit: "5 GB", remaining: "400 MB", packageName: "Classic" },
  package_expiry: { name: "Ada", packageName: "Premium", expiresAt: "2027-01-01T00:00:00Z", daysLeft: 7 },
  draft_expiring_3d: { name: "Ada", title: "Ada & Tobi", expiresAt: "2027-01-01T00:00:00Z", projectId: "p1", daysLeft: 3 },
  draft_expiring_24h: { name: "Ada", title: "Ada & Tobi", expiresAt: "2027-01-01T00:00:00Z", projectId: "p1", hoursLeft: 24 },
  draft_expired: { name: "Ada", title: "Ada & Tobi", expiresAt: "2027-01-01T00:00:00Z", projectId: "p1" },
};

beforeAll(() => {
  process.env.NEXT_PUBLIC_SITE_URL = "https://celebora.com.ng";
});

describe("email templates", () => {
  for (const key of KEYS) {
    it(`${key} builds subject, html and text with live links`, () => {
      const mail = buildEmail(key, DATA[key]);
      expect(mail.subject.length).toBeGreaterThan(0);
      expect(mail.text.length).toBeGreaterThan(0);
      expect(mail.html).toContain("https://celebora.com.ng");
      expect(mail.html).not.toContain("onboarding@resend.dev");
      expect(mail.html).toContain("<!doctype html>");
    });
  }

  it("escapes hostile names and messages", () => {
    const mail = buildEmail("rsvp_received", { ...DATA.rsvp_received, guestName: "<script>alert(1)</script>", message: "<img onerror=x>" });
    expect(mail.html).not.toContain("<script>");
    expect(mail.html).toContain("&lt;script&gt;");
    expect(mail.html).not.toContain("<img onerror");
  });

  it("shows decline state without party size", () => {
    const mail = buildEmail("rsvp_received", { ...DATA.rsvp_received, attending: false });
    expect(mail.html).toContain("Cannot attend");
    expect(mail.html).not.toContain("Party size");
  });

  it("includes payment reference and expiry", () => {
    const mail = buildEmail("payment_success", DATA.payment_success);
    expect(mail.html).toContain("ref_123");
    expect(mail.html).toContain("1 January 2027");
  });

  it("clamps the storage bar", () => {
    const mail = buildEmail("storage_warning", { ...DATA.storage_warning, percent: 140 });
    expect(mail.html).toContain('width="100%"');
    expect(mail.html).not.toContain('width="140%"');
  });

  it("shows remaining storage and package on the storage warning", () => {
    const mail = buildEmail("storage_warning", DATA.storage_warning);
    expect(mail.html).toContain("400 MB");
    expect(mail.html).toContain("Classic");
    expect(mail.text).toContain("400 MB remaining");
    expect(mail.html).toContain("https://celebora.com.ng/dashboard/billing");
  });

  it("escapeHtml covers quotes and ampersands", () => {
    expect(escapeHtml(`a&b"c'd<e>`)).toBe("a&amp;b&quot;c&#39;d&lt;e&gt;");
  });

  it("signs the welcome email from the CEO", () => {
    const mail = buildEmail("welcome", DATA.welcome);
    expect(mail.html).toContain("Thanks for choosing Celebora,");
    expect(mail.html).toContain("Abdulmajeed Sesi Adam");
    expect(mail.html).toContain("CEO, Celebora");
    expect(mail.text).toContain("Thanks for choosing Celebora,");
    expect(mail.text).toContain("Abdulmajeed Sesi Adam");
    expect(mail.text).toContain("CEO, Celebora");
  });

  it("keeps the signature off every other template", () => {
    for (const key of KEYS.filter((k) => k !== "welcome")) {
      expect(buildEmail(key, DATA[key]).html).not.toContain("Abdulmajeed Sesi Adam");
    }
  });
});