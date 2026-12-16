import { NextResponse } from "next/server";
import { verifyPaystackSignature } from "@/lib/paystack-signature";
import { getPaystackWebhookSecret } from "@/lib/paystack";
import { applyRefund, fulfillTransaction } from "@/lib/payments-server";

/**
 * Paystack webhook receiver. The signature is checked against the raw request
 * body before anything is read, and every success is re-verified with the
 * Paystack verify endpoint inside fulfillTransaction (idempotent by reference).
 */
export async function POST(request: Request) {
  const secret = getPaystackWebhookSecret();
  if (!secret) {
    return NextResponse.json({ ok: false, error: "Payments are not configured." }, { status: 503 });
  }

  const rawBody = await request.text();
  const signature = request.headers.get("x-paystack-signature") ?? "";
  if (!verifyPaystackSignature(rawBody, signature, secret)) {
    return NextResponse.json({ ok: false, error: "Invalid signature." }, { status: 401 });
  }

  let event: { event?: string; data?: Record<string, unknown> } | null = null;
  try {
    event = JSON.parse(rawBody) as { event?: string; data?: Record<string, unknown> };
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid payload." }, { status: 400 });
  }

  const type = String(event?.event ?? "");
  const reference = typeof event?.data?.reference === "string" ? event.data.reference : "";
  if (!type || !reference) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  try {
    if (type === "charge.success" || type === "charge.failed") {
      const result = await fulfillTransaction(reference);
      if (result.ok) {
        return NextResponse.json({ ok: true, processed: true, alreadyProcessed: result.alreadyProcessed });
      }
      // Ask Paystack to retry when verification could not be completed; otherwise acknowledge.
      if (result.status === "pending" || result.status === "unknown") {
        return NextResponse.json({ ok: false, retry: true, error: result.error }, { status: 500 });
      }
      return NextResponse.json({ ok: true, processed: false, status: result.status });
    }

    if (type === "refund.processed" || type === "refund.pending") {
      const result = await applyRefund(reference);
      return NextResponse.json({ ok: result.ok, error: result.error ?? null });
    }

    return NextResponse.json({ ok: true, ignored: true, event: type });
  } catch {
    return NextResponse.json({ ok: false, retry: true }, { status: 500 });
  }
}
