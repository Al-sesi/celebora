"use server";

import { getOwnerSession, isUuid } from "@/lib/projects-server";
import { isComplimentaryEmail } from "@/lib/complimentary";
import { getPackageBySlug } from "@/lib/packages-server";
import { validateDiscountForPurchase, type DiscountLike } from "@/lib/packages";
import { initializeTransaction, isPaystackConfigured } from "@/lib/paystack";
import { generatePaymentReference } from "@/lib/paystack-signature";
import { rateLimited } from "@/lib/rate-limit";
import { countDiscountUses, fulfillFreeTransaction } from "@/lib/payments-server";
import { getActivePromotionForPackage } from "@/lib/promotions-server";
import type { PublicPromotionPrice } from "@/lib/promotions";
import { rowToTransaction } from "@/lib/billing";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { getSiteUrl } from "@/lib/supabase/env";

export type CheckoutResult =
  | { ok: true; reference: string; authorizationUrl?: string; free?: boolean }
  | { ok: false; error: string };

type DiscountRow = {
  id: string;
  code: string;
  type: "percent" | "fixed";
  value: number;
  active: boolean;
  starts_at: string | null;
  expires_at: string | null;
  max_uses: number | null;
  uses: number;
  package_slugs: string[] | null;
};

/**
 * Starts a Paystack checkout for a package. The price is read from the
 * database at this moment and snapshotted onto the transaction so later
 * admin price changes never alter an in-flight purchase.
 */
export async function startCheckout(input: {
  packageSlug: string;
  discountCode?: string;
  projectId?: string | null;
}): Promise<CheckoutResult> {
  const session = await getOwnerSession();
  if (!session) return { ok: false, error: "Please sign in to continue." };
  if (session.profile.suspended_at) return { ok: false, error: "This account is suspended. Please contact support." };

  const email = session.user.email;
  if (!email) return { ok: false, error: "Your account needs an email address to receive a receipt." };
  if (isComplimentaryEmail(email)) {
    return { ok: false, error: "Your account has complimentary access to every package — there is nothing to pay." };
  }

  if (rateLimited(`checkout:${session.profile.id}`, 10, 10 * 60 * 1000)) {
    return { ok: false, error: "Too many checkout attempts. Please wait a few minutes and try again." };
  }

  const packageSlug = String(input.packageSlug ?? "").trim().toLowerCase();
  const pkg = await getPackageBySlug(packageSlug);
  if (!pkg || pkg.status !== "active") {
    return { ok: false, error: "That package is not available right now." };
  }

  const admin = createSupabaseAdminClient();
  let projectId: string | null = null;
  if (input.projectId && isUuid(input.projectId)) {
    try {
      const { data: project } = await admin
        .from("projects")
        .select("id, owner_id")
        .eq("id", input.projectId)
        .maybeSingle();
      if (project && project.owner_id === session.profile.id) projectId = project.id as string;
    } catch {
      projectId = null;
    }
  }

  // Promotional pricing is resolved here, on the server, at checkout time.
  // A missing, paused, scheduled, expired or deleted promotion falls back to
  // the catalogue price; the browser never supplies an amount.
  const checkoutNow = new Date();
  let promotion: PublicPromotionPrice | null = null;
  try {
    promotion = await getActivePromotionForPackage(pkg, checkoutNow);
  } catch {
    promotion = null;
  }
  const catalogueMinor = pkg.price_minor;
  const promotionPriceMinor = promotion ? Math.min(catalogueMinor, Math.max(0, promotion.discountedMinor)) : null;
  const baseMinor = promotionPriceMinor ?? catalogueMinor;
  const promotionMinor = promotionPriceMinor !== null ? Math.max(0, catalogueMinor - promotionPriceMinor) : 0;

  let discountMinor = 0;
  let discountRow: DiscountRow | null = null;
  const rawCode = String(input.discountCode ?? "").trim().toUpperCase().slice(0, 40);
  if (rawCode) {
    try {
      const { data } = await admin.from("discounts").select("*").ilike("code", rawCode).maybeSingle();
      discountRow = (data as DiscountRow | null) ?? null;
    } catch {
      discountRow = null;
    }
    if (!discountRow) return { ok: false, error: "That discount code is not valid." };
    const usesSoFar = Math.max(Number(discountRow.uses) || 0, await countDiscountUses(discountRow.id));
    const discountLike: DiscountLike = {
      code: discountRow.code,
      type: discountRow.type,
      value: discountRow.value,
      active: discountRow.active,
      starts_at: discountRow.starts_at,
      expires_at: discountRow.expires_at,
      max_uses: discountRow.max_uses,
      package_slugs: Array.isArray(discountRow.package_slugs) ? discountRow.package_slugs : [],
    };
    const check = validateDiscountForPurchase({
      discount: discountLike,
      packageSlug: pkg.slug,
      priceMinor: baseMinor,
      usesSoFar,
    });
    if (!check.ok) return { ok: false, error: check.error };
    discountMinor = check.discountMinor;
  }

  const totalDiscountMinor = Math.min(catalogueMinor, promotionMinor + discountMinor);
  const finalMinor = Math.max(0, catalogueMinor - totalDiscountMinor);
  const reference = generatePaymentReference();

  try {
    const { data: inserted, error } = await admin
      .from("transactions")
      .insert({
        reference,
        user_id: session.profile.id,
        project_id: projectId,
        package_id: pkg.id.startsWith("default-") ? null : pkg.id,
        package_slug: pkg.slug,
        package_name: pkg.name,
        amount_minor: finalMinor,
        original_amount_minor: catalogueMinor,
        currency: pkg.currency,
        status: "pending",
        channel: null,
        discount_id: discountRow?.id ?? null,
        discount_code: discountRow?.code ?? null,
        discount_amount_minor: totalDiscountMinor,
        promotion_id: promotion?.promotionId ?? null,
        promotion_name: promotion?.promotionName ?? null,
        promotion_discount_minor: promotionMinor,
        customer_email: email,
        metadata: {
          original_amount_minor: catalogueMinor,
          promotion: promotion
            ? {
                id: promotion.promotionId,
                name: promotion.promotionName,
                message: promotion.message,
                discount_type: promotion.discountType,
                discount_value: promotion.discountValue,
                original_minor: promotion.originalMinor,
                discounted_minor: promotion.discountedMinor,
                saved_minor: promotionMinor,
                expires_at: promotion.expiresAt,
              }
            : null,
          code_discount_minor: discountMinor,
          package_snapshot: {
            name: pkg.name,
            hosting_duration_days: pkg.hosting_duration_days,
            storage_limit_bytes: pkg.storage_limit_bytes,
            features: pkg.features,
          },
        },
      })
      .select("*")
      .single();
    if (error || !inserted) {
      return { ok: false, error: "Could not start the checkout. Please try again." };
    }

    // 100% discount — nothing to charge; grant after recording the zero-value transaction.
    if (finalMinor <= 0) {
      const fulfilled = await fulfillFreeTransaction(rowToTransaction(inserted));
      if (!fulfilled.ok) return { ok: false, error: fulfilled.error };
      return { ok: true, reference, free: true };
    }

    if (!isPaystackConfigured()) {
      await admin
        .from("transactions")
        .update({ status: "failed", gateway_response: { error: "PAYSTACK_SECRET_KEY missing" } })
        .eq("id", inserted.id);
      return { ok: false, error: "Online payments are not set up yet. Please try again later." };
    }
    const init = await initializeTransaction({
      email,
      amountMinor: finalMinor,
      currency: pkg.currency,
      reference,
      callbackUrl: `${getSiteUrl()}/payment/callback`,
      metadata: {
        transaction_id: inserted.id,
        user_id: session.profile.id,
        package_slug: pkg.slug,
        project_id: projectId,
        discount_code: discountRow?.code ?? null,
        promotion_id: promotion?.promotionId ?? null,
      },
    });

    if (!init.ok) {
      await admin
        .from("transactions")
        .update({
          status: "failed",
          gateway_response: { error: init.error, failed_at: new Date().toISOString() },
        })
        .eq("id", inserted.id);
      return { ok: false, error: init.error };
    }

    await admin
      .from("transactions")
      .update({
        authorization_url: init.authorizationUrl,
        gateway_response: { initialized: true, access_code: init.accessCode ? "set" : null },
      })
      .eq("id", inserted.id)
      .eq("status", "pending");

    return { ok: true, reference, authorizationUrl: init.authorizationUrl };
  } catch {
    return { ok: false, error: "Could not start the checkout. Check your connection and try again." };
  }
}
