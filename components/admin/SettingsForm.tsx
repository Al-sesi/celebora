"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Field, MiniButton, Notice, Panel, Toggle, inputClass } from "@/components/editor/ui";
import { updatePlatformSettings } from "@/lib/actions/admin-settings";
import { SUPPORTED_CURRENCIES, currencyDef } from "@/lib/currencies";
import type { PlatformSettings } from "@/lib/platform";

type NotificationKey = keyof PlatformSettings["emailNotifications"];

const NOTIFICATION_FIELDS: { key: NotificationKey; label: string; hint: string }[] = [
  { key: "welcome", label: "Welcome email", hint: "Sent when a new account is created." },
  { key: "paymentSuccess", label: "Payment successful", hint: "Receipt and plan confirmation after a verified payment." },
  { key: "paymentFailed", label: "Payment failed", hint: "Sent when a checkout fails or is declined." },
  { key: "websitePublished", label: "Website published", hint: "Confirmation with the live link when a site goes online." },
  { key: "rsvpReceived", label: "New RSVP", hint: "Alert to the host when a guest responds." },
  { key: "guestContribution", label: "Guest photo contribution", hint: "Alert to the host when a guest uploads media." },
  { key: "storageWarning", label: "Storage warning", hint: "Sent when an account nears its storage allowance." },
  { key: "packageExpiry", label: "Package expiry reminder", hint: "Reminder before a package hosting period ends." },
  { key: "draftExpiring3d", label: "Draft expires in 3 days", hint: "Reminder when an unpublished draft has 3 days left." },
  { key: "draftExpiring24h", label: "Draft expires in 24 hours", hint: "Final reminder before an unpublished draft is deleted." },
  { key: "draftExpired", label: "Draft expired and deleted", hint: "Confirmation after an expired draft and its files are removed." },
];

export function SettingsForm({ initial }: { initial: PlatformSettings }) {
  const router = useRouter();
  const [values, setValues] = useState<PlatformSettings>(initial);
  const [pending, startTransition] = useTransition();
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  function set<K extends keyof PlatformSettings>(key: K, value: PlatformSettings[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setNotice(null);
  }

  function setNotification(key: NotificationKey, value: boolean) {
    setValues((prev) => ({ ...prev, emailNotifications: { ...prev.emailNotifications, [key]: value } }));
    setNotice(null);
  }

  function setInt(key: "draftRetentionDays" | "draftStorageLimitMb", raw: string, min: number, max: number) {
    if (raw.trim() === "") return;
    const n = Math.round(Number(raw));
    if (!Number.isFinite(n)) return;
    set(key, Math.min(max, Math.max(min, n)));
  }

  function toggleCurrency(code: string) {
    setValues((prev) => {
      const has = prev.supportedCurrencies.includes(code);
      if (has && code === prev.defaultCurrency) return prev;
      const next = has ? prev.supportedCurrencies.filter((c) => c !== code) : [...prev.supportedCurrencies, code];
      return { ...prev, supportedCurrencies: next.length > 0 ? next : prev.supportedCurrencies };
    });
    setNotice(null);
  }

  function save() {
    startTransition(async () => {
      try {
        const result = await updatePlatformSettings(values);
        if (result.ok) {
          setNotice({ ok: true, text: "Settings saved." });
          router.refresh();
        } else {
          setNotice({ ok: false, text: result.error });
        }
      } catch {
        setNotice({ ok: false, text: "Settings could not be saved. Try again." });
      }
    });
  }

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      {notice ? <Notice ok={notice.ok} text={notice.text} /> : null}

      <Panel title="Branding & contact" description="Name, tagline and contact details shown across the platform.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Platform name">
            <input className={inputClass} value={values.platformName} maxLength={60} onChange={(e) => set("platformName", e.target.value)} />
          </Field>
          <Field label="Tagline">
            <input className={inputClass} value={values.tagline} maxLength={180} onChange={(e) => set("tagline", e.target.value)} />
          </Field>
          <Field label="Contact email">
            <input className={inputClass} type="email" value={values.contactEmail} maxLength={120} onChange={(e) => set("contactEmail", e.target.value)} />
          </Field>
          <Field label="Contact phone">
            <input className={inputClass} value={values.contactPhone} maxLength={60} onChange={(e) => set("contactPhone", e.target.value)} />
          </Field>
          <Field label="Location" className="sm:col-span-2">
            <input className={inputClass} value={values.contactLocation} maxLength={120} onChange={(e) => set("contactLocation", e.target.value)} />
          </Field>
        </div>
      </Panel>

      <Panel title="Pricing page content" description="Intro copy and currencies used on the public pricing page.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Eyebrow">
            <input className={inputClass} value={values.pricingEyebrow} maxLength={40} onChange={(e) => set("pricingEyebrow", e.target.value)} />
          </Field>
          <Field label="Heading">
            <input className={inputClass} value={values.pricingHeading} maxLength={120} onChange={(e) => set("pricingHeading", e.target.value)} />
          </Field>
          <Field label="Description" className="sm:col-span-2">
            <textarea
              className={`${inputClass} min-h-[84px] resize-y`}
              value={values.pricingDescription}
              maxLength={400}
              onChange={(e) => set("pricingDescription", e.target.value)}
            />
          </Field>
          <Field label="Footnote" className="sm:col-span-2">
            <textarea
              className={`${inputClass} min-h-[72px] resize-y`}
              value={values.pricingNote}
              maxLength={400}
              onChange={(e) => set("pricingNote", e.target.value)}
            />
          </Field>
          <Field label="Default currency" hint="Used for new packages and fixed-amount discounts.">
            <select className={inputClass} value={values.defaultCurrency} onChange={(e) => set("defaultCurrency", e.target.value)}>
              {SUPPORTED_CURRENCIES.map((code) => (
                <option key={code} value={code}>
                  {code} — {currencyDef(code).symbol}
                </option>
              ))}
            </select>
          </Field>
          <div className="flex flex-col gap-2">
            <span className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-muted">Currencies offered</span>
            <div className="flex flex-wrap gap-2">
              {SUPPORTED_CURRENCIES.map((code) => {
                const active = values.supportedCurrencies.includes(code);
                const locked = code === values.defaultCurrency;
                return (
                  <button
                    key={code}
                    type="button"
                    disabled={locked}
                    aria-pressed={active}
                    onClick={() => toggleCurrency(code)}
                    className={`rounded-full border px-3.5 py-1.5 text-[0.78rem] font-medium transition ${
                      active ? "border-ink bg-ink text-ivory" : "border-line bg-white text-ink hover:border-ink"
                    } disabled:cursor-not-allowed disabled:opacity-80`}
                    title={locked ? "The default currency is always offered." : undefined}
                  >
                    {code}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </Panel>

      <Panel
        title="Email notifications"
        description="Choose which automated emails are sent. Deliveries are only marked as sent after the email provider confirms them."
      >
        <div className="mb-4">
          <Field label="Sender address" hint="Shown as the From address on outgoing mail. Must be a verified sender with your email provider.">
            <input className={inputClass} value={values.emailFrom} maxLength={160} onChange={(e) => set("emailFrom", e.target.value)} />
          </Field>
        </div>
        <div className="grid gap-2.5 md:grid-cols-2">
          {NOTIFICATION_FIELDS.map((item) => (
            <Toggle
              key={item.key}
              checked={values.emailNotifications[item.key]}
              onChange={(next) => setNotification(item.key, next)}
              label={item.label}
              hint={item.hint}
            />
          ))}
        </div>
      </Panel>

      <Panel
        title="Drafts & publishing"
        description="Draft retention, temporary draft storage and the publishing payment requirement."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Draft retention (days)"
            hint="How long unpaid, unpublished drafts are kept before permanent deletion. 1 to 14 days; 14 is the maximum."
          >
            <input
              type="number"
              min={1}
              max={14}
              step={1}
              className={inputClass}
              value={values.draftRetentionDays}
              onChange={(e) => setInt("draftRetentionDays", e.target.value, 1, 14)}
            />
          </Field>
          <Field
            label="Draft storage limit (MB)"
            hint="Temporary storage for accounts without an active package. 10 to 2048 MB; paid packages use their own allowance."
          >
            <input
              type="number"
              min={10}
              max={2048}
              step={10}
              className={inputClass}
              value={values.draftStorageLimitMb}
              onChange={(e) => setInt("draftStorageLimitMb", e.target.value, 10, 2048)}
            />
          </Field>
        </div>
        <div className="mt-4">
          <Toggle
            checked={values.publishRequiresPayment}
            onChange={(next) => set("publishRequiresPayment", next)}
            label="Require a paid package before publishing"
            hint="When on, publishing checks that the account holds the package matching the selected design. Editing stays free either way."
          />
        </div>
      </Panel>

      <Panel title="Hosting & custom domains" description="Connection target and hosting terms shown to customers.">
        <div className="grid gap-4">
          <Field label="Custom domain CNAME target" hint="Customers point their domain's CNAME record to this host.">
            <input
              className={inputClass}
              value={values.customDomainTarget}
              maxLength={120}
              onChange={(e) => set("customDomainTarget", e.target.value)}
            />
          </Field>
          <Field label="Hosting note">
            <textarea
              className={`${inputClass} min-h-[84px] resize-y`}
              value={values.hostingNote}
              maxLength={500}
              onChange={(e) => set("hostingNote", e.target.value)}
            />
          </Field>
        </div>
      </Panel>

      <div className="flex items-center justify-end gap-3">
        {notice ? <span className="text-[0.8rem] text-muted">{notice.ok ? "Saved." : "Not saved."}</span> : null}
        <MiniButton type="submit" tone="ink" disabled={pending}>
          {pending ? "Saving…" : "Save settings"}
        </MiniButton>
      </div>
    </form>
  );
}
