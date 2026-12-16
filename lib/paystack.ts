import "server-only";

import { getSiteUrl } from "@/lib/supabase/env";

const PAYSTACK_BASE = "https://api.paystack.co";

export function getPaystackSecretKey(): string {
  return (process.env.PAYSTACK_SECRET_KEY ?? "").trim();
}

export function getPaystackPublicKey(): string {
  return (process.env.PAYSTACK_PUBLIC_KEY ?? "").trim();
}

/** Paystack signs webhooks with the secret key; a dedicated value can override it for local testing. */
export function getPaystackWebhookSecret(): string {
  return (process.env.PAYSTACK_WEBHOOK_SECRET ?? "").trim() || getPaystackSecretKey();
}

export function isPaystackConfigured(): boolean {
  return Boolean(getPaystackSecretKey());
}

export function isPaystackTestKey(): boolean {
  return getPaystackSecretKey().startsWith("sk_test_");
}

export type PaystackInitResult =
  | { ok: true; authorizationUrl: string; accessCode: string; reference: string }
  | { ok: false; error: string };

export type PaystackVerifyResult =
  | { ok: true; data: PaystackTransaction }
  | { ok: false; error: string; status?: number };

export type PaystackTransaction = {
  id?: number;
  status?: string;
  reference?: string;
  amount?: number;
  currency?: string;
  channel?: string | null;
  gateway_response?: string | null;
  paid_at?: string | null;
  created_at?: string | null;
  customer?: { email?: string; name?: string } | null;
  metadata?: Record<string, unknown> | string | null;
  [key: string]: unknown;
};

export async function initializeTransaction(input: {
  email: string;
  amountMinor: number;
  currency: string;
  reference: string;
  callbackUrl?: string;
  metadata?: Record<string, unknown>;
}): Promise<PaystackInitResult> {
  const secret = getPaystackSecretKey();
  if (!secret) return { ok: false, error: "Online payments are not configured yet." };
  const amount = Math.round(input.amountMinor);
  if (!Number.isFinite(amount) || amount <= 0) return { ok: false, error: "The payment amount is invalid." };

  try {
    const response = await fetch(`${PAYSTACK_BASE}/transaction/initialize`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secret}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        email: input.email,
        amount,
        currency: input.currency,
        reference: input.reference,
        callback_url: input.callbackUrl ?? `${getSiteUrl()}/payment/callback`,
        metadata: input.metadata ?? {},
      }),
      cache: "no-store",
    });
    const payload = (await response.json().catch(() => null)) as
      | { status?: boolean; message?: string; data?: { authorization_url?: string; access_code?: string; reference?: string } }
      | null;
    if (!response.ok || !payload?.status || !payload.data?.authorization_url) {
      return { ok: false, error: payload?.message || "Paystack could not start the payment. Please try again." };
    }
    return {
      ok: true,
      authorizationUrl: payload.data.authorization_url,
      accessCode: payload.data.access_code ?? "",
      reference: payload.data.reference ?? input.reference,
    };
  } catch {
    return { ok: false, error: "Could not reach Paystack. Check your connection and try again." };
  }
}

export async function verifyTransaction(reference: string): Promise<PaystackVerifyResult> {
  const secret = getPaystackSecretKey();
  if (!secret) return { ok: false, error: "Online payments are not configured yet." };
  try {
    const response = await fetch(`${PAYSTACK_BASE}/transaction/verify/${encodeURIComponent(reference)}`, {
      headers: { Authorization: `Bearer ${secret}`, Accept: "application/json" },
      cache: "no-store",
    });
    const payload = (await response.json().catch(() => null)) as
      | { status?: boolean; message?: string; data?: PaystackTransaction }
      | null;
    if (!response.ok || !payload?.status || !payload.data) {
      return { ok: false, error: payload?.message || "The payment could not be verified.", status: response.status };
    }
    return { ok: true, data: payload.data };
  } catch {
    return { ok: false, error: "Could not reach Paystack to verify the payment." };
  }
}

export async function refundTransaction(input: {
  reference: string;
  amountMinor?: number;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const secret = getPaystackSecretKey();
  if (!secret) return { ok: false, error: "Online payments are not configured yet." };
  try {
    const body: Record<string, unknown> = { transaction: input.reference };
    if (typeof input.amountMinor === "number" && input.amountMinor > 0) body.amount = Math.round(input.amountMinor);
    const response = await fetch(`${PAYSTACK_BASE}/refund`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secret}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    const payload = (await response.json().catch(() => null)) as { status?: boolean; message?: string } | null;
    if (!response.ok || !payload?.status) {
      return { ok: false, error: payload?.message || "Paystack did not accept the refund." };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not reach Paystack to process the refund." };
  }
}
