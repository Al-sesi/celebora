"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { INPUT_CLASS, LABEL_CLASS } from "@/components/admin/AdminKit";
import { PromotionPrice } from "@/components/sections/PromotionPrice";
import { Toggle } from "@/components/editor/ui";
import { savePromotion } from "@/lib/actions/admin-promotions";
import { formatMoney, majorToMinor, minorToMajor } from "@/lib/currencies";
import { formatDurationDays } from "@/lib/packages";
import {
  PROMOTION_STATUS_LABELS,
  discountedPriceMinor,
  promotionBadgeLabel,
  promotionStatus,
  type PromotionDiscountType,
  type PromotionStatus,
  type PublicPromotionPrice,
} from "@/lib/promotions";

export type PromotionFormPackage = {
  slug: string;
  name: string;
  tagline: string;
  currency: string;
  priceMinor: number;
  featured: boolean;
  billingNote: string;
  hostingDurationDays: number;
};

export type PromotionFormValues = {
  id: string | null;
  name: string;
  message: string;
  description: string;
  discountType: PromotionDiscountType;
  /** Percent: whole number. Fixed: major units in the platform default currency. */
  discountValue: string;
  startsAt: string;
  expiresAt: string;
  active: boolean;
  activatedAt: string | null;
  plans: { packageSlug: string; originalPrice: string }[];
};

const STATUS_HINTS: Record<PromotionStatus, string> = {
  draft: "Hidden by default. Customers see normal prices until you activate it.",
  paused: "Paused. Normal prices are showing on the site right now.",
  scheduled: "Will start on its own at the start date and time. Nothing is shown before then.",
  active: "Live now. Discounted price, badge and countdown show on the selected plans.",
  expired: "Expired. Normal prices are showing. Set a future expiry date to run it again.",
};

function toLocalInput(iso: string): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function toIso(value: string): string {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}

function defaultMajorString(minor: number, currency: string): string {
  const major = minorToMajor(minor, currency);
  return String(Math.round(major * 100) / 100);
}

export function PromotionForm({
  initial,
  packages,
  defaultCurrency,
  serverNowMs,
}: {
  initial: PromotionFormValues;
  packages: PromotionFormPackage[];
  defaultCurrency: string;
  /** Authoritative server time captured when the page rendered. */
  serverNowMs: number;
}) {
  const router = useRouter();
  const isNew = !initial.id;
  const [name, setName] = useState(initial.name);
  const [message, setMessage] = useState(initial.message);
  const [description, setDescription] = useState(initial.description);
  const [discountType, setDiscountType] = useState<PromotionDiscountType>(initial.discountType);
  const [discountValue, setDiscountValue] = useState(initial.discountValue);
  const [startsAt, setStartsAt] = useState(toLocalInput(initial.startsAt));
  const [expiresAt, setExpiresAt] = useState(toLocalInput(initial.expiresAt));
  const [active, setActive] = useState(initial.active);
  const [selected, setSelected] = useState<Record<string, string>>(() =>
    Object.fromEntries(initial.plans.map((plan) => [plan.packageSlug, plan.originalPrice])),
  );
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function togglePlan(pkg: PromotionFormPackage) {
    setSelected((current) => {
      if (pkg.slug in current) {
        const next = { ...current };
        delete next[pkg.slug];
        return next;
      }
      return { ...current, [pkg.slug]: defaultMajorString(pkg.priceMinor, pkg.currency) };
    });
  }

  function setPlanPrice(slug: string, value: string) {
    setSelected((current) => ({ ...current, [slug]: value }));
  }

  const valueNumber = Number(discountValue);
  const percentRule = discountType === "percent";
  const ruleValid = Number.isFinite(valueNumber) && valueNumber > 0 && (!percentRule || (valueNumber <= 100 && Math.round(valueNumber) === valueNumber));
  const ruleValueMinor = percentRule ? Math.round(valueNumber) : majorToMinor(valueNumber, defaultCurrency);

  const selectedPackages = packages.filter((pkg) => pkg.slug in selected);

  function buildPreview(pkg: PromotionFormPackage, nowMs: number): PublicPromotionPrice | null {
    if (!ruleValid) return null;
    const originalMajor = Number(selected[pkg.slug]);
    if (!Number.isFinite(originalMajor) || originalMajor <= 0) return null;
    const originalMinor = majorToMinor(originalMajor, pkg.currency);
    if (originalMinor <= 0) return null;
    const discountedMinor = discountedPriceMinor(discountType, ruleValueMinor, originalMinor);
    if (discountedMinor >= originalMinor) return null;
    const expiresIso = toIso(expiresAt);
    const expiresMs = expiresIso ? new Date(expiresIso).getTime() : NaN;
    const previewExpiresAt =
      Number.isFinite(expiresMs) && expiresMs > nowMs ? expiresIso : new Date(nowMs + 48 * 3600 * 1000).toISOString();
    return {
      promotionId: initial.id ?? "preview",
      promotionName: name.trim() || "Promotion",
      message: message.trim() || "Limited-Time Offer",
      discountType,
      discountValue: ruleValueMinor,
      badgeLabel: promotionBadgeLabel(discountType, originalMinor, discountedMinor, pkg.currency),
      originalMinor,
      discountedMinor,
      savedMinor: originalMinor - discountedMinor,
      currency: pkg.currency,
      expiresAt: previewExpiresAt,
    };
  }

  const statusPreview = toIso(expiresAt)
    ? promotionStatus(
        {
          active,
          activatedAt: initial.activatedAt,
          startsAt: toIso(startsAt) || null,
          expiresAt: toIso(expiresAt),
        },
        new Date(serverNowMs),
      )
    : null;

  function submit() {
    setError("");
    startTransition(async () => {
      const res = await savePromotion({
        id: initial.id,
        name,
        message,
        description,
        discountType,
        discountValue: Number(discountValue),
        startsAt: toIso(startsAt),
        expiresAt: toIso(expiresAt),
        active,
        plans: Object.entries(selected).map(([packageSlug, originalPrice]) => ({
          packageSlug,
          originalPrice: Number(originalPrice),
        })),
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.push("/admin/promotions");
      router.refresh();
    });
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      className="flex flex-col gap-5"
    >
      <section className="rounded-[1.4rem] border border-line bg-white p-5 shadow-[var(--shadow-soft)]">
        <h2 className="font-display text-[1.25rem] text-ink">Offer details</h2>
        <p className="mt-1 text-[0.8rem] text-muted">Name it for your records, choose the public label customers will see, then set the discount rule.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className={LABEL_CLASS}>Promotion name</span>
            <input value={name} onChange={(e) => setName(e.target.value)} className={INPUT_CLASS} placeholder="e.g. Premium Launch Offer" maxLength={80} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={LABEL_CLASS}>Public offer message</span>
            <input
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className={INPUT_CLASS}
              placeholder="Limited-Time Offer"
              maxLength={60}
            />
            <span className="text-[0.74rem] text-muted">Short label shown above the discounted price, e.g. &ldquo;Special Launch Discount&rdquo;.</span>
          </label>
          <label className="flex flex-col gap-1.5 sm:col-span-2">
            <span className={LABEL_CLASS}>Internal description (optional)</span>
            <input value={description} onChange={(e) => setDescription(e.target.value)} className={INPUT_CLASS} placeholder="e.g. December campaign for Instagram and WhatsApp" maxLength={300} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={LABEL_CLASS}>Discount type</span>
            <select
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value === "fixed" ? "fixed" : "percent")}
              className={INPUT_CLASS}
            >
              <option value="percent">Percentage off</option>
              <option value="fixed">Fixed amount off</option>
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={LABEL_CLASS}>{percentRule ? "Percentage (1–100)" : `Amount off (${defaultCurrency})`}</span>
            <input
              type="number"
              min="1"
              step={percentRule ? "1" : "0.01"}
              max={percentRule ? "100" : undefined}
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              className={INPUT_CLASS}
              placeholder={percentRule ? "20" : "7000"}
            />
            <span className="text-[0.74rem] text-muted">
              {percentRule ? "Whole number from 1 to 100. The discounted price is calculated on the server." : "Taken off each selected plan's original price; never below zero."}
            </span>
          </label>
        </div>
      </section>

      <section className="rounded-[1.4rem] border border-line bg-white p-5 shadow-[var(--shadow-soft)]">
        <h2 className="font-display text-[1.25rem] text-ink">Included plans &amp; prices</h2>
        <p className="mt-1 text-[0.8rem] text-muted">Pick the plans this promotion applies to and confirm the original (strikethrough) price for each.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {packages.map((pkg) => {
            const checked = pkg.slug in selected;
            return (
              <button
                key={pkg.slug}
                type="button"
                aria-pressed={checked}
                onClick={() => togglePlan(pkg)}
                className={`rounded-full border px-3.5 py-1.5 text-[0.8rem] font-medium transition ${
                  checked ? "border-gold bg-blush-soft text-gold-deep" : "border-line bg-white text-charcoal hover:border-ink"
                }`}
              >
                {pkg.name}
              </button>
            );
          })}
        </div>

        {selectedPackages.length === 0 ? (
          <p className="mt-4 rounded-2xl border border-dashed border-line bg-ivory/60 px-4 py-5 text-[0.82rem] text-muted">
            Select at least one plan to include in this promotion.
          </p>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {selectedPackages.map((pkg) => {
              const preview = buildPreview(pkg, serverNowMs);
              return (
                <div key={pkg.slug} className="rounded-2xl border border-line bg-ivory/50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[0.9rem] font-medium text-ink">{pkg.name}</p>
                    <span className="text-[0.72rem] text-muted">Catalogue {formatMoney(pkg.priceMinor, pkg.currency)}</span>
                  </div>
                  <label className="mt-3 flex flex-col gap-1.5">
                    <span className={LABEL_CLASS}>Original price ({pkg.currency})</span>
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      inputMode="decimal"
                      value={selected[pkg.slug] ?? ""}
                      onChange={(e) => setPlanPrice(pkg.slug, e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </label>
                  {preview ? (
                    <p className="mt-2.5 text-[0.8rem] leading-relaxed text-muted">
                      Customer pays{" "}
                      <strong className="font-semibold text-ink">{formatMoney(preview.discountedMinor, preview.currency)}</strong> · saves{" "}
                      {formatMoney(preview.savedMinor, preview.currency)}
                    </p>
                  ) : (
                    <p className="mt-2.5 text-[0.8rem] leading-relaxed text-muted">
                      Enter a valid original price and a discount that lowers it to see the customer price.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="rounded-[1.4rem] border border-line bg-white p-5 shadow-[var(--shadow-soft)]">
        <h2 className="font-display text-[1.25rem] text-ink">Schedule &amp; visibility</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className={LABEL_CLASS}>Starts (optional)</span>
            <input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} className={INPUT_CLASS} />
            <span className="text-[0.74rem] text-muted">Leave blank to start as soon as it is active. A future start schedules it.</span>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={LABEL_CLASS}>Expires</span>
            <input type="datetime-local" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} className={INPUT_CLASS} />
            <span className="text-[0.74rem] text-muted">Required. The countdown ends at this exact time and normal prices return automatically.</span>
          </label>
        </div>
        <div className="mt-4">
          <Toggle
            checked={active}
            onChange={setActive}
            label="Activate on the pricing page"
            hint="Off keeps the promotion hidden (Draft or Paused). Turn on for an immediate offer or a scheduled one."
          />
          {statusPreview ? (
            <p className="mt-3 rounded-2xl border border-line bg-cream/60 px-4 py-3 text-[0.82rem] leading-relaxed text-charcoal">
              <span className="font-semibold text-ink">Status when saved: {PROMOTION_STATUS_LABELS[statusPreview]}.</span>{" "}
              {STATUS_HINTS[statusPreview]}
            </p>
          ) : (
            <p className="mt-3 text-[0.8rem] text-muted">Set an expiry date and time to see the promotion status.</p>
          )}
        </div>
      </section>

      <section id="preview" className="scroll-mt-24 rounded-[1.4rem] border border-line bg-white p-5 shadow-[var(--shadow-soft)]">
        <h2 className="font-display text-[1.25rem] text-ink">Preview on the pricing page</h2>
        <p className="mt-1 text-[0.8rem] text-muted">How the affected plans look when the promotion is live. The timer is live and follows the expiry date above.</p>
        {selectedPackages.length === 0 ? (
          <p className="mt-4 rounded-2xl border border-dashed border-line bg-ivory/60 px-4 py-8 text-center text-[0.84rem] text-muted">
            Select a plan and enter valid prices to preview the promotion.
          </p>
        ) : (
          <div className="mt-4 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {selectedPackages.map((pkg) => {
              const preview = buildPreview(pkg, serverNowMs);
              const duration = formatDurationDays(pkg.hostingDurationDays);
              const subline = [pkg.billingNote, duration ? `${duration} online` : ""].filter(Boolean).join(" · ");
              return (
                <div
                  key={pkg.slug}
                  className={`relative flex flex-col overflow-hidden rounded-[1.75rem] border p-7 ${
                    pkg.featured ? "border-transparent bg-ink text-ivory" : "border-line bg-white"
                  }`}
                >
                  {pkg.featured ? (
                    <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-gold/20 blur-[80px]" />
                  ) : null}
                  <h3 className={`relative font-display text-[1.9rem] leading-none ${pkg.featured ? "text-ivory" : "text-ink"}`}>{pkg.name}</h3>
                  <p className={`relative mt-3 text-[0.9rem] leading-relaxed ${pkg.featured ? "text-ivory/65" : "text-muted"}`}>{pkg.tagline}</p>
                  {preview ? (
                    <PromotionPrice
                      promo={preview}
                      normalPriceLabel={formatMoney(pkg.priceMinor, pkg.currency)}
                      subline={subline}
                      serverNowMs={serverNowMs}
                      dark={pkg.featured}
                    />
                  ) : (
                    <div className="mt-7">
                      <p className={`font-display text-[1.5rem] leading-tight ${pkg.featured ? "text-gold-soft" : "text-gold-deep"}`}>
                        {formatMoney(pkg.priceMinor, pkg.currency)}
                      </p>
                      <p className={`mt-1 text-[0.75rem] uppercase tracking-[0.16em] ${pkg.featured ? "text-ivory/45" : "text-muted/80"}`}>{subline}</p>
                      <p className={`mt-3 text-[0.78rem] ${pkg.featured ? "text-gold-soft" : "text-gold-deep"}`}>The offer does not lower this plan&rsquo;s price yet.</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="rounded-[1.4rem] border border-line bg-white p-5 shadow-[var(--shadow-soft)]">
        {error ? (
          <p role="alert" className="mb-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-2.5 text-[0.82rem] text-red-700">
            {error}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="submit"
            disabled={pending}
            className="inline-flex items-center justify-center rounded-full bg-[linear-gradient(100deg,#d9be7f,#c3a05b_45%,#9d7a38)] px-5 py-2.5 text-[0.82rem] font-semibold text-ink shadow-[var(--shadow-gold)] transition hover:brightness-[1.04] disabled:pointer-events-none disabled:opacity-50"
          >
            {pending ? "Saving…" : isNew ? "Create promotion" : "Save changes"}
          </button>
          <button
            type="button"
            onClick={() => router.push("/admin/promotions")}
            className="rounded-full border border-line bg-white px-4 py-2.5 text-[0.82rem] font-medium text-ink transition hover:border-ink"
          >
            Cancel
          </button>
        </div>
      </section>
    </form>
  );
}
