"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { usePwa } from "@/components/pwa/PwaProvider";
import { CopyLinkButton } from "@/components/templates/CopyLink";
import { DraftExpiryNotice } from "@/components/ui/DraftExpiry";
import { PublishPaywall } from "@/components/editor/PublishPaywall";
import { Field, MiniButton, Notice } from "@/components/editor/ui";
import { checkSlugAvailability, changeSlug, publishProject, unpublishProject, type PublishPackageOption } from "@/lib/actions/projects";
import { PUBLISH_STATE_LABELS, projectDisplayState } from "@/lib/drafts";
import { slugify } from "@/lib/slug";
import { siteConfig } from "@/lib/site";

export function PublishTab({
  projectId,
  title,
  status,
  slug,
  planActive,
  planName,
  planStatus,
  publishState = "draft",
  expiresAt = null,
  publishedAt = null,
  serverNowMs,
  justPaid = false,
  autoPublish = false,
  onBeforePublish,
  onStatusChange,
}: {
  projectId: string;
  title: string;
  status: "draft" | "published";
  slug: string | null;
  planActive: boolean;
  planName: string;
  planStatus: "none" | "active" | "expired" | "cancelled";
  publishState?: string;
  expiresAt?: string | null;
  publishedAt?: string | null;
  serverNowMs: number;
  justPaid?: boolean;
  autoPublish?: boolean;
  onBeforePublish: () => Promise<void>;
  onStatusChange: (next: { status: "draft" | "published"; slug: string | null; publishState?: string }) => void;
}) {
  const { online } = usePwa();
  const [slugInput, setSlugInput] = useState(slug ?? "");
  const [lastSlug, setLastSlug] = useState(slug);
  const [check, setCheck] = useState<{ available: boolean; message: string; slug: string } | null>(null);
  const [checking, setChecking] = useState(false);
  const [busy, setBusy] = useState<"" | "publish" | "unpublish" | "link">("");
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [paywall, setPaywall] = useState<PublishPackageOption | null>(null);
  const [origin, setOrigin] = useState("");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoRef = useRef(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setOrigin(window.location.origin), 0);
    return () => window.clearTimeout(timer);
  }, []);

  if (lastSlug !== slug) {
    setLastSlug(slug);
    setSlugInput(slug ?? "");
  }

  const published = status === "published" && Boolean(slug);
  const publicUrl = published && slug ? `${origin}/w/${slug}` : "";
  const displayState = projectDisplayState({ status, published_at: publishedAt, publish_state: publishState });

  function scheduleCheck(value: string) {
    setSlugInput(value);
    setNotice(null);
    if (timerRef.current) clearTimeout(timerRef.current);
    const candidate = slugify(value);
    if (!candidate) {
      setCheck(null);
      return;
    }
    setChecking(true);
    timerRef.current = setTimeout(async () => {
      try {
        const result = await checkSlugAvailability({ slug: value, excludeId: projectId });
        setChecking(false);
        setCheck({ available: result.available, message: result.message, slug: result.slug });
      } catch {
        setChecking(false);
        setCheck(null);
        setNotice({ ok: false, text: "Link availability needs an internet connection. You can still type your link and publish when you're back online." });
      }
    }, 450);
  }

  async function runPublish(overrideSlug?: string) {
    setNotice(null);
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setNotice({ ok: false, text: "Publishing needs an internet connection. Your changes are saved on this device — publish once you're back online." });
      return;
    }
    setBusy("publish");
    try {
      await onBeforePublish();
      const result = await publishProject({ id: projectId, slug: (overrideSlug ?? slugInput).trim() || undefined });
      setBusy("");
      if (result.code === "payment_required" && result.requiredPackage) {
        setPaywall(result.requiredPackage);
        if (!publishedAt && publishState !== "awaiting_payment") {
          onStatusChange({ status, slug, publishState: "awaiting_payment" });
        }
        return;
      }
      if (!result.ok || !result.slug) {
        setNotice({ ok: false, text: result.error || "Your website could not be published. Please try again." });
        return;
      }
      setPaywall(null);
      onStatusChange({ status: "published", slug: result.slug, publishState: "published" });
      setNotice({ ok: true, text: `Your website is live at /w/${result.slug}` });
    } catch {
      setBusy("");
      setNotice({ ok: false, text: "Your website could not be published right now. Please try again." });
    }
  }

  async function handlePublish() {
    if (check && check.available === false) {
      setNotice({ ok: false, text: check.message });
      return;
    }
    await runPublish();
  }

  // Returning from a verified checkout: publish straight away.
  useEffect(() => {
    if (!autoPublish || autoRef.current) return;
    autoRef.current = true;
    void runPublish(slug ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPublish]);

  async function handleUnpublish() {
    setNotice(null);
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setNotice({ ok: false, text: "Unpublishing needs an internet connection. Your website is unchanged." });
      return;
    }
    setBusy("unpublish");
    const result = await unpublishProject({ id: projectId });
    setBusy("");
    if (!result.ok) {
      setNotice({ ok: false, text: result.error || "Your website could not be unpublished." });
      return;
    }
    onStatusChange({ status: "draft", slug, publishState: "unpublished" });
    setNotice({ ok: true, text: "Moved back to drafts. Your link is reserved and can be republished any time." });
  }

  async function handleChangeLink() {
    setNotice(null);
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setNotice({ ok: false, text: "Changing your link needs an internet connection. Your link is unchanged." });
      return;
    }
    if (check && check.available === false) {
      setNotice({ ok: false, text: check.message });
      return;
    }
    setBusy("link");
    const result = await changeSlug({ id: projectId, slug: slugInput });
    setBusy("");
    if (!result.ok || !result.slug) {
      setNotice({ ok: false, text: result.error || "Your link could not be updated." });
      return;
    }
    onStatusChange({ status, slug: result.slug });
    setNotice({ ok: true, text: `Your website link is now /w/${result.slug}` });
  }

  const suggested = slugify(title) || "my-celebration";
  const slugChanged = published ? slugify(slugInput) !== slug : false;
  const billingHref = `/dashboard/billing?project=${projectId}&next=${encodeURIComponent(`/dashboard/websites/${projectId}`)}`;
  const stateBadge =
    displayState === "published"
      ? "bg-ink text-ivory"
      : displayState === "paid"
        ? "bg-[linear-gradient(100deg,#d9be7f,#c3a05b_45%,#9d7a38)] text-ink"
        : "bg-cream text-gold-deep";

  return (
    <div className="flex flex-col gap-4">
      {notice ? <Notice ok={notice.ok} text={notice.text} /> : null}

      {!online ? (
        <Notice
          ok
          text="You're offline. Publishing, unpublishing, link changes and payments need an internet connection. Your saved changes stay on this device and will sync when you reconnect."
        />
      ) : null}

      {justPaid && displayState !== "published" ? (
        <Notice ok text="Payment verified — your package is active. Finish publishing your website below." />
      ) : null}

      {!published && expiresAt ? <DraftExpiryNotice expiresAt={expiresAt} serverNowMs={serverNowMs} /> : null}

      {!planActive && published && (planStatus === "expired" || planStatus === "cancelled") ? (
        <section className="rounded-[1.4rem] border border-gold/50 bg-blush-soft p-5">
          <div className="flex items-start gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink text-ivory">
              <Icon name="clock" size={16} />
            </span>
            <div className="min-w-0">
              <h3 className="font-display text-[1.15rem] leading-tight text-ink">
                Your {planName} package has {planStatus === "expired" ? "expired" : "been cancelled"}
              </h3>
              <p className="mt-1 text-[0.84rem] leading-relaxed text-charcoal/80">
                Your website stays online and readable for guests. RSVP, guest uploads and downloads are paused until you renew.
              </p>
              <a
                href={billingHref}
                className="mt-3.5 inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[0.8rem] font-medium text-ivory transition hover:bg-charcoal"
              >
                <Icon name="refresh" size={14} />
                Renew package
              </a>
            </div>
          </div>
        </section>
      ) : null}

      <section className="rounded-[1.4rem] border border-line bg-white p-5 shadow-[var(--shadow-soft)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-[1.25rem] leading-tight text-ink">Publishing</h3>
            <p className="mt-1 text-[0.82rem] text-muted">
              {published
                ? "Your website is live. Every change you save appears straight away."
                : "Edit freely and save as often as you like. Publishing needs the package that matches your design."}
            </p>
          </div>
          <span className={`rounded-full px-3 py-1 text-[0.68rem] font-semibold uppercase tracking-[0.14em] ${stateBadge}`}>
            {PUBLISH_STATE_LABELS[displayState]}
          </span>
        </div>

        {published && publicUrl ? (
          <div className="mt-5 rounded-2xl border border-line bg-cream/40 p-4">
            <p className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-muted">Your public link</p>
            <p className="mt-1.5 break-all font-display text-[1.1rem] text-ink">{publicUrl}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <a
                href={publicUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[0.8rem] font-medium text-ivory transition hover:bg-charcoal"
              >
                <Icon name="external" size={14} />
                Open website
              </a>
              <CopyLinkButton
                text={publicUrl}
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-4 py-2 text-[0.8rem] font-medium text-ink transition hover:border-ink"
              />
              <a
                href={`/dashboard/websites/${projectId}/share`}
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-4 py-2 text-[0.8rem] font-medium text-ink transition hover:border-ink"
              >
                <Icon name="qr" size={14} />
                QR & sharing
              </a>
              <a
                href={`/dashboard/websites/${projectId}/guests`}
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-4 py-2 text-[0.8rem] font-medium text-ink transition hover:border-ink"
              >
                <Icon name="users" size={14} />
                Guest list
              </a>
              <a
                href={`/dashboard/websites/${projectId}/domain`}
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-4 py-2 text-[0.8rem] font-medium text-ink transition hover:border-ink"
              >
                <Icon name="globe" size={14} />
                Custom domain
              </a>
            </div>
          </div>
        ) : null}

        <div className="mt-5 grid gap-4">
          <Field
            label={published ? "Website link" : "Choose your link (optional)"}
            hint="Lowercase letters, numbers and single hyphens. We will suggest one from your title if you leave this empty."
          >
            <span className="flex overflow-hidden rounded-2xl border border-line bg-white focus-within:border-gold">
              <span className="hidden items-center border-r border-line bg-cream/60 px-3.5 text-[0.8rem] text-muted sm:flex">
                {(origin || siteConfig.url).replace(/^https?:\/\//, "")}/w/
              </span>
              <input
                className="w-full bg-transparent px-4 py-2.5 text-[0.9rem] text-ink outline-none"
                value={slugInput}
                onChange={(event) => scheduleCheck(event.target.value)}
                placeholder={suggested}
                maxLength={64}
                spellCheck={false}
                autoCapitalize="none"
              />
            </span>
          </Field>
          {slugInput.trim() ? (
            <p className={`text-[0.8rem] ${check ? (check.available ? "text-gold-deep" : "text-red-700") : "text-muted"}`}>
              {checking ? "Checking availability…" : check ? check.message : slugInput === slug ? "This is your current link." : ""}
            </p>
          ) : null}

          <div className="flex flex-wrap gap-2.5">
            {!published ? (
              <MiniButton tone="gold" onClick={() => void handlePublish()} disabled={busy !== "" || checking || !online}>
                <Icon name="globe" size={15} />
                {busy === "publish" ? "Publishing…" : "Publish website"}
              </MiniButton>
            ) : (
              <>
                {slugChanged ? (
                  <MiniButton tone="gold" onClick={() => void handleChangeLink()} disabled={busy !== "" || checking || !online}>
                    <Icon name="link" size={15} />
                    {busy === "link" ? "Updating…" : "Update link"}
                  </MiniButton>
                ) : null}
                <MiniButton onClick={() => void handleUnpublish()} disabled={busy !== "" || !online}>
                  <Icon name="eye-off" size={15} />
                  {busy === "unpublish" ? "Working…" : "Unpublish (back to draft)"}
                </MiniButton>
              </>
            )}
          </div>
          {published && slugChanged ? (
            <p className="text-[0.78rem] leading-relaxed text-muted">
              Changing the link takes effect immediately. Any QR codes or invitations printed with the old link will stop working, so
              update shared links after changing it.
            </p>
          ) : null}
          {!published ? (
            <p className="text-[0.78rem] leading-relaxed text-muted">
              <a
                href={`/dashboard/websites/${projectId}/domain`}
                className="font-medium text-gold-deep underline-offset-2 hover:underline"
              >
                Custom domain
              </a>{" "}
              — prepare a domain you own while you finish your website.
            </p>
          ) : null}
          {!published && slug ? (
            <p className="text-[0.78rem] text-muted">
              Your reserved link /w/{slug} will be kept for this website when you publish.
            </p>
          ) : null}
        </div>
      </section>

      <section className="rounded-[1.4rem] border border-line bg-cream/40 p-5">
        <h4 className="font-display text-[1.05rem] text-ink">What happens when you publish</h4>
        <ul className="mt-3 grid gap-2 text-[0.84rem] text-charcoal/80">
          <li className="flex items-start gap-2"><Icon name="check" size={14} className="mt-0.5 shrink-0 text-gold-deep" /> Guests can open your website at its own link without an account.</li>
          <li className="flex items-start gap-2"><Icon name="check" size={14} className="mt-0.5 shrink-0 text-gold-deep" /> RSVP responses and guest photo uploads (if switched on) are collected in your dashboard.</li>
          <li className="flex items-start gap-2"><Icon name="check" size={14} className="mt-0.5 shrink-0 text-gold-deep" /> After the main event date, the website automatically shifts to a memories experience with your thank-you note.</li>
        </ul>
      </section>

      {paywall ? (
        <PublishPaywall
          pkg={paywall}
          projectId={projectId}
          serverNowMs={serverNowMs}
          onClose={() => setPaywall(null)}
          onPaid={async () => {
            setPaywall(null);
            await runPublish();
          }}
        />
      ) : null}
    </div>
  );
}
