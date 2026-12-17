"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { INPUT_CLASS, LABEL_CLASS } from "@/components/admin/AdminKit";
import { Toggle } from "@/components/editor/ui";
import { savePackage } from "@/lib/actions/admin-packages";
import { CURRENCIES, SUPPORTED_CURRENCIES } from "@/lib/currencies";

export type PackageFormValues = {
  id: string | null;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  priceMajor: string;
  currency: string;
  billingNote: string;
  ctaLabel: string;
  features: string[];
  storageGb: string;
  hostingDurationDays: number;
  maxTemplates: number;
  rsvpEnabled: boolean;
  guestUploadsEnabled: boolean;
  galleryLimit: number;
  videoLimit: number;
  customDomainEnabled: boolean;
  maxEvents: number;
  status: string;
  featured: boolean;
  sortOrder: number;
};

export function PackageForm({ initial }: { initial: PackageFormValues }) {
  const router = useRouter();
  const isNew = !initial.id;
  const [slug, setSlug] = useState(initial.slug);
  const [name, setName] = useState(initial.name);
  const [tagline, setTagline] = useState(initial.tagline);
  const [description, setDescription] = useState(initial.description);
  const [priceMajor, setPriceMajor] = useState(initial.priceMajor);
  const [currency, setCurrency] = useState(initial.currency);
  const [billingNote, setBillingNote] = useState(initial.billingNote);
  const [ctaLabel, setCtaLabel] = useState(initial.ctaLabel);
  const [featuresText, setFeaturesText] = useState(initial.features.join("\n"));
  const [storageGb, setStorageGb] = useState(initial.storageGb);
  const [hostingDurationDays, setHostingDurationDays] = useState(String(initial.hostingDurationDays));
  const [maxTemplates, setMaxTemplates] = useState(String(initial.maxTemplates));
  const [galleryLimit, setGalleryLimit] = useState(String(initial.galleryLimit));
  const [videoLimit, setVideoLimit] = useState(String(initial.videoLimit));
  const [maxEvents, setMaxEvents] = useState(String(initial.maxEvents));
  const [rsvpEnabled, setRsvpEnabled] = useState(initial.rsvpEnabled);
  const [guestUploadsEnabled, setGuestUploadsEnabled] = useState(initial.guestUploadsEnabled);
  const [customDomainEnabled, setCustomDomainEnabled] = useState(initial.customDomainEnabled);
  const [status, setStatus] = useState(initial.status);
  const [featured, setFeatured] = useState(initial.featured);
  const [sortOrder, setSortOrder] = useState(String(initial.sortOrder));
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function submit() {
    setError("");
    startTransition(async () => {
      const res = await savePackage({
        id: initial.id,
        slug,
        name,
        tagline,
        description,
        priceMajor,
        currency,
        billingNote,
        ctaLabel,
        features: featuresText.split("\n").map((line) => line.trim()).filter(Boolean),
        storageGb,
        hostingDurationDays: Number(hostingDurationDays),
        maxTemplates: Number(maxTemplates),
        rsvpEnabled,
        guestUploadsEnabled,
        galleryLimit: Number(galleryLimit),
        videoLimit: Number(videoLimit),
        customDomainEnabled,
        maxEvents: Number(maxEvents),
        status,
        featured,
        sortOrder: Number(sortOrder),
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.push("/admin/packages");
      router.refresh();
    });
  }

  const currencyDef = CURRENCIES[SUPPORTED_CURRENCIES.includes(currency as (typeof SUPPORTED_CURRENCIES)[number]) ? (currency as (typeof SUPPORTED_CURRENCIES)[number]) : "NGN"];

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      className="flex flex-col gap-5"
    >
      <section className="rounded-[1.4rem] border border-line bg-white p-5 shadow-[var(--shadow-soft)]">
        <h2 className="font-display text-[1.25rem] text-ink">Identity</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className={LABEL_CLASS}>Name</span>
            <input value={name} onChange={(e) => setName(e.target.value)} className={INPUT_CLASS} placeholder="e.g. Signature" maxLength={80} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={LABEL_CLASS}>Identifier</span>
            <input
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className={`${INPUT_CLASS} disabled:bg-cream disabled:text-muted`}
              placeholder="signature"
              maxLength={40}
              disabled={!isNew}
            />
            <span className="text-[0.74rem] text-muted">
              {isNew ? "Lowercase letters and hyphens. This becomes the plan stored on customer accounts." : "The identifier is permanent so existing customers keep their plan."}
            </span>
          </label>
          <label className="flex flex-col gap-1.5 sm:col-span-2">
            <span className={LABEL_CLASS}>Tagline</span>
            <input value={tagline} onChange={(e) => setTagline(e.target.value)} className={INPUT_CLASS} maxLength={160} />
          </label>
          <label className="flex flex-col gap-1.5 sm:col-span-2">
            <span className={LABEL_CLASS}>Description</span>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} className={`${INPUT_CLASS} min-h-[92px]`} maxLength={600} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={LABEL_CLASS}>Button label</span>
            <input value={ctaLabel} onChange={(e) => setCtaLabel(e.target.value)} className={INPUT_CLASS} maxLength={60} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={LABEL_CLASS}>Billing note</span>
            <input value={billingNote} onChange={(e) => setBillingNote(e.target.value)} className={INPUT_CLASS} maxLength={80} />
          </label>
        </div>
      </section>

      <section className="rounded-[1.4rem] border border-line bg-white p-5 shadow-[var(--shadow-soft)]">
        <h2 className="font-display text-[1.25rem] text-ink">Pricing</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className={LABEL_CLASS}>Price</span>
            <div className="flex items-center gap-2">
              <span className="text-[0.95rem] font-medium text-charcoal">{currencyDef.symbol}</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={priceMajor}
                onChange={(e) => setPriceMajor(e.target.value)}
                className={INPUT_CLASS}
                placeholder="0"
              />
            </div>
            <span className="text-[0.74rem] text-muted">Enter 0 for a free package. Stored in {currency} minor units.</span>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={LABEL_CLASS}>Currency</span>
            <select value={currency} onChange={(e) => setCurrency(e.target.value)} className={INPUT_CLASS}>
              {SUPPORTED_CURRENCIES.map((code) => (
                <option key={code} value={code}>
                  {code} — {CURRENCIES[code].label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="mt-3 rounded-2xl border border-line bg-ivory/60 px-4 py-2.5 text-[0.78rem] leading-relaxed text-muted">
          Price changes apply to new purchases only. Checkouts already in progress keep the amount captured when they started.
        </p>
      </section>

      <section className="rounded-[1.4rem] border border-line bg-white p-5 shadow-[var(--shadow-soft)]">
        <h2 className="font-display text-[1.25rem] text-ink">Included features & limits</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 sm:col-span-2">
            <span className={LABEL_CLASS}>Feature list (one per line)</span>
            <textarea
              value={featuresText}
              onChange={(e) => setFeaturesText(e.target.value)}
              className={`${INPUT_CLASS} min-h-[130px]`}
              placeholder={"Everything in Classic\nEvery classic and premium design\nGuest photo uploads"}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={LABEL_CLASS}>Storage (GB)</span>
            <input type="number" min="0" step="0.01" value={storageGb} onChange={(e) => setStorageGb(e.target.value)} className={INPUT_CLASS} />
            <span className="text-[0.74rem] text-muted">1 GB = 1,073,741,824 bytes. Shared across every upload on the account — gallery media, covers, event photos, profile photo and guest uploads.</span>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={LABEL_CLASS}>Hosting duration (days)</span>
            <input type="number" min="0" step="1" value={hostingDurationDays} onChange={(e) => setHostingDurationDays(e.target.value)} className={INPUT_CLASS} />
            <span className="text-[0.74rem] text-muted">365 = 12 months, 730 = 24 months, 1095 = 36 months.</span>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={LABEL_CLASS}>Designs included</span>
            <input type="number" min="0" step="1" value={maxTemplates} onChange={(e) => setMaxTemplates(e.target.value)} className={INPUT_CLASS} />
            <span className="text-[0.74rem] text-muted">0 means every template in the catalogue.</span>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={LABEL_CLASS}>Schedule events</span>
            <input type="number" min="1" step="1" value={maxEvents} onChange={(e) => setMaxEvents(e.target.value)} className={INPUT_CLASS} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={LABEL_CLASS}>Photos per gallery</span>
            <input type="number" min="1" step="1" value={galleryLimit} onChange={(e) => setGalleryLimit(e.target.value)} className={INPUT_CLASS} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={LABEL_CLASS}>Videos per gallery</span>
            <input type="number" min="0" step="1" value={videoLimit} onChange={(e) => setVideoLimit(e.target.value)} className={INPUT_CLASS} />
          </label>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <Toggle checked={rsvpEnabled} onChange={setRsvpEnabled} label="RSVP" hint="Guests can respond on the website." />
          <Toggle checked={guestUploadsEnabled} onChange={setGuestUploadsEnabled} label="Guest uploads" hint="Guests can contribute photos and videos." />
          <Toggle checked={customDomainEnabled} onChange={setCustomDomainEnabled} label="Custom domain" hint="Owners can connect their own domain." />
        </div>
      </section>

      <section className="rounded-[1.4rem] border border-line bg-white p-5 shadow-[var(--shadow-soft)]">
        <h2 className="font-display text-[1.25rem] text-ink">Catalogue & availability</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <label className="flex flex-col gap-1.5">
            <span className={LABEL_CLASS}>Status</span>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className={INPUT_CLASS}>
              <option value="active">Active — shown on pricing & checkout</option>
              <option value="inactive">Inactive — hidden from new purchases</option>
              <option value="archived">Archived — retained for existing customers</option>
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={LABEL_CLASS}>Sort order</span>
            <input type="number" step="1" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} className={INPUT_CLASS} />
            <span className="text-[0.74rem] text-muted">Lower numbers appear first.</span>
          </label>
          <Toggle checked={featured} onChange={setFeatured} label="Recommended" hint="Marked as the featured choice on pricing." />
        </div>
      </section>

      <section className="rounded-[1.4rem] border border-line bg-white p-5 shadow-[var(--shadow-soft)]">
        {error ? (
          <p role="alert" className="mb-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-2.5 text-[0.82rem] text-red-700">
            {error}
          </p>
        ) : null}
        <div className="flex items-center gap-2">
          <button
            type="submit"
            disabled={pending}
            className="inline-flex items-center justify-center rounded-full bg-[linear-gradient(100deg,#d9be7f,#c3a05b_45%,#9d7a38)] px-5 py-2.5 text-[0.82rem] font-semibold text-ink shadow-[var(--shadow-gold)] transition hover:brightness-[1.04] disabled:pointer-events-none disabled:opacity-50"
          >
            {pending ? "Saving…" : isNew ? "Create package" : "Save changes"}
          </button>
          <button
            type="button"
            onClick={() => router.push("/admin/packages")}
            className="rounded-full border border-line bg-white px-4 py-2.5 text-[0.82rem] font-medium text-ink transition hover:border-ink"
          >
            Cancel
          </button>
        </div>
      </section>
    </form>
  );
}
