import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Verifies a Paystack webhook signature (`x-paystack-signature`) against the
 * raw request body. Paystack signs the raw payload with HMAC-SHA512 using the
 * secret key (or a dedicated webhook secret if one is configured).
 */
export function verifyPaystackSignature(rawBody: string, signature: string | null | undefined, secret: string): boolean {
  if (!rawBody || !signature || !secret) return false;
  const expected = createHmac("sha512", secret).update(rawBody, "utf8").digest("hex");
  const provided = signature.trim().toLowerCase();
  if (!/^[0-9a-f]+$/.test(provided)) return false;
  const a = Buffer.from(provided, "hex");
  const b = Buffer.from(expected, "hex");
  if (a.length !== b.length || a.length === 0) return false;
  return timingSafeEqual(a, b);
}

/** Generates the hex HMAC-SHA512 signature Paystack would send (used in tests). */
export function signPaystackPayload(rawBody: string, secret: string): string {
  return createHmac("sha512", secret).update(rawBody, "utf8").digest("hex");
}

/** Paystack references: letters, numbers, '-', '.', '=' only, max 50 chars. */
export function isValidPaystackReference(reference: string): boolean {
  return /^[A-Za-z0-9=._-]{6,50}$/.test(reference);
}

export function generatePaymentReference(): string {
  const random = Math.random().toString(36).slice(2, 10).toUpperCase();
  const stamp = Date.now().toString(36).toUpperCase();
  return `CELE-${stamp}-${random}`;
}
