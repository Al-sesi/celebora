"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { INPUT_CLASS, LABEL_CLASS } from "@/components/admin/AdminKit";
import { Toggle } from "@/components/editor/ui";
import { saveDiscount } from "@/lib/actions/admin-discounts";

export type DiscountFormValues = {
  id: string | null;
  code: string;
  description: string;
  type: "percent" | "fixed";
  /** Percent: whole number. Fixed: major units in the platform default currency. */
  value: string;
  startsAt: string;
  expiresAt: string;
  maxUses: string;
  packageSlugs: string[];
  active: boolean;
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

export function DiscountForm({
  initial,
  packages,
  defaultCurrency,
}: {
  initial: DiscountFormValues;
  packages: { slug: string; name: string }[];
  defaultCurrency: string;
}) {
  const router = useRouter();
  const isNew = !initial.id;
  const [code, setCode] = useState(initial.code);
  const [description, setDescription] = useState(initial.description);
  const [type, setType] = useState<"percent" | "fixed">(initial.type);
  const [value, setValue] = useState(initial.value);
  const [startsAt, setStartsAt] = useState(toLocalInput(initial.startsAt));
  const [expiresAt, setExpiresAt] = useState(toLocalInput(initial.expiresAt));
  const [maxUses, setMaxUses] = useState(initial.maxUses);
  const [packageSlugs, setPackageSlugs] = useState<string[]>(initial.packageSlugs);
  const [active, setActive] = useState(initial.active);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function togglePackage(slug: string) {
    setPackageSlugs((current) => (current.includes(slug) ? current.filter((s) => s !== slug) : [...current, slug]));
  }

  function submit() {
    setError("");
    startTransition(async () => {
      const res = await saveDiscount({
        id: initial.id,
        code,
        description,
        type,
        value: Number(value),
        startsAt: toIso(startsAt),
        expiresAt: toIso(expiresAt),
        maxUses: maxUses.trim() === "" ? "" : Number(maxUses),
        packageSlugs,
        active,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.push("/admin/discounts");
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
        <h2 className="font-display text-[1.25rem] text-ink">Discount code</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className={LABEL_CLASS}>Code</span>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/\s+/g, ""))}
              className={`${INPUT_CLASS} font-mono uppercase`}
              placeholder="CELEBORA15"
              maxLength={40}
            />
            <span className="text-[0.74rem] text-muted">3–40 letters, numbers, hyphens or underscores. Customers enter it at checkout.</span>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={LABEL_CLASS}>Internal description</span>
            <input value={description} onChange={(e) => setDescription(e.target.value)} className={INPUT_CLASS} placeholder="e.g. Launch offer for Instagram" maxLength={300} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={LABEL_CLASS}>Type</span>
            <select value={type} onChange={(e) => setType(e.target.value === "fixed" ? "fixed" : "percent")} className={INPUT_CLASS}>
              <option value="percent">Percentage off</option>
              <option value="fixed">Fixed amount off</option>
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={LABEL_CLASS}>{type === "percent" ? "Percentage (1–100)" : `Amount off (${defaultCurrency})`}</span>
            <input
              type="number"
              min="1"
              step={type === "percent" ? "1" : "0.01"}
              max={type === "percent" ? "100" : undefined}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              className={INPUT_CLASS}
              placeholder={type === "percent" ? "15" : "5000"}
            />
            {type === "fixed" ? (
              <span className="text-[0.74rem] text-muted">A fixed discount never reduces a package below zero.</span>
            ) : null}
          </label>
        </div>
      </section>

      <section className="rounded-[1.4rem] border border-line bg-white p-5 shadow-[var(--shadow-soft)]">
        <h2 className="font-display text-[1.25rem] text-ink">Window & usage limits</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <label className="flex flex-col gap-1.5">
            <span className={LABEL_CLASS}>Starts (optional)</span>
            <input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} className={INPUT_CLASS} />
            <span className="text-[0.74rem] text-muted">Leave blank to start immediately.</span>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={LABEL_CLASS}>Expires (optional)</span>
            <input type="datetime-local" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} className={INPUT_CLASS} />
            <span className="text-[0.74rem] text-muted">Leave blank for no expiry.</span>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={LABEL_CLASS}>Maximum uses</span>
            <input type="number" min="1" step="1" value={maxUses} onChange={(e) => setMaxUses(e.target.value)} className={INPUT_CLASS} placeholder="Unlimited" />
            <span className="text-[0.74rem] text-muted">Leave blank for unlimited.</span>
          </label>
        </div>
      </section>

      <section className="rounded-[1.4rem] border border-line bg-white p-5 shadow-[var(--shadow-soft)]">
        <h2 className="font-display text-[1.25rem] text-ink">Applies to</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {packages.map((pkg) => {
            const checked = packageSlugs.includes(pkg.slug);
            return (
              <button
                key={pkg.slug}
                type="button"
                aria-pressed={checked}
                onClick={() => togglePackage(pkg.slug)}
                className={`rounded-full border px-3.5 py-1.5 text-[0.8rem] font-medium transition ${
                  checked ? "border-gold bg-blush-soft text-gold-deep" : "border-line bg-white text-charcoal hover:border-ink"
                }`}
              >
                {pkg.name}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-[0.74rem] text-muted">Leave all unselected to allow the code on every package.</p>
        <div className="mt-4">
          <Toggle checked={active} onChange={setActive} label="Active" hint="Inactive codes are rejected at checkout without being deleted." />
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
            {pending ? "Saving…" : isNew ? "Create discount" : "Save changes"}
          </button>
          <button
            type="button"
            onClick={() => router.push("/admin/discounts")}
            className="rounded-full border border-line bg-white px-4 py-2.5 text-[0.82rem] font-medium text-ink transition hover:border-ink"
          >
            Cancel
          </button>
        </div>
      </section>
    </form>
  );
}
