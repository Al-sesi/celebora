"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { CopyLinkButton } from "@/components/templates/CopyLink";
import { Field, MiniButton, Notice } from "@/components/editor/ui";
import { checkSlugAvailability, changeSlug, publishProject, unpublishProject } from "@/lib/actions/projects";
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
  onStatusChange,
}: {
  projectId: string;
  title: string;
  status: "draft" | "published";
  slug: string | null;
  planActive: boolean;
  planName: string;
  planStatus: "none" | "active" | "expired" | "cancelled";
  onStatusChange: (next: { status: "draft" | "published"; slug: string | null }) => void;
}) {
  const [slugInput, setSlugInput] = useState(slug ?? "");
  const [lastSlug, setLastSlug] = useState(slug);
  const [check, setCheck] = useState<{ available: boolean; message: string; slug: string } | null>(null);
  const [checking, setChecking] = useState(false);
  const [busy, setBusy] = useState<"" | "publish" | "unpublish" | "link">("");
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [origin, setOrigin] = useState("");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
      const result = await checkSlugAvailability({ slug: value, excludeId: projectId });
      setChecking(false);
      setCheck({ available: result.available, message: result.message, slug: result.slug });
    }, 450);
  }

  async function handlePublish() {
    setNotice(null);
    if (check && check.available === false) {
      setNotice({ ok: false, text: check.message });
      return;
    }
    setBusy("publish");
    const result = await publishProject({ id: projectId, slug: slugInput.trim() || undefined });
    setBusy("");
    if (!result.ok || !result.slug) {
      setNotice({ ok: false, text: result.error || "Your website could not be published. Please try again." });
      return;
    }
    onStatusChange({ status: "published", slug: result.slug });
    setNotice({ ok: true, text: `Your website is live at /w/${result.slug}` });
  }

  async function handleUnpublish() {
    setNotice(null);
    setBusy("unpublish");
    const result = await unpublishProject({ id: projectId });
    setBusy("");
    if (!result.ok) {
      setNotice({ ok: false, text: result.error || "Your website could not be unpublished." });
      return;
    }
    onStatusChange({ status: "draft", slug });
    setNotice({ ok: true, text: "Moved back to drafts. Your link is reserved and can be republished any time." });
  }

  async function handleChangeLink() {
    setNotice(null);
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

  return (
    <div className="flex flex-col gap-4">
      {notice ? <Notice ok={notice.ok} text={notice.text} /> : null}

      {!planActive && !published ? (
        <section className="rounded-[1.4rem] border border-gold/50 bg-blush-soft p-5">
          <div className="flex items-start gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink text-ivory">
              <Icon name="lock" size={16} />
            </span>
            <div className="min-w-0">
              <h3 className="font-display text-[1.15rem] leading-tight text-ink">Choose a package to publish</h3>
              <p className="mt-1 text-[0.84rem] leading-relaxed text-charcoal/80">
                You can design and save this website as a draft for free. Publishing goes live once a package is active on your
                account.
              </p>
              <a
                href={billingHref}
                className="mt-3.5 inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[0.8rem] font-medium text-ivory transition hover:bg-charcoal"
              >
                <Icon name="star" size={14} />
                View packages
              </a>
            </div>
          </div>
        </section>
      ) : null}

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
                : "Save as a draft for as long as you like. Publish when you are ready to share."}
            </p>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-[0.68rem] font-semibold uppercase tracking-[0.14em] ${
              published ? "bg-ink text-ivory" : "bg-cream text-gold-deep"
            }`}
          >
            {published ? "Published" : "Draft"}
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
              planActive ? (
                <MiniButton tone="gold" onClick={() => void handlePublish()} disabled={busy !== "" || checking}>
                  <Icon name="globe" size={15} />
                  {busy === "publish" ? "Publishing…" : "Publish website"}
                </MiniButton>
              ) : (
                <a
                  href={billingHref}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[linear-gradient(100deg,#d9be7f,#c3a05b_45%,#9d7a38)] px-4 py-2 text-[0.8rem] font-medium text-ink shadow-[var(--shadow-gold)] transition hover:brightness-[1.04]"
                >
                  <Icon name="star" size={15} />
                  Choose a package
                </a>
              )
            ) : (
              <>
                {slugChanged ? (
                  <MiniButton tone="gold" onClick={() => void handleChangeLink()} disabled={busy !== "" || checking}>
                    <Icon name="link" size={15} />
                    {busy === "link" ? "Updating…" : "Update link"}
                  </MiniButton>
                ) : null}
                <MiniButton onClick={() => void handleUnpublish()} disabled={busy !== ""}>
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
    </div>
  );
}
