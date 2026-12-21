"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { usePwa } from "@/components/pwa/PwaProvider";
import { Notice } from "@/components/editor/ui";
import { PromotionPrice } from "@/components/sections/PromotionPrice";
import { startCheckout } from "@/lib/actions/billing";
import type { PublishPackageOption } from "@/lib/actions/projects";
import { formatStorageAllowance, priceLabelFor } from "@/lib/packages";

/**
 * Payment step shown when the owner asks to publish a website whose design
 * needs a package they do not hold. The package data comes from the server's
 * publish gate; the checkout is priced and verified server-side.
 */
export function PublishPaywall({
  pkg,
  projectId,
  serverNowMs,
  onClose,
  onPaid,
}: {
  pkg: PublishPackageOption;
  projectId: string;
  serverNowMs: number;
  onClose: () => void;
  onPaid: () => void | Promise<void>;
}) {
  const { online } = usePwa();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  const normalPriceLabel = priceLabelFor({ price_minor: pkg.priceMinor, currency: pkg.currency });
  const subline = pkg.billingNote || "One-time payment";
  const features = pkg.features.slice(0, 8);

  async function handleCheckout() {
    if (busy) return;
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setError("Payment needs an internet connection. Reconnect to pay securely through Paystack — nothing has been charged.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await startCheckout({
        packageSlug: pkg.slug,
        projectId,
        discountCode: code.trim() || undefined,
      });
      if (!result.ok) {
        setError(result.error || "Checkout could not be started. Please try again.");
        setBusy(false);
        return;
      }
      if (result.authorizationUrl) {
        window.location.assign(result.authorizationUrl);
        return;
      }
      if (result.free) {
        await onPaid();
        return;
      }
      setError("Checkout did not return a payment page. Please try again.");
      setBusy(false);
    } catch {
      setError("Checkout could not be started right now. Please try again.");
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[90] flex items-start justify-center overflow-y-auto bg-ink/70 p-4 backdrop-blur-sm sm:items-center sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="publish-paywall-title"
        className="my-auto w-full max-w-lg overflow-hidden rounded-[1.6rem] border border-line bg-white shadow-[var(--shadow-lift)]"
      >
        <div className="relative border-b border-line bg-[linear-gradient(120deg,#fbf4e4,#fffdf8)] px-5 py-5 sm:px-7">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close"
            className="absolute right-4 top-4 grid h-8 w-8 place-items-center rounded-full border border-line bg-white text-ink transition hover:border-ink disabled:opacity-50"
          >
            <Icon name="close" size={14} />
          </button>
          <p className="eyebrow text-gold-deep">Publish your website</p>
          <h2 id="publish-paywall-title" className="mt-1.5 pr-10 font-display text-[1.6rem] leading-tight text-ink">
            The {pkg.name} package
          </h2>
          {pkg.tagline ? <p className="mt-1 text-[0.88rem] text-charcoal/80">{pkg.tagline}</p> : null}
        </div>

        <div className="px-5 py-5 sm:px-7">
          {pkg.description ? <p className="text-[0.86rem] leading-relaxed text-muted">{pkg.description}</p> : null}

          {pkg.promo ? (
            <PromotionPrice
              promo={pkg.promo}
              normalPriceLabel={normalPriceLabel}
              subline={subline}
              serverNowMs={serverNowMs}
              className="mt-4"
            />
          ) : (
            <div className="mt-4">
              <p className="font-display text-[2rem] leading-none text-gold-deep">{normalPriceLabel}</p>
              <p className="mt-1.5 text-[0.74rem] uppercase tracking-[0.14em] text-muted">{subline}</p>
            </div>
          )}

          <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-line bg-cream/40 px-4 py-3">
            <Icon name="shield" size={16} className="mt-0.5 shrink-0 text-gold-deep" />
            <p className="text-[0.82rem] leading-relaxed text-charcoal/85">
              <span className="font-semibold text-ink">{formatStorageAllowance(pkg.storageLimitBytes)} of storage</span> for
              your photos, videos and files, applied to your account as soon as payment is verified.
            </p>
          </div>

          {features.length > 0 ? (
            <ul className="mt-4 grid gap-1.5 sm:grid-cols-2">
              {features.map((feature) => (
                <li key={feature} className="flex items-start gap-2 text-[0.8rem] text-charcoal/85">
                  <Icon name="check" size={13} className="mt-0.5 shrink-0 text-gold-deep" />
                  {feature}
                </li>
              ))}
            </ul>
          ) : null}

          <label className="mt-5 flex flex-col gap-1.5">
            <span className="text-[0.72rem] font-semibold uppercase tracking-[0.14em] text-muted">
              Discount code (optional)
            </span>
            <input
              value={code}
              onChange={(event) => setCode(event.target.value.toUpperCase())}
              placeholder="Enter code"
              autoComplete="off"
              spellCheck={false}
              maxLength={32}
              className="w-full rounded-2xl border border-line bg-white px-4 py-2.5 text-[0.88rem] text-ink outline-none transition placeholder:text-muted/70 focus:border-gold"
            />
          </label>

          {error ? <div className="mt-4"><Notice ok={false} text={error} /></div> : null}
          {!online ? (
            <div className="mt-4">
              <Notice ok text="You're offline. Payment is processed securely through Paystack and needs an internet connection. Your draft, photos and changes stay saved on this device." />
            </div>
          ) : null}

          <div className="mt-5 flex flex-col gap-2.5 sm:flex-row-reverse sm:items-center">
            <button
              type="button"
              onClick={() => void handleCheckout()}
              disabled={busy || !online}
              aria-busy={busy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[linear-gradient(100deg,#d9be7f,#c3a05b_45%,#9d7a38)] px-5 py-3 text-[0.86rem] font-semibold text-ink shadow-[var(--shadow-gold)] transition hover:brightness-[1.04] disabled:opacity-60 sm:w-auto sm:flex-1"
            >
              {busy ? (
                <>
                  Opening secure checkout…
                  <span aria-hidden className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                </>
              ) : (
                <>
                  <Icon name="lock" size={14} />
                  Pay &amp; publish
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="inline-flex w-full items-center justify-center rounded-full border border-line bg-white px-5 py-3 text-[0.84rem] font-medium text-ink transition hover:border-ink disabled:opacity-60 sm:w-auto"
            >
              Not now — keep editing
            </button>
          </div>

          <p className="mt-3 text-[0.74rem] leading-relaxed text-muted">
            Your draft, photos and changes stay saved if you cancel. Payment is verified on our server before publishing
            unlocks.
          </p>
        </div>
      </div>
    </div>
  );
}
