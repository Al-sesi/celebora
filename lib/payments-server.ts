import "server-only";

import { randomUUID } from "node:crypto";
import { logActivity } from "@/lib/analytics-server";
import { logAdminAudit } from "@/lib/admin";
import { rowToTransaction, type TransactionRecord } from "@/lib/billing";
import { formatMoney } from "@/lib/currencies";
import { sendEmail } from "@/lib/email";
import { ABANDONED_AFTER_MS, type Package } from "@/lib/packages";
import { getPackageBySlug, listPackages } from "@/lib/packages-server";
import { getPaystackSecretKey, verifyTransaction, type PaystackTransaction } from "@/lib/paystack";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export async function getTransactionByReference(reference: string): Promise<TransactionRecord | null> {
  if (!reference) return null;
  try {
    const admin = createSupabaseAdminClient();
    const { data } = await admin.from("transactions").select("*").eq("reference", reference).maybeSingle();
    return data ? rowToTransaction(data) : null;
  } catch {
    return null;
  }
}

export async function listUserTransactions(userId: string, limit = 50): Promise<TransactionRecord[]> {
  if (!userId) return [];
  try {
    const admin = createSupabaseAdminClient();
    const { data } = await admin
      .from("transactions")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(limit);
    return (data ?? []).map(rowToTransaction);
  } catch {
    return [];
  }
}

/** Marks stale pending checkouts as abandoned so dashboards stay truthful. */
export async function sweepStalePendingTransactions(userId?: string): Promise<void> {
  try {
    const admin = createSupabaseAdminClient();
    const cutoff = new Date(Date.now() - ABANDONED_AFTER_MS).toISOString();
    let query = admin.from("transactions").update({ status: "abandoned" }).eq("status", "pending").lt("created_at", cutoff);
    if (userId) query = query.eq("user_id", userId);
    await query;
  } catch {
    // Non-critical housekeeping.
  }
}

function metaObject(txn: TransactionRecord): Record<string, unknown> {
  return txn.gateway_response ?? {};
}

async function setTransaction(
  id: string,
  patch: Record<string, unknown>,
  onlyIfStatus?: string[],
): Promise<TransactionRecord | null> {
  const admin = createSupabaseAdminClient();
  let query = admin.from("transactions").update(patch).eq("id", id);
  if (onlyIfStatus && onlyIfStatus.length > 0) query = query.in("status", onlyIfStatus);
  const { data } = await query.select("*").maybeSingle();
  return data ? rowToTransaction(data) : null;
}

async function customerEmailFor(userId: string, fallback: string | null): Promise<string> {
  try {
    const admin = createSupabaseAdminClient();
    const { data } = await admin.auth.admin.getUserById(userId);
    if (data?.user?.email) return data.user.email;
  } catch {
    // fall back
  }
  return fallback ?? "";
}

async function resolvePackage(slug: string): Promise<Package | null> {
  const pkg = await getPackageBySlug(slug);
  return pkg ?? null;
}

export type FulfillResult =
  | { ok: true; alreadyProcessed: boolean; transaction: TransactionRecord; expiresAt?: string | null; packageName?: string }
  | { ok: false; status: string; error: string };

/**
 * Verifies a transaction with Paystack and, only on a confirmed success that
 * matches the stored amount/currency, activates the package exactly once.
 * Safe to call repeatedly (callback page, webhook, manual retry).
 */
export async function fulfillTransaction(
  reference: string,
  opts: { expectedUserId?: string } = {},
): Promise<FulfillResult> {
  const txn = await getTransactionByReference(reference);
  if (!txn) return { ok: false, status: "unknown", error: "We could not find that payment reference." };
  if (opts.expectedUserId && txn.user_id !== opts.expectedUserId) {
    return { ok: false, status: "forbidden", error: "This payment belongs to another account." };
  }
  if (txn.status === "success") {
    return { ok: true, alreadyProcessed: true, transaction: txn };
  }
  if (txn.status === "refunded") {
    return { ok: false, status: "refunded", error: "This payment has been refunded." };
  }
  if (!getPaystackSecretKey()) {
    return { ok: false, status: txn.status, error: "Online payments are not configured yet, so this payment cannot be verified." };
  }

  const verified = await verifyTransaction(txn.reference);
  if (!verified.ok) {
    return { ok: false, status: txn.status, error: verified.error || "The payment could not be verified with Paystack." };
  }
  const data: PaystackTransaction = verified.data;
  const gatewayStatus = String(data.status ?? "").toLowerCase();

  if (gatewayStatus !== "success") {
    if (gatewayStatus === "failed") return markFailed(txn, String(data.gateway_response || "Payment failed."));
    if (gatewayStatus === "abandoned") return markAbandoned(txn);
    return { ok: false, status: "pending", error: "Your payment is still pending with Paystack. Refresh this page in a moment." };
  }

  // Guard against reference reuse, wrong currency or a tampered amount.
  if (data.reference && data.reference !== txn.reference) {
    await setTransaction(txn.id, {
      gateway_response: { ...metaObject(txn), mismatch: "reference", gateway_reference: data.reference },
    });
    return { ok: false, status: "failed", error: "The payment reference did not match. Please contact support." };
  }
  if (typeof data.amount === "number" && Math.round(data.amount) !== Math.round(txn.amount_minor)) {
    await setTransaction(txn.id, {
      gateway_response: { ...metaObject(txn), mismatch: "amount", gateway_amount: data.amount },
    });
    return { ok: false, status: "failed", error: "The amount received did not match this order. Please contact support." };
  }
  if (data.currency && data.currency.toUpperCase() !== txn.currency.toUpperCase()) {
    await setTransaction(txn.id, {
      gateway_response: { ...metaObject(txn), mismatch: "currency", gateway_currency: data.currency },
    });
    return { ok: false, status: "failed", error: "The currency received did not match this order. Please contact support." };
  }

  const now = new Date();
  const paidAt = data.paid_at && Number.isFinite(new Date(data.paid_at).getTime()) ? new Date(data.paid_at).toISOString() : now.toISOString();
  const claimed = await setTransaction(
    txn.id,
    {
      status: "success",
      channel: data.channel ?? null,
      paid_at: paidAt,
      verified_at: now.toISOString(),
      authorization_url: null,
      gateway_response: {
        id: data.id ?? null,
        status: data.status ?? null,
        gateway_response: data.gateway_response ?? null,
        channel: data.channel ?? null,
        currency: data.currency ?? null,
        amount: data.amount ?? null,
        fees: (data as Record<string, unknown>).fees ?? null,
        paid_at: data.paid_at ?? null,
        ip_address: (data as Record<string, unknown>).ip_address ?? null,
        verified_by: "server-verify",
      },
    },
    ["pending", "failed", "abandoned"],
  );

  if (!claimed) {
    // Another request (webhook or callback) won the race — return its result without granting twice.
    const latest = await getTransactionByReference(reference);
    if (latest?.status === "success") return { ok: true, alreadyProcessed: true, transaction: latest };
    return { ok: false, status: latest?.status ?? "pending", error: "This payment is already being processed." };
  }

  const granted = await grantEntitlement(claimed);
  await markProjectPaid(claimed);
  if (claimed.discount_id) {
    try {
      const admin = createSupabaseAdminClient();
      await admin.rpc("increment_discount_use", { p_discount_id: claimed.discount_id });
    } catch {
      // Counter is best-effort; usage is also checked from confirmed transactions.
    }
  }
  await logActivity(claimed.user_id, "payment_success", `${claimed.package_name} package activated · ${formatMoney(claimed.amount_minor, claimed.currency)}`, claimed.project_id);

  const email = claimed.customer_email || (await customerEmailFor(claimed.user_id, null));
  if (email) {
    let name = "there";
    try {
      const admin = createSupabaseAdminClient();
      const { data: profile } = await admin.from("profiles").select("full_name").eq("id", claimed.user_id).maybeSingle();
      if (profile?.full_name) name = profile.full_name;
    } catch {
      // default greeting
    }
    await sendEmail({
      to: email,
      template: "payment_success",
      force: true,
      data: {
        name,
        packageName: claimed.package_name,
        amount: formatMoney(claimed.amount_minor, claimed.currency),
        reference: claimed.reference,
        expiresAt: granted.expiresAt,
      },
    });
  }

  await logAdminAudit({
    actorId: claimed.user_id,
    actorEmail: email || claimed.customer_email || "",
    actorRole: "system",
    action: "payment.success",
    targetType: "transaction",
    targetId: claimed.id,
    detail: {
      reference: claimed.reference,
      package_slug: claimed.package_slug,
      amount_minor: claimed.amount_minor,
      original_amount_minor: claimed.original_amount_minor,
      currency: claimed.currency,
      channel: claimed.channel,
      discount_code: claimed.discount_code ?? null,
      promotion_id: claimed.promotion_id ?? null,
      promotion_name: claimed.promotion_name ?? null,
      promotion_discount_minor: claimed.promotion_discount_minor,
    },
  });

  return { ok: true, alreadyProcessed: false, transaction: claimed, expiresAt: granted.expiresAt, packageName: claimed.package_name };
}

async function markFailed(txn: TransactionRecord, reason: string): Promise<FulfillResult> {
  const updated = await setTransaction(
    txn.id,
    {
      status: "failed",
      authorization_url: null,
      gateway_response: { ...metaObject(txn), failed_reason: reason, failed_at: new Date().toISOString() },
    },
    ["pending", "failed"],
  );
  if (updated && updated.status === "failed" && txn.status !== "failed") {
    const email = txn.customer_email || (await customerEmailFor(txn.user_id, null));
    if (email) {
      await sendEmail({
        to: email,
        template: "payment_failed",
        data: { packageName: txn.package_name, reason, reference: txn.reference },
      });
    }
  }
  return { ok: false, status: "failed", error: reason || "The payment did not go through." };
}

async function markAbandoned(txn: TransactionRecord): Promise<FulfillResult> {
  await setTransaction(txn.id, { status: "abandoned", authorization_url: null }, ["pending", "abandoned"]);
  return { ok: false, status: "abandoned", error: "This checkout was not completed. You can try again whenever you are ready." };
}

/** Used by the admin dashboard to reconcile a pending checkout manually. */
export async function markTransactionFailedByAdmin(reference: string, reason: string): Promise<FulfillResult> {
  const txn = await getTransactionByReference(reference);
  if (!txn) return { ok: false, status: "unknown", error: "Transaction not found." };
  if (txn.status === "success") return { ok: false, status: "success", error: "A successful payment cannot be marked failed." };
  return markFailed(txn, reason);
}

/** Records a Paystack refund and pauses the entitlement that came from that payment. */
export async function applyRefund(reference: string, opts: { byAdmin?: { id: string; email: string; role: string } } = {}): Promise<{ ok: boolean; error?: string }> {
  const txn = await getTransactionByReference(reference);
  if (!txn) return { ok: false, error: "Transaction not found." };
  if (txn.status !== "success" && txn.status !== "refunded") {
    return { ok: false, error: "Only successful payments can be refunded." };
  }
  const admin = createSupabaseAdminClient();
  if (txn.status !== "refunded") {
    await setTransaction(txn.id, {
      status: "refunded",
      gateway_response: { ...metaObject(txn), refunded_at: new Date().toISOString() },
    });
  }

  // Pause the plan only when it is still the plan this payment granted.
  try {
    const { data: profile } = await admin
      .from("profiles")
      .select("plan, plan_status, plan_expires_at")
      .eq("id", txn.user_id)
      .maybeSingle();
    if (profile && profile.plan === txn.package_slug && profile.plan_status === "active") {
      const paidAt = txn.paid_at ? new Date(txn.paid_at).getTime() : 0;
      const expiresAt = profile.plan_expires_at ? new Date(profile.plan_expires_at).getTime() : 0;
      const pkg = await resolvePackage(txn.package_slug);
      const durationMs = (pkg?.hosting_duration_days ?? 0) * 86400000;
      // Only pause when the current window is the one this payment paid for.
      if (paidAt && expiresAt && Math.abs(expiresAt - (paidAt + durationMs)) < 86400000) {
        await admin.from("profiles").update({ plan_status: "cancelled" }).eq("id", txn.user_id);
      }
    }
  } catch {
    // Refund record still stands.
  }

  await logAdminAudit({
    actorId: opts.byAdmin?.id ?? "system",
    actorEmail: opts.byAdmin?.email ?? "paystack-webhook",
    actorRole: opts.byAdmin?.role ?? "system",
    action: "payment.refunded",
    targetType: "transaction",
    targetId: txn.id,
    detail: { reference: txn.reference, amount_minor: txn.amount_minor, currency: txn.currency },
  });
  return { ok: true };
}

/** Flags the draft that requested publication as paid. Never changes expires_at. */
async function markProjectPaid(txn: TransactionRecord): Promise<void> {
  if (!txn.project_id) return;
  try {
    const admin = createSupabaseAdminClient();
    await admin
      .from("projects")
      .update({ publish_state: "paid" })
      .eq("id", txn.project_id)
      .eq("owner_id", txn.user_id)
      .neq("status", "published")
      .is("published_at", null);
  } catch {
    // The entitlement is already active; the publish gate re-checks it server-side.
  }
}

/**
 * Activates the purchased package on the profile. Renewing the same package
 * extends from the current expiry; switching packages starts the new term now.
 */
async function grantEntitlement(txn: TransactionRecord): Promise<{ expiresAt: string | null }> {
  try {
    const admin = createSupabaseAdminClient();
    const pkg = await resolvePackage(txn.package_slug);
    const durationDays = pkg?.hosting_duration_days ?? 0;
    const { data: profile } = await admin
      .from("profiles")
      .select("plan, plan_status, plan_started_at, plan_expires_at")
      .eq("id", txn.user_id)
      .maybeSingle();

    const now = new Date();
    const sameActive =
      profile?.plan === txn.package_slug &&
      profile?.plan_status === "active" &&
      profile?.plan_expires_at &&
      new Date(profile.plan_expires_at).getTime() > now.getTime();
    const baseMs = sameActive ? new Date(profile!.plan_expires_at as string).getTime() : now.getTime();
    const expiresAt = durationDays > 0 ? new Date(baseMs + durationDays * 86400000).toISOString() : null;

    const patch: Record<string, unknown> = {
      plan: txn.package_slug,
      plan_status: "active",
      plan_expires_at: expiresAt,
      plan_reminder_sent_at: null,
      storage_warning_level: 0,
      storage_warning_sent_at: null,
    };
    if (!sameActive) patch.plan_started_at = now.toISOString();

    const { error } = await admin.from("profiles").update(patch).eq("id", txn.user_id);
    if (error && pkg) {
      return { expiresAt };
    }
    return { expiresAt };
  } catch {
    return { expiresAt: null };
  }
}

/** Grants a zero-value (100% discount) package without Paystack verification. */
export async function fulfillFreeTransaction(txn: TransactionRecord): Promise<FulfillResult> {
  const claimed = await setTransaction(
    txn.id,
    {
      status: "success",
      channel: "discount",
      paid_at: new Date().toISOString(),
      verified_at: new Date().toISOString(),
      authorization_url: null,
      gateway_response: { verified_by: "complimentary-discount" },
    },
    ["pending"],
  );
  if (!claimed) {
    const latest = await getTransactionByReference(txn.reference);
    return latest?.status === "success"
      ? { ok: true, alreadyProcessed: true, transaction: latest }
      : { ok: false, status: latest?.status ?? "pending", error: "This payment is already being processed." };
  }
  const granted = await grantEntitlement(claimed);
  await markProjectPaid(claimed);
  if (claimed.discount_id) {
    try {
      const admin = createSupabaseAdminClient();
      await admin.rpc("increment_discount_use", { p_discount_id: claimed.discount_id });
    } catch {
      // Counter is best-effort; usage is also enforced from confirmed transactions.
    }
  }
  await logActivity(claimed.user_id, "payment_success", `${claimed.package_name} package activated (discount code)`, claimed.project_id);
  await logAdminAudit({
    actorId: claimed.user_id,
    actorEmail: claimed.customer_email ?? "",
    actorRole: "system",
    action: "payment.success",
    targetType: "transaction",
    targetId: claimed.id,
    detail: {
      reference: claimed.reference,
      package_slug: claimed.package_slug,
      amount_minor: claimed.amount_minor,
      original_amount_minor: claimed.original_amount_minor,
      discount_code: claimed.discount_code ?? null,
      promotion_id: claimed.promotion_id ?? null,
      promotion_name: claimed.promotion_name ?? null,
      promotion_discount_minor: claimed.promotion_discount_minor,
    },
  });
  return { ok: true, alreadyProcessed: false, transaction: claimed, expiresAt: granted.expiresAt, packageName: claimed.package_name };
}

/** Generates an internal reference for a new checkout. */
export function newReference(): string {
  const time = Date.now().toString(36).toUpperCase();
  const rand = randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase();
  return `CELE-${time}-${rand}`;
}

/** Counts confirmed uses of a discount code across successful transactions. */
export async function countDiscountUses(discountId: string): Promise<number> {
  try {
    const admin = createSupabaseAdminClient();
    const { count } = await admin
      .from("transactions")
      .select("id", { count: "exact", head: true })
      .eq("discount_id", discountId)
      .in("status", ["success", "refunded"]);
    return count ?? 0;
  } catch {
    return 0;
  }
}

export async function allPackageSlugs(): Promise<string[]> {
  const packages = await listPackages();
  return packages.map((p) => p.slug);
}
