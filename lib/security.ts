import "server-only";

import { createHmac, randomBytes, scryptSync, timingSafeEqual, createHash } from "node:crypto";
import { getSupabaseEnv } from "@/lib/supabase/env";

function signingSecret(): string {
  const secret =
    (process.env.AUTH_SECRET ?? "").trim() ||
    getSupabaseEnv().serviceKey ||
    "celebora-development-secret";
  return secret;
}

/* ---------------------------------------------------------------------------
   Passwords for password-protected websites / private galleries
--------------------------------------------------------------------------- */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 32).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string | undefined | null): boolean {
  if (!stored || !stored.startsWith("scrypt:")) return false;
  const [, salt, expectedHex] = stored.split(":");
  if (!salt || !expectedHex) return false;
  try {
    const derived = scryptSync(password, salt, 32);
    const expected = Buffer.from(expectedHex, "hex");
    return derived.length === expected.length && timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

/* ---------------------------------------------------------------------------
   Signed cookies (access tokens, guest-upload tokens)
--------------------------------------------------------------------------- */
export type TokenPurpose = "site-access" | "gallery-access" | "guest-upload";

export function signToken(payload: string, purpose: TokenPurpose): string {
  const data = Buffer.from(payload).toString("base64url");
  const sig = createHmac("sha256", signingSecret())
    .update(`${purpose}:${data}`)
    .digest("base64url");
  return `${data}.${sig}`;
}

export function verifyToken(token: string | undefined | null, purpose: TokenPurpose): string | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expected = createHmac("sha256", signingSecret())
    .update(`${purpose}:${data}`)
    .digest("base64url");
  try {
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
    return Buffer.from(data, "base64url").toString("utf8");
  } catch {
    return null;
  }
}

export const accessCookieName = (projectId: string, scope: "site" | "gallery") =>
  `celebora_${scope}_${projectId}`;

/* ---------------------------------------------------------------------------
   Visitor hashing for analytics (no raw IPs stored)
--------------------------------------------------------------------------- */
export function visitorHash(projectId: string, ip: string, userAgent: string): string {
  const day = new Date().toISOString().slice(0, 10);
  return createHash("sha256")
    .update(`${signingSecret()}:${projectId}:${ip}:${userAgent}:${day}`)
    .digest("hex")
    .slice(0, 32);
}
