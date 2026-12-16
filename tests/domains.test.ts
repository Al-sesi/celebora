import { describe, expect, it } from "vitest";
import { normalizeHostname, validateDomainInput, verificationRecordName, verificationRecordValue } from "@/lib/domains";
import { REPORT_REASONS, isReportReason, reportReasonLabel } from "@/lib/reports";

describe("domain hostname handling", () => {
  it("normalises valid hostnames", () => {
    expect(normalizeHostname("WWW.Example.COM")).toBe("www.example.com");
    expect(normalizeHostname("https://www.Example.com/invite?x=1")).toBe("www.example.com");
    expect(normalizeHostname("https://example.com/")).toBe("example.com");
    expect(normalizeHostname("example.com.")).toBe("example.com");
    expect(normalizeHostname("my-wedding.ng")).toBe("my-wedding.ng");
  });

  it("rejects malformed hostnames", () => {
    expect(normalizeHostname("")).toBeNull();
    expect(normalizeHostname("localhost")).toBeNull();
    expect(normalizeHostname("example")).toBeNull();
    expect(normalizeHostname("not a domain.com")).toBeNull();
    expect(normalizeHostname("-bad.example.com")).toBeNull();
    expect(normalizeHostname("bad-.example.com")).toBeNull();
    expect(normalizeHostname("exa_mple.com")).toBeNull();
    expect(normalizeHostname("192.168.1.1")).toBeNull();
    expect(normalizeHostname("a.b")).toBeNull();
    expect(normalizeHostname("user@example.com")).toBeNull();
    expect(normalizeHostname("example.com:8080")).toBeNull();
  });

  it("validates user input with clear errors", () => {
    expect(validateDomainInput("")).toMatchObject({ ok: false });
    expect(validateDomainInput("not a domain")).toMatchObject({ ok: false });
    expect(validateDomainInput("app.vercel.app")).toMatchObject({ ok: false });
    expect(validateDomainInput("site.example")).toMatchObject({ ok: false });
    expect(validateDomainInput("something.localhost")).toMatchObject({ ok: false });

    const ok = validateDomainInput("  https://www.Adeniyi-Weds.com/path ");
    expect(ok).toEqual({ ok: true, domain: "www.adeniyi-weds.com" });
  });

  it("blocks the platform's own host and its subdomains", () => {
    expect(validateDomainInput("celebora.ng", { siteHost: "celebora.ng" })).toMatchObject({ ok: false });
    expect(validateDomainInput("www.celebora.ng", { siteHost: "celebora.ng" })).toMatchObject({ ok: false });
    expect(validateDomainInput("yourname.com", { siteHost: "celebora.ng" })).toEqual({ ok: true, domain: "yourname.com" });
  });

  it("builds the verification TXT record", () => {
    expect(verificationRecordName("www.yourname.com")).toBe("_celebora-verify.www.yourname.com");
    expect(verificationRecordValue("abc123")).toBe("celebora-verify=abc123");
  });
});

describe("report reasons", () => {
  it("accepts only known reasons", () => {
    for (const item of REPORT_REASONS) expect(isReportReason(item.value)).toBe(true);
    expect(isReportReason("spam")).toBe(true);
    expect(isReportReason("hacked")).toBe(false);
    expect(isReportReason("")).toBe(false);
    expect(isReportReason(null)).toBe(false);
    expect(reportReasonLabel("privacy")).toBe("Privacy or copyright concern");
    expect(reportReasonLabel("unknown")).toBe("unknown");
  });
});
