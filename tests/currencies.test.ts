import { describe, expect, it } from "vitest";
import {
  DEFAULT_CURRENCY,
  SUPPORTED_CURRENCIES,
  currencyDef,
  formatMoney,
  isCurrencyCode,
  majorToMinor,
  minorToMajor,
  toPaystackAmount,
} from "@/lib/currencies";

describe("currencies", () => {
  it("exposes supported currencies with NGN as default", () => {
    expect(DEFAULT_CURRENCY).toBe("NGN");
    expect(SUPPORTED_CURRENCIES).toEqual(["NGN", "GHS", "ZAR", "KES", "USD"]);
    expect(isCurrencyCode("NGN")).toBe(true);
    expect(isCurrencyCode("usd")).toBe(false);
    expect(isCurrencyCode("ZZZ")).toBe(false);
    expect(isCurrencyCode(null)).toBe(false);
  });

  it("falls back to NGN for unknown currency codes", () => {
    expect(currencyDef("ZZZ").code).toBe("NGN");
    expect(currencyDef(undefined).symbol).toBe("₦");
    expect(currencyDef("USD").symbol).toBe("$");
  });

  it("converts major and minor units", () => {
    expect(majorToMinor(25000, "NGN")).toBe(2_500_000);
    expect(majorToMinor(120.5, "USD")).toBe(12_050);
    expect(majorToMinor(Number.NaN, "NGN")).toBe(0);
    expect(minorToMajor(2_500_000, "NGN")).toBe(25000);
    expect(minorToMajor(12_050, "USD")).toBe(120.5);
  });

  it("formats money in minor units", () => {
    expect(formatMoney(2_500_000, "NGN")).toContain("25,000");
    expect(formatMoney(2_500_000, "NGN").startsWith("₦")).toBe(true);
    expect(formatMoney(123_456, "USD")).toBe("$1,234.56");
    expect(formatMoney(0, "NGN")).toBe("₦0");
    expect(formatMoney(5_500_000, "ZZZ").startsWith("₦")).toBe(true);
  });

  it("passes integer subunit amounts to Paystack", () => {
    expect(toPaystackAmount(2_500_000)).toBe(2_500_000);
    expect(toPaystackAmount(2_500_000.4)).toBe(2_500_000);
    expect(toPaystackAmount(-10)).toBe(0);
    expect(toPaystackAmount(Number.NaN)).toBe(0);
  });
});
