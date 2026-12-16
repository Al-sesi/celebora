import { describe, expect, it } from "vitest";
import {
  generatePaymentReference,
  isValidPaystackReference,
  signPaystackPayload,
  verifyPaystackSignature,
} from "@/lib/paystack-signature";

describe("Paystack webhook signatures", () => {
  const secret = "sk_test_0123456789abcdef";
  const body = JSON.stringify({ event: "charge.success", data: { reference: "CELE-TEST-001", status: "success", amount: 2500000 } });

  it("accepts a signature produced with the same secret", () => {
    const signature = signPaystackPayload(body, secret);
    expect(verifyPaystackSignature(body, signature, secret)).toBe(true);
  });

  it("accepts uppercase hex signatures", () => {
    const signature = signPaystackPayload(body, secret).toUpperCase();
    expect(verifyPaystackSignature(body, signature, secret)).toBe(true);
  });

  it("rejects a tampered body, wrong secret, non-hex or missing signature", () => {
    const signature = signPaystackPayload(body, secret);
    expect(verifyPaystackSignature(`${body} `, signature, secret)).toBe(false);
    expect(verifyPaystackSignature(body, signature, "sk_test_other")).toBe(false);
    expect(verifyPaystackSignature(body, "not-hex", secret)).toBe(false);
    expect(verifyPaystackSignature(body, signature.slice(0, 20), secret)).toBe(false);
    expect(verifyPaystackSignature(body, null, secret)).toBe(false);
    expect(verifyPaystackSignature(body, signature, "")).toBe(false);
    expect(verifyPaystackSignature("", signature, secret)).toBe(false);
  });
});

describe("payment references", () => {
  it("validates Paystack-compatible references", () => {
    expect(isValidPaystackReference("CELE-ABC123-XYZ9")).toBe(true);
    expect(isValidPaystackReference("abc=._-123")).toBe(true);
    expect(isValidPaystackReference("short")).toBe(false);
    expect(isValidPaystackReference("has space 123")).toBe(false);
    expect(isValidPaystackReference("a".repeat(51))).toBe(false);
    expect(isValidPaystackReference("emoji-💥-123456")).toBe(false);
  });

  it("generates unique valid references", () => {
    const a = generatePaymentReference();
    const b = generatePaymentReference();
    expect(a.startsWith("CELE-")).toBe(true);
    expect(isValidPaystackReference(a)).toBe(true);
    expect(a).not.toBe(b);
  });
});
