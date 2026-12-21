"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { usePwa } from "@/components/pwa/PwaProvider";
import { inputClass, labelClass, MiniButton, Notice, Panel, Toggle } from "@/components/editor/ui";
import { setGalleryPassword, setSitePassword } from "@/lib/actions/projects";
import type { SiteSettings } from "@/lib/types";

export function PrivacyTab({
  projectId,
  settings,
  onChange,
}: {
  projectId: string;
  settings: SiteSettings;
  onChange: (next: SiteSettings) => void;
}) {
  const router = useRouter();
  const { online } = usePwa();
  const [sitePassword, setSitePasswordValue] = useState("");
  const [galleryPassword, setGalleryPasswordValue] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const privacy = settings.privacy;
  const siteLocked = privacy.siteAccess === "password";
  const galleryLocked = privacy.galleryAccess === "private";

  function setPrivacy(patch: Partial<SiteSettings["privacy"]>) {
    onChange({ ...settings, privacy: { ...privacy, ...patch } });
  }

  async function applySitePassword(remove: boolean) {
    setMessage(null);
    if (!remove && sitePassword.trim().length < 4) {
      setMessage({ ok: false, text: "Use a password between 4 and 100 characters." });
      return;
    }
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setMessage({ ok: false, text: "Passwords are a security setting and need an internet connection. Nothing was changed." });
      return;
    }
    setBusy("site");
    let result: { ok: boolean; error?: string };
    try {
      result = await setSitePassword({ id: projectId, password: remove ? null : sitePassword });
    } catch {
      result = { ok: false, error: "The password could not be saved. Check your connection and try again." };
    }
    setBusy(null);
    if (!result.ok) {
      setMessage({ ok: false, text: result.error || "The website password could not be saved." });
      return;
    }
    setSitePasswordValue("");
    setMessage({ ok: true, text: remove ? "Website password removed. Your website is public." : "Website password saved." });
    router.refresh();
  }

  async function applyGalleryPassword(remove: boolean) {
    setMessage(null);
    if (!remove && galleryPassword.trim().length < 4) {
      setMessage({ ok: false, text: "Use a password between 4 and 100 characters." });
      return;
    }
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setMessage({ ok: false, text: "Passwords are a security setting and need an internet connection. Nothing was changed." });
      return;
    }
    setBusy("gallery");
    let result: { ok: boolean; error?: string };
    try {
      result = await setGalleryPassword({ id: projectId, password: remove ? null : galleryPassword });
    } catch {
      result = { ok: false, error: "The password could not be saved. Check your connection and try again." };
    }
    setBusy(null);
    if (!result.ok) {
      setMessage({ ok: false, text: result.error || "The gallery password could not be saved." });
      return;
    }
    setGalleryPasswordValue("");
    setMessage({ ok: true, text: remove ? "Gallery is public again." : "Gallery password saved." });
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      {message ? <Notice ok={message.ok} text={message.text} /> : null}
      {!online ? (
        <Notice ok text="You're offline. Access toggles are saved with your draft, but setting or removing passwords needs an internet connection." />
      ) : null}

      <Panel
        title="Website access"
        description={
          siteLocked
            ? "Your website is password-protected. Visitors enter the password before they see anything."
            : "Your website is open to anyone with the link."
        }
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="flex flex-1 flex-col gap-1.5">
            <span className={labelClass}>{siteLocked ? "Replace password" : "Set a password"}</span>
            <input
              type="password"
              className={inputClass}
              value={sitePassword}
              onChange={(e) => setSitePasswordValue(e.target.value)}
              placeholder="4–100 characters"
              autoComplete="new-password"
              maxLength={100}
            />
          </label>
          <div className="flex gap-2">
            <MiniButton tone="ink" onClick={() => void applySitePassword(false)} disabled={busy !== null || !online}>
              <Icon name="lock" size={14} />
              {busy === "site" ? "Saving…" : siteLocked ? "Replace" : "Set password"}
            </MiniButton>
            {siteLocked ? (
              <MiniButton onClick={() => void applySitePassword(true)} disabled={busy !== null || !online}>
                Remove
              </MiniButton>
            ) : null}
          </div>
        </div>
      </Panel>

      <Panel
        title="Gallery access"
        description={
          galleryLocked
            ? "Your gallery is private. Guests unlock it with a separate password; private albums are only visible once unlocked."
            : "Your gallery is public. You can still mark individual albums as private."
        }
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="flex flex-1 flex-col gap-1.5">
            <span className={labelClass}>{galleryLocked ? "Replace gallery password" : "Set a gallery password"}</span>
            <input
              type="password"
              className={inputClass}
              value={galleryPassword}
              onChange={(e) => setGalleryPasswordValue(e.target.value)}
              placeholder="4–100 characters"
              autoComplete="new-password"
              maxLength={100}
            />
          </label>
          <div className="flex gap-2">
            <MiniButton tone="ink" onClick={() => void applyGalleryPassword(false)} disabled={busy !== null || !online}>
              <Icon name="lock" size={14} />
              {busy === "gallery" ? "Saving…" : galleryLocked ? "Replace" : "Set password"}
            </MiniButton>
            {galleryLocked ? (
              <MiniButton onClick={() => void applyGalleryPassword(true)} disabled={busy !== null || !online}>
                Remove
              </MiniButton>
            ) : null}
          </div>
        </div>
      </Panel>

      <Panel title="Downloads & guest contributions" description="Choose how guests can interact with your photos.">
        <div className="flex flex-col gap-3">
          <Toggle
            checked={privacy.downloadsEnabled}
            onChange={(next) => setPrivacy({ downloadsEnabled: next })}
            label="Allow photo and video downloads"
            hint="When off, guests can view the gallery but not download individual files or albums."
          />
          <Toggle
            checked={privacy.guestUploadsEnabled}
            onChange={(next) => setPrivacy({ guestUploadsEnabled: next })}
            label="Accept guest photos and videos"
            hint="Adds a guest upload link and QR code. Contributions wait for your approval."
          />
        </div>
      </Panel>

      <Panel title="Search engines & sharing" description="Choose whether search engines may list your website.">
        <Toggle
          checked={privacy.searchIndexing !== false}
          onChange={(next) => setPrivacy({ searchIndexing: next })}
          label="Allow search engines to list this website"
          hint={
            siteLocked
              ? "Password-protected websites are never listed in search results, whatever this setting says. Remove the password to make the website eligible."
              : "When on and your website is published, search engines and AI search tools may show it in results with a preview of its title, details and photo. Turn off to keep it out of search results — your link, gallery and data stay exactly as they are."
          }
        />
      </Panel>

      <p className="text-[0.76rem] leading-relaxed text-muted">
        Photos and videos are stored privately and served through short-lived links. Password-protected pages cannot be
        reached by guessing file addresses.
      </p>
    </div>
  );
}
