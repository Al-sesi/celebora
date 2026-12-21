"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { usePwa } from "@/components/pwa/PwaProvider";
import { PromotionPrice } from "@/components/sections/PromotionPrice";
import { Notice, inputClass, labelClass } from "@/components/editor/ui";
import { startCheckout } from "@/lib/actions/billing";
import { effectiveTransactionStatus, channelLabel, type TransactionRecord } from "@/lib/billing";
import { formatMoney } from "@/lib/currencies";
import { formatBytes } from "@/lib/format";
import { formatStorageAllowance, priceLabelFor, formatDurationDays, STATUS_LABELS, storageUsageSummary, type EffectivePlan, type Entitlements, type Package } from "@/lib/packages";
import type { PublicPromotionPrice } from "@/lib/promotions";
import type { StorageUsage } from "@/lib/packages-server";

type Props = {
  effective: EffectivePlan;
  entitlements: Entitlements;
  packages: Package[];
  promotions: Record<string, PublicPromotionPrice>;
  serverNowMs: number;
  usage: StorageUsage;
  transactions: TransactionRecord[];
  projectId?: string | null;
  preselect?: string | null;
  backHref: string;
  backLabel: string;
  nowMs: number;
};

function formatLongDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

const PLAN_STATUS_COPY: Record<EffectivePlan["status"], { label: string; className: string }> = {
  active: { label: "Active", className: "bg-ink text-ivory" },
  expired: { label: "Expired", className: "bg-red-50 text-red-700" },
  cancelled: { label: "Cancelled", className: "bg-red-50 text-red-700" },
  none: { label: "No package yet", className: "bg-cream text-gold-deep" },
};

const TXN_STATUS_STYLE: Record<string, string> = {
  success: "bg-[#e8f3ec] text-[#1e6b3a]",
  pending: "bg-cream text-gold-deep",
  failed: "bg-red-50 text-red-700",
  abandoned: "bg-cream text-muted",
  refunded: "bg-[#eef0f7] text-[#3a4780]",
};

export function BillingPanel({ effective, entitlements, packages, promotions, serverNowMs, usage, transactions, projectId, preselect, backHref, backLabel, nowMs }: Props) {
  const router = useRouter();
  const { online } = usePwa();
  const [discountCode, setDiscountCode] = useState("");
  const [busySlug, setBusySlug] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!preselect) return;
    const timer = setTimeout(() => {
      document.getElementById(`pkg-${preselect}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 250);
    return () => clearTimeout(timer);
  }, [preselect]);

  const statusCopy = PLAN_STATUS_COPY[effective.status];
  const expiresMs = entitlements.expiresAt ? new Date(entitlements.expiresAt).getTime() : null;
  const daysLeft = expiresMs ? Math.ceil((expiresMs - nowMs) / 86400000) : null;

  const storage = storageUsageSummary(usage.usedBytes, entitlements.storageLimitBytes);
  const barTone = storage.status === "full" || storage.status === "critical" ? "bg-red-500" : storage.status === "warning" ? "bg-gold" : "bg-ink";

  const activePackages = useMemo(() => packages.filter((p) => p.status === "active"), [packages]);

  async function checkout(pkg: Package) {
    if (busySlug) return;
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setError("Payments need an internet connection. Reconnect to pay securely through Paystack — nothing has been charged.");
      return;
    }
    setBusySlug(pkg.slug);
    setError("");
    try {
      const result = await startCheckout({
        packageSlug: pkg.slug,
        discountCode: discountCode.trim() || undefined,
        projectId: projectId ?? undefined,
      });
      if (!result.ok) {
        setError(result.error);
        setBusySlug(null);
        return;
      }
      if (result.authorizationUrl) {
        window.location.assign(result.authorizationUrl);
        return;
      }
      router.push(`/payment/callback?reference=${encodeURIComponent(result.reference)}`);
    } catch {
      setError("Could not start the checkout. Check your connection and try again.");
      setBusySlug(null);
    }
  }

  function scrollToPackages() {
    document.getElementById("packages")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const ctaFor = (pkg: Package): string => {
    if (effective.status === "active" && effective.planSlug === pkg.slug) return `Renew ${pkg.name}`;
    if (effective.status === "active" || effective.status === "expired") return `Upgrade to ${pkg.name}`;
    return `Buy ${pkg.name}`;
  };

  return (
    <div className="flex flex-col gap-6">
      <header>
        <Link href={backHref} className="inline-flex items-center gap-1.5 text-[0.82rem] text-muted transition hover:text-ink">
          <Icon name="arrow-left" size={14} />
          {backLabel}
        </Link>
        <h1 className="mt-3 font-display text-[2rem] leading-tight text-ink sm:text-[2.35rem]">Plan &amp; Billing</h1>
        <p className="mt-2 max-w-2xl text-[0.95rem] text-muted">
          Manage your package, check storage and review every payment.
        </p>
      </header>

      {projectId ? (
        <Notice ok text="Choose a package below to unlock publishing. You will return to your website once Paystack confirms the payment." />
      ) : null}
      {!online ? (
        <Notice
          ok
          text="You're offline. Package upgrades and payments go through Paystack and need an internet connection. The plan details shown here are a saved copy and may be out of date."
        />
      ) : null}

      {/* Current plan + storage */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <section className="rounded-[1.75rem] border border-line bg-white p-6 shadow-[var(--shadow-soft)] sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="eyebrow text-gold-deep">Current plan</p>
              <h2 className="mt-2 font-display text-[1.7rem] leading-tight text-ink">
                {effective.package ? effective.package.name : "Free draft"}
              </h2>
            </div>
            <span className={`rounded-full px-3 py-1 text-[0.64rem] font-semibold uppercase tracking-[0.14em] ${statusCopy.className}`}>
              {statusCopy.label}
            </span>
          </div>

          {effective.status === "active" && effective.package ? (
            <div className="mt-5 space-y-2 text-[0.88rem] text-charcoal/85">
              <p>
                {entitlements.startedAt ? <>Active since <strong className="font-medium text-ink">{formatLongDate(entitlements.startedAt)}</strong> · </> : null}
                {entitlements.expiresAt ? (
                  <>online until <strong className="font-medium text-ink">{formatLongDate(entitlements.expiresAt)}</strong></>
                ) : (
                  "Your package is active."
                )}
              </p>
              {daysLeft !== null ? (
                <p className="text-muted">
                  {daysLeft <= 0
                    ? "Expires today. Renew to keep RSVP, uploads and downloads running."
                    : `${daysLeft} day${daysLeft === 1 ? "" : "s"} remaining. Renew any time — the new term is added after your current expiry.`}
                </p>
              ) : null}
            </div>
          ) : effective.status === "expired" ? (
            <div className="mt-5 space-y-2 text-[0.88rem] leading-relaxed text-charcoal/85">
              <p>
                Your <strong className="font-medium text-ink">{effective.package?.name}</strong> package expired
                {entitlements.expiresAt ? ` on ${formatLongDate(entitlements.expiresAt)}` : ""}.
              </p>
              <p className="text-muted">
                Your websites and memories are safe and stay online and readable. RSVP, guest uploads and downloads are paused
                until you renew.
              </p>
            </div>
          ) : effective.status === "cancelled" ? (
            <div className="mt-5 space-y-2 text-[0.88rem] leading-relaxed text-charcoal/85">
              <p>This package was cancelled (for example after a refund). Websites stay readable, but RSVP, uploads and downloads are paused.</p>
            </div>
          ) : (
            <div className="mt-5 space-y-2 text-[0.88rem] leading-relaxed text-charcoal/85">
              <p>You are drafting for free. Choose a package to publish your website and unlock RSVP, guest uploads and downloads.</p>
            </div>
          )}

          <div className="mt-6 flex flex-wrap gap-2.5">
            {effective.status !== "active" ? (
              <button
                type="button"
                onClick={scrollToPackages}
                className="inline-flex items-center gap-1.5 rounded-full bg-[linear-gradient(100deg,#d9be7f,#c3a05b_45%,#9d7a38)] px-5 py-2.5 text-[0.82rem] font-semibold text-ink shadow-[var(--shadow-gold)] transition hover:brightness-[1.04]"
              >
                <Icon name={effective.status === "expired" || effective.status === "cancelled" ? "refresh" : "star"} size={14} />
                {effective.status === "expired" || effective.status === "cancelled" ? "Renew your package" : "See packages"}
              </button>
            ) : (
              <button
                type="button"
                onClick={scrollToPackages}
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-5 py-2.5 text-[0.82rem] font-medium text-ink transition hover:border-ink"
              >
                <Icon name="arrow-up" size={14} />
                Renew or upgrade
              </button>
            )}
          </div>
        </section>

        <section className="rounded-[1.75rem] border border-line bg-white p-6 shadow-[var(--shadow-soft)] sm:p-7">
          <div className="flex items-center justify-between gap-3">
            <p className="eyebrow text-gold-deep">Storage</p>
            <p className="text-[0.76rem] text-muted">{storage.limitLabel} included</p>
          </div>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
            <p className="font-display text-[1.7rem] leading-none text-ink">{storage.usedLabel}</p>
            <p className="text-[0.8rem] text-muted">of {storage.limitLabel} used</p>
          </div>
          <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-cream" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={storage.percent} aria-label="Storage used">
            <div className={`h-full rounded-full transition-all ${barTone}`} style={{ width: `${storage.percent}%` }} />
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[0.8rem] text-muted">
            <span>
              {storage.percent}% used · {usage.fileCount} file{usage.fileCount === 1 ? "" : "s"}
              {usage.videoBytes > 0 ? ` · ${formatBytes(usage.videoBytes)} video` : ""}
            </span>
            <span className="font-medium text-ink">{storage.remainingLabel} remaining</span>
          </div>
          {storage.status === "full" ? (
            <div className="mt-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-2.5 text-[0.8rem] text-red-700">
              <p>Your storage is full. Uploads are paused until you upgrade or remove a few files.</p>
              <button type="button" onClick={scrollToPackages} className="mt-1.5 font-semibold underline underline-offset-4 hover:no-underline">
                Upgrade for more storage
              </button>
            </div>
          ) : storage.status === "critical" || storage.status === "warning" ? (
            <div className={`mt-3 rounded-2xl border px-4 py-2.5 text-[0.8rem] ${storage.status === "critical" ? "border-red-200 bg-red-50 text-red-700" : "border-line bg-blush-soft text-gold-deep"}`}>
              <p>
                {storage.status === "critical"
                  ? `Your storage is almost full — only ${storage.remainingLabel} left.`
                  : `You have used ${storage.percent}% of your storage — ${storage.remainingLabel} remaining.`}{" "}
                Upgrade your package or remove older files to keep uploading.
              </p>
              <button type="button" onClick={scrollToPackages} className="mt-1.5 font-semibold underline underline-offset-4 hover:no-underline">
                Upgrade for more storage
              </button>
            </div>
          ) : null}
        </section>
      </div>

      {/* Packages */}
      <section id="packages" className="scroll-mt-6 rounded-[1.75rem] border border-line bg-white p-6 shadow-[var(--shadow-soft)] sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow text-gold-deep">Packages</p>
            <h2 className="mt-2 font-display text-[1.6rem] leading-tight text-ink">Choose or change your package</h2>
            <p className="mt-1.5 max-w-2xl text-[0.88rem] leading-relaxed text-muted">
              Every package is a one-time payment. The price you see here is the price charged today.
            </p>
          </div>
          <label className="w-full sm:w-auto">
            <span className={labelClass}>Discount code</span>
            <input
              type="text"
              value={discountCode}
              onChange={(event) => setDiscountCode(event.target.value.toUpperCase())}
              placeholder="Optional"
              maxLength={40}
              className={`${inputClass} mt-1.5 sm:w-56`}
              autoComplete="off"
            />
          </label>
        </div>

        {error ? (
          <div className="mt-4">
            <Notice ok={false} text={error} />
          </div>
        ) : null}

        {activePackages.length === 0 ? (
          <p className="mt-6 rounded-2xl border border-line bg-cream/50 px-5 py-5 text-[0.88rem] text-muted">
            Packages are being updated right now. Please check back shortly.
          </p>
        ) : (
          <div className={`mt-6 grid gap-4 ${activePackages.length === 1 ? "md:grid-cols-1" : activePackages.length === 2 ? "md:grid-cols-2" : "md:grid-cols-3"}`}>
            {activePackages.map((pkg) => {
              const current = effective.status === "active" && effective.planSlug === pkg.slug;
              const promo = promotions[pkg.slug] ?? null;
              const subline = [
                pkg.billing_note,
                formatDurationDays(pkg.hosting_duration_days) ? `${formatDurationDays(pkg.hosting_duration_days)} online` : "",
                `${formatStorageAllowance(pkg.storage_limit_bytes)} storage`,
              ].filter(Boolean).join(" · ");
              return (
                <div
                  key={pkg.id}
                  id={`pkg-${pkg.slug}`}
                  className={`flex scroll-mt-24 flex-col rounded-[1.4rem] border p-5 transition ${
                    pkg.featured
                      ? "border-ink bg-ink text-ivory"
                      : current
                        ? "border-gold bg-cream/40"
                        : "border-line bg-white"
                  } ${preselect === pkg.slug ? "ring-2 ring-gold ring-offset-2 ring-offset-white" : ""}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className={`font-display text-[1.35rem] leading-tight ${pkg.featured ? "text-ivory" : "text-ink"}`}>{pkg.name}</h3>
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      {current ? (
                        <span className={`rounded-full px-2 py-0.5 text-[0.58rem] font-semibold uppercase tracking-[0.12em] ${pkg.featured ? "bg-gold text-ink" : "bg-ink text-ivory"}`}>
                          Current
                        </span>
                      ) : null}
                      {pkg.featured ? (
                        <span className="rounded-full bg-[linear-gradient(100deg,#d9be7f,#c3a05b_45%,#9d7a38)] px-2 py-0.5 text-[0.58rem] font-semibold uppercase tracking-[0.12em] text-ink">
                          Recommended
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <p className={`mt-1.5 text-[0.8rem] leading-relaxed ${pkg.featured ? "text-ivory/65" : "text-muted"}`}>{pkg.tagline}</p>
                  {promo ? (
                    <PromotionPrice promo={promo} normalPriceLabel={priceLabelFor(pkg)} subline={subline} serverNowMs={serverNowMs} dark={pkg.featured} className="mt-3" />
                  ) : (
                    <div className="mt-3">
                      <span className={`font-display text-[1.55rem] leading-none ${pkg.featured ? "text-gold-soft" : "text-gold-deep"}`}>
                        {priceLabelFor(pkg)}
                      </span>
                      <p className={`mt-1.5 text-[0.7rem] uppercase tracking-[0.14em] ${pkg.featured ? "text-ivory/50" : "text-muted/80"}`}>
                        {subline}
                      </p>
                    </div>
                  )}
                  <ul className="mt-4 flex flex-1 flex-col gap-2">
                    {pkg.features.slice(0, 6).map((feature) => (
                      <li key={feature} className="flex items-start gap-2">
                        <span className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full ${pkg.featured ? "bg-gold/20 text-gold-soft" : "bg-blush-soft text-gold-deep"}`}>
                          <Icon name="check" size={10} />
                        </span>
                        <span className={`text-[0.8rem] leading-snug ${pkg.featured ? "text-ivory/80" : "text-charcoal/80"}`}>{feature}</span>
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    onClick={() => void checkout(pkg)}
                    disabled={Boolean(busySlug) || !online}
                    className={`mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-[0.8rem] font-semibold transition disabled:cursor-wait disabled:opacity-60 ${
                      pkg.featured
                        ? "bg-[linear-gradient(100deg,#d9be7f,#c3a05b_45%,#9d7a38)] text-ink shadow-[var(--shadow-gold)] hover:brightness-[1.04]"
                        : "bg-ink text-ivory hover:bg-charcoal"
                    }`}
                  >
                    {busySlug === pkg.slug ? (
                      <>
                        <span className="h-2 w-2 animate-pulse rounded-full bg-current" />
                        Connecting to Paystack…
                      </>
                    ) : (
                      <>
                        <Icon name="lock" size={13} />
                        {ctaFor(pkg)}
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
        <p className="mt-4 flex items-start gap-1.5 text-[0.76rem] leading-relaxed text-muted">
          <Icon name="shield" size={13} className="mt-0.5 shrink-0" />
          Payments are processed securely by Paystack. Your package activates only after Paystack confirms the payment.
        </p>
      </section>

      {/* Payment history */}
      <section className="rounded-[1.75rem] border border-line bg-white p-6 shadow-[var(--shadow-soft)] sm:p-8">
        <p className="eyebrow text-gold-deep">Payments</p>
        <h2 className="mt-2 font-display text-[1.6rem] leading-tight text-ink">Payment history</h2>
        {transactions.length === 0 ? (
          <p className="mt-4 rounded-2xl border border-line bg-cream/50 px-5 py-5 text-[0.88rem] text-muted">
            No payments yet. Your receipts will appear here after your first purchase.
          </p>
        ) : (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-[0.84rem]">
              <thead>
                <tr className="border-b border-line text-[0.66rem] uppercase tracking-[0.14em] text-muted">
                  <th className="py-2.5 pr-3 font-semibold">Date</th>
                  <th className="px-3 py-2.5 font-semibold">Reference</th>
                  <th className="px-3 py-2.5 font-semibold">Package</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Amount</th>
                  <th className="px-3 py-2.5 font-semibold">Method</th>
                  <th className="py-2.5 pl-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {transactions.map((txn) => {
                  const display = effectiveTransactionStatus(txn, new Date(nowMs));
                  const receipt = display === "success" || display === "refunded";
                  return (
                    <tr key={txn.id}>
                      <td className="py-3 pr-3 text-muted">{formatShortDate(txn.created_at)}</td>
                      <td className="px-3 py-3">
                        {receipt ? (
                          <Link href={`/payment/receipt/${encodeURIComponent(txn.reference)}`} className="font-medium text-ink underline decoration-line underline-offset-4 hover:decoration-ink">
                            {txn.reference}
                          </Link>
                        ) : (
                          <span className="text-muted">{txn.reference}</span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-ink">{txn.package_name}</td>
                      <td className="px-3 py-3 text-right font-medium text-ink">
                        {formatMoney(txn.amount_minor, txn.currency)}
                        {txn.discount_amount_minor > 0 ? (
                          <span className="block text-[0.72rem] font-normal text-muted">
                            −{formatMoney(txn.discount_amount_minor, txn.currency)}{" "}
                            {txn.discount_code ?? (txn.promotion_discount_minor > 0 ? txn.promotion_name || "promotion" : "discount")}
                          </span>
                        ) : null}
                      </td>
                      <td className="px-3 py-3 text-muted">{txn.channel ? channelLabel(txn.channel) : "—"}</td>
                      <td className="py-3 pl-3">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-[0.68rem] font-semibold ${TXN_STATUS_STYLE[display] ?? "bg-cream text-muted"}`}>
                          {STATUS_LABELS[display]}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
