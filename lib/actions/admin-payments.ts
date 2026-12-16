"use server";

import { auditAs, requireAdmin } from "@/lib/admin";
import { getTransactionByReference, applyRefund, fulfillTransaction } from "@/lib/payments-server";
import { refundTransaction } from "@/lib/paystack";

export type AdminActionResult = { ok: true; message?: string } | { ok: false; error: string };

/**
 * Requests a refund from Paystack and only marks the transaction refunded once
 * Paystack accepts it. The matching plan window is paused at the same time.
 */
export async function refundPayment(input: { reference: string }): Promise<AdminActionResult> {
  const guard = await requireAdmin("payments.manage");
  if (!guard.ok) return { ok: false, error: guard.error };
  const session = guard.session;
  const reference = String(input.reference ?? "").trim().slice(0, 120);
  if (!reference) return { ok: false, error: "Payment reference missing." };

  const txn = await getTransactionByReference(reference);
  if (!txn) return { ok: false, error: "Transaction not found." };
  if (txn.status !== "success") return { ok: false, error: "Only successful payments can be refunded." };

  const result = await refundTransaction({ reference: txn.reference });
  if (!result.ok) return { ok: false, error: result.error };

  const applied = await applyRefund(txn.reference, {
    byAdmin: { id: session.profile.id, email: session.user.email ?? "", role: session.role },
  });
  if (!applied.ok) return { ok: false, error: applied.error ?? "The refund was accepted by Paystack but could not be recorded." };
  return { ok: true, message: "Paystack accepted the refund and the payment is marked refunded." };
}

/** Re-checks a payment with Paystack (useful when a webhook or callback was missed). */
export async function reconcilePayment(input: { reference: string }): Promise<AdminActionResult> {
  const guard = await requireAdmin("payments.manage");
  if (!guard.ok) return { ok: false, error: guard.error };
  const session = guard.session;
  const reference = String(input.reference ?? "").trim().slice(0, 120);
  if (!reference) return { ok: false, error: "Payment reference missing." };

  const txn = await getTransactionByReference(reference);
  if (!txn) return { ok: false, error: "Transaction not found." };
  const result = await fulfillTransaction(reference);
  if (!result.ok) {
    await auditAs(session, "payment.reconcile_failed", "transaction", txn.id, {
      reference: txn.reference,
      status: result.status,
      error: result.error,
    });
    return { ok: false, error: result.error };
  }
  await auditAs(session, "payment.reconciled", "transaction", txn.id, {
    reference: txn.reference,
    already_processed: result.alreadyProcessed,
    status: result.transaction.status,
  });
  return {
    ok: true,
    message: result.alreadyProcessed
      ? `Already confirmed (${result.transaction.status}).`
      : `Confirmed with Paystack. ${result.transaction.status === "success" ? "The package is now active." : `Status: ${result.transaction.status}.`}`,
  };
}
