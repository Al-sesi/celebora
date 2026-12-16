"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { CopyLinkButton } from "@/components/templates/CopyLink";
import { Panel } from "@/components/editor/ui";

export function SharePanel({
  projectId,
  title,
  description,
  slug,
  status,
  coverUrl,
  guestUploadsEnabled,
}: {
  projectId: string;
  title: string;
  description: string;
  slug: string | null;
  status: "draft" | "published";
  coverUrl: string;
  guestUploadsEnabled: boolean;
}) {
  const [origin, setOrigin] = useState("");
  const [canNativeShare, setCanNativeShare] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setOrigin(window.location.origin);
      setCanNativeShare(typeof navigator.share === "function");
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const published = status === "published" && Boolean(slug);
  const publicUrl = published && slug ? `${origin}/w/${slug}` : "";
  const uploadUrl = published && slug && guestUploadsEnabled ? `${origin}/w/${slug}/upload` : "";

  const shareText = useMemo(() => {
    const name = title.trim() || "our celebration";
    return description.trim() ? `${name} — ${description.trim().slice(0, 140)}` : name;
  }, [title, description]);

  async function nativeShare() {
    if (!publicUrl) return;
    try {
      await navigator.share({ title: title.trim() || "Our celebration", text: shareText, url: publicUrl });
    } catch {
      // share sheet dismissed
    }
  }

  if (!published) {
    return (
      <div className="flex flex-col gap-6">
        <header>
          <Link
            href={`/dashboard/websites/${projectId}`}
            className="inline-flex items-center gap-1.5 text-[0.8rem] font-medium text-muted transition hover:text-ink"
          >
            <Icon name="arrow-left" size={14} />
            Back to editor
          </Link>
          <h1 className="mt-2 font-display text-[1.85rem] leading-tight text-ink sm:text-[2.1rem]">Share</h1>
        </header>
        <div className="rounded-[1.5rem] border border-dashed border-line bg-cream/40 px-6 py-10 text-center">
          <Icon name="share" size={22} className="mx-auto text-gold-deep" />
          <p className="mt-3 font-display text-[1.25rem] text-ink">Publish your website to unlock sharing</p>
          <p className="mx-auto mt-1 max-w-md text-[0.85rem] text-muted">
            Once published, you&apos;ll get a permanent link, a QR code, social sharing buttons and a ready-to-send WhatsApp message.
          </p>
          <Link
            href={`/dashboard/websites/${projectId}`}
            className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-ink px-5 py-2.5 text-[0.82rem] font-semibold text-ivory"
          >
            <Icon name="globe" size={14} />
            Open editor to publish
          </Link>
        </div>
      </div>
    );
  }

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${publicUrl}`)}`;
  const facebookHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(publicUrl)}`;
  const xHref = `https://twitter.com/intent/tweet?url=${encodeURIComponent(publicUrl)}&text=${encodeURIComponent(shareText)}`;
  const emailHref = `mailto:?subject=${encodeURIComponent(title.trim() || "You're invited")}&body=${encodeURIComponent(`${shareText}\n\n${publicUrl}`)}`;
  const qrImg = `/api/qr?data=${encodeURIComponent(publicUrl)}&size=640`;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link
            href={`/dashboard/websites/${projectId}`}
            className="inline-flex items-center gap-1.5 text-[0.8rem] font-medium text-muted transition hover:text-ink"
          >
            <Icon name="arrow-left" size={14} />
            Back to editor
          </Link>
          <h1 className="mt-2 font-display text-[1.85rem] leading-tight text-ink sm:text-[2.1rem]">Share my celebration website</h1>
          <p className="mt-1 text-[0.88rem] text-muted">
            Everything you need to invite guests — link, QR code and social posts.
          </p>
        </div>
        <Link
          href={`/dashboard/websites/${projectId}/guests`}
          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-4 py-2 text-[0.8rem] font-medium text-ink transition hover:border-ink"
        >
          <Icon name="users" size={14} />
          Guest list
        </Link>
      </header>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-5">
          <Panel title="Website link">
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <code className="min-w-0 flex-1 truncate rounded-full border border-line bg-cream/60 px-4 py-2.5 text-[0.84rem] text-ink">
                  {publicUrl || "Loading…"}
                </code>
                <CopyLinkButton text={publicUrl} className="rounded-full bg-ink px-4 py-2.5 text-[0.8rem] font-semibold text-ivory" />
              </div>
              <div className="flex flex-wrap gap-2">
                <a
                  href={`/w/${slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-2 text-[0.78rem] font-medium text-ink transition hover:border-ink"
                >
                  <Icon name="external" size={13} />
                  Open website
                </a>
                {canNativeShare ? (
                  <button
                    type="button"
                    onClick={nativeShare}
                    className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-2 text-[0.78rem] font-medium text-ink transition hover:border-ink"
                  >
                    <Icon name="share" size={13} />
                    More options
                  </button>
                ) : null}
              </div>
              <p className="text-[0.76rem] text-muted">
                This link is permanent. It only changes if you deliberately update the address in the editor.
              </p>
            </div>
          </Panel>

          <Panel title="Share it">
            <div className="grid gap-2.5 sm:grid-cols-2">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2.5 rounded-2xl border border-line bg-white px-4 py-3 text-[0.85rem] font-medium text-ink transition hover:border-[#25D366] hover:bg-[#25D366]/5"
              >
                <span className="grid h-8 w-8 place-items-center rounded-full bg-[#e7f7ee] text-[#1c8f4d]">
                  <Icon name="whatsapp" size={16} />
                </span>
                WhatsApp
              </a>
              <a
                href={facebookHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2.5 rounded-2xl border border-line bg-white px-4 py-3 text-[0.85rem] font-medium text-ink transition hover:border-[#1877F2] hover:bg-[#1877F2]/5"
              >
                <span className="grid h-8 w-8 place-items-center rounded-full bg-[#e8f0fd] text-[#1877F2]">
                  <Icon name="facebook" size={16} />
                </span>
                Facebook
              </a>
              <a
                href={xHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2.5 rounded-2xl border border-line bg-white px-4 py-3 text-[0.85rem] font-medium text-ink transition hover:border-ink"
              >
                <span className="grid h-8 w-8 place-items-center rounded-full bg-cream text-ink">
                  <Icon name="x" size={15} />
                </span>
                Share on X
              </a>
              <a
                href={emailHref}
                className="inline-flex items-center gap-2.5 rounded-2xl border border-line bg-white px-4 py-3 text-[0.85rem] font-medium text-ink transition hover:border-gold"
              >
                <span className="grid h-8 w-8 place-items-center rounded-full bg-cream text-gold-deep">
                  <Icon name="mail" size={16} />
                </span>
                Email invitation
              </a>
            </div>
            <p className="mt-3 text-[0.76rem] leading-relaxed text-muted">
              To share on Instagram, copy the link or save the QR code and share it in your story or bio.
            </p>
          </Panel>

          <Panel title="Social preview" description="How your link looks when shared on WhatsApp, Facebook and X.">
            <div className="overflow-hidden rounded-2xl border border-line bg-white">
              {coverUrl ? (
                <div className="relative h-[190px] w-full">
                  <Image src={coverUrl} alt="" fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover" />
                </div>
              ) : (
                <div className="grid h-[150px] w-full place-items-center bg-[linear-gradient(120deg,#fbf6ec,#f1e4cb)]">
                  <span className="font-display text-[1.4rem] text-gold-deep">{title.trim() || "Your celebration"}</span>
                </div>
              )}
              <div className="px-4 py-3.5">
                <p className="text-[0.68rem] uppercase tracking-[0.14em] text-muted">{origin ? origin.replace(/^https?:\/\//, "") : "…"}</p>
                <p className="mt-1 truncate font-display text-[1.08rem] text-ink">{title.trim() || "Your celebration"}</p>
                <p className="mt-0.5 line-clamp-2 text-[0.8rem] text-muted">
                  {description.trim() || "You're invited — view the details, RSVP and see the gallery."}
                </p>
              </div>
            </div>
          </Panel>
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <Panel title="QR code">
            <div className="flex flex-col items-center gap-4">
              <div className="rounded-2xl border border-line bg-white p-3 shadow-[var(--shadow-soft)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={qrImg} alt={`QR code linking to ${publicUrl}`} width={200} height={200} className="h-[200px] w-[200px]" />
              </div>
              <div className="grid w-full grid-cols-2 gap-2">
                <a
                  href={`/api/qr?data=${encodeURIComponent(publicUrl)}&size=1024&format=png&download=1&name=${slug}-qr`}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full border border-line bg-white px-3 py-2 text-[0.78rem] font-medium text-ink transition hover:border-ink"
                >
                  <Icon name="download" size={13} />
                  PNG
                </a>
                <a
                  href={`/api/qr?data=${encodeURIComponent(publicUrl)}&size=1024&format=svg&download=1&name=${slug}-qr`}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full border border-line bg-white px-3 py-2 text-[0.78rem] font-medium text-ink transition hover:border-ink"
                >
                  <Icon name="download" size={13} />
                  SVG
                </a>
              </div>
              <p className="text-center text-[0.75rem] leading-relaxed text-muted">
                Print it on invitations or add it to a table card. Scanning opens your website straight away.
              </p>
            </div>
          </Panel>

          {guestUploadsEnabled && uploadUrl ? (
            <Panel title="Guest photo uploads" description="Guests can send photos and videos for your approval.">
              <div className="flex flex-col gap-3">
                <code className="block truncate rounded-full border border-line bg-cream/60 px-4 py-2.5 text-[0.8rem] text-ink">{uploadUrl}</code>
                <div className="flex flex-wrap gap-2">
                  <CopyLinkButton text={uploadUrl} label="Copy upload link" className="rounded-full bg-ink px-4 py-2 text-[0.78rem] font-semibold text-ivory" />
                  <a
                    href={`/api/qr?data=${encodeURIComponent(uploadUrl)}&size=1024&format=png&download=1&name=${slug}-guest-uploads-qr`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-2 text-[0.78rem] font-medium text-ink transition hover:border-ink"
                  >
                    <Icon name="qr" size={13} />
                    Upload QR (PNG)
                  </a>
                </div>
                <div className="mx-auto rounded-2xl border border-line bg-white p-2.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/api/qr?data=${encodeURIComponent(uploadUrl)}&size=320`} alt="QR code for the guest upload page" width={150} height={150} className="h-[150px] w-[150px]" />
                </div>
                <p className="text-[0.75rem] leading-relaxed text-muted">
                  Guest uploads stay private until you approve them in the editor&apos;s Gallery tab.
                </p>
              </div>
            </Panel>
          ) : (
            <div className="rounded-[1.25rem] border border-line bg-cream/50 p-4 text-[0.78rem] leading-relaxed text-charcoal/80">
              <p className="inline-flex items-center gap-1.5 font-semibold text-ink">
                <Icon name="camera" size={14} className="text-gold-deep" />
                Collect guest photos
              </p>
              <p className="mt-1.5">
                Enable guest uploads in the editor&apos;s Gallery or Privacy tab to get a special upload link and QR code for your guests.
              </p>
              <Link
                href={`/dashboard/websites/${projectId}`}
                className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-1.5 text-[0.76rem] font-medium text-ink transition hover:border-ink"
              >
                Open editor
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function ShareFallback() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-12 w-64 animate-pulse rounded-full bg-cream" />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="h-[360px] animate-pulse rounded-[1.5rem] bg-cream" />
        <div className="h-[360px] animate-pulse rounded-[1.5rem] bg-cream" />
      </div>
    </div>
  );
}
