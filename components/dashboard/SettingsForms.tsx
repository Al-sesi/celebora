"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { changePassword, updateAvatar, updateProfile } from "@/lib/actions/auth";
import { prepareImage } from "@/lib/image-client";

const inputClass =
  "w-full rounded-2xl border border-line bg-white px-4 py-3 text-[0.92rem] text-ink outline-none transition placeholder:text-muted/70 focus:border-gold";
const labelClass = "text-[0.72rem] font-semibold uppercase tracking-[0.14em] text-muted";

export function ProfileSettings({
  initialName,
  initialPhone,
  email,
  initialAvatarUrl,
}: {
  initialName: string;
  initialPhone: string;
  email: string;
  initialAvatarUrl: string | null;
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [fullName, setFullName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone);
  const [avatarUrl, setAvatarUrl] = useState(initialAvatarUrl);
  const [busy, setBusy] = useState<"" | "profile" | "avatar">("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function handleProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    setBusy("profile");
    const result = await updateProfile({ fullName, phone });
    setBusy("");
    setMessage({ ok: result.ok, text: result.ok ? result.notice || "Profile saved." : result.error || "Profile could not be saved." });
    if (result.ok) router.refresh();
  }

  async function handleAvatar(file: File | undefined) {
    if (!file) return;
    setMessage(null);
    setBusy("avatar");
    try {
      const prepared = await prepareImage(file);
      const form = new FormData();
      form.append("file", new File([prepared.main], "avatar.jpg", { type: "image/jpeg" }));
      form.append("purpose", "avatar");
      const response = await fetch("/api/upload", { method: "POST", body: form });
      const data = (await response.json()) as { ok: boolean; path?: string; url?: string; error?: string };
      if (!data.ok || !data.path) throw new Error(data.error || "Your photo could not be uploaded.");
      const saved = await updateAvatar({ path: data.path });
      if (!saved.ok) throw new Error(saved.error || "Your photo could not be saved.");
      setAvatarUrl(data.url ?? null);
      setMessage({ ok: true, text: "Profile photo updated." });
      router.refresh();
    } catch (error) {
      setMessage({ ok: false, text: error instanceof Error ? error.message : "Your photo could not be uploaded." });
    } finally {
      setBusy("");
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div className="rounded-[1.75rem] border border-line bg-white p-6 shadow-[var(--shadow-soft)] sm:p-8">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <div className="relative h-20 w-20 shrink-0">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatarUrl} alt="" className="h-20 w-20 rounded-full object-cover" />
          ) : (
            <span className="grid h-20 w-20 place-items-center rounded-full bg-cream font-display text-[1.6rem] text-gold-deep">
              {(fullName.trim()[0] ?? "C").toUpperCase()}
            </span>
          )}
        </div>
        <div>
          <h2 className="font-display text-[1.45rem] leading-tight text-ink">Profile</h2>
          <p className="mt-1 text-[0.88rem] text-muted">Your name and photo appear on your account and activity.</p>
          <div className="mt-3 flex flex-wrap items-center gap-2.5">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => void handleAvatar(event.target.files?.[0])}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={busy === "avatar"}
              className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-[0.8rem] font-medium text-ink transition hover:border-ink disabled:opacity-50"
            >
              <Icon name="upload" size={14} />
              {busy === "avatar" ? "Uploading…" : avatarUrl ? "Change photo" : "Upload photo"}
            </button>
          </div>
        </div>
      </div>

      <form onSubmit={handleProfile} className="mt-7 grid gap-5 sm:grid-cols-2">
        <label className="flex flex-col gap-2">
          <span className={labelClass}>Full name</span>
          <input className={inputClass} value={fullName} onChange={(e) => setFullName(e.target.value)} required maxLength={90} autoComplete="name" />
        </label>
        <label className="flex flex-col gap-2">
          <span className={labelClass}>Phone number</span>
          <input className={inputClass} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+234 800 000 0000" autoComplete="tel" />
        </label>
        <label className="flex flex-col gap-2 sm:col-span-2">
          <span className={labelClass}>Email address</span>
          <input className={`${inputClass} bg-cream/60 text-muted`} value={email} readOnly disabled />
        </label>

        {message ? (
          <p
            role={message.ok ? "status" : "alert"}
            className={`sm:col-span-2 rounded-2xl px-4 py-3 text-[0.85rem] ${
              message.ok ? "border border-line bg-blush-soft text-gold-deep" : "border border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {message.text}
          </p>
        ) : null}

        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={busy === "profile"}
            className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-medium text-ivory transition hover:bg-charcoal disabled:opacity-50"
          >
            <Icon name="save" size={15} />
            {busy === "profile" ? "Saving…" : "Save profile"}
          </button>
        </div>
      </form>
    </div>
  );
}

export function PasswordSettings() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    if (newPassword.length < 8) {
      setMessage({ ok: false, text: "Your new password must be at least 8 characters." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setMessage({ ok: false, text: "The new passwords do not match." });
      return;
    }
    setBusy(true);
    const result = await changePassword({ currentPassword, newPassword });
    setBusy(false);
    if (result.ok) {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setMessage({ ok: true, text: result.notice || "Password updated." });
    } else {
      setMessage({ ok: false, text: result.error || "Password could not be updated." });
    }
  }

  return (
    <div className="rounded-[1.75rem] border border-line bg-white p-6 shadow-[var(--shadow-soft)] sm:p-8">
      <div className="flex items-center gap-3">
        <span className="grid h-11 w-11 place-items-center rounded-full bg-cream text-gold-deep">
          <Icon name="lock" size={18} />
        </span>
        <div>
          <h2 className="font-display text-[1.45rem] leading-tight text-ink">Password</h2>
          <p className="mt-0.5 text-[0.88rem] text-muted">Choose a strong password you do not use elsewhere.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 grid gap-4 sm:grid-cols-3">
        <label className="flex flex-col gap-2">
          <span className={labelClass}>Current password</span>
          <input
            type="password"
            className={inputClass}
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
        </label>
        <label className="flex flex-col gap-2">
          <span className={labelClass}>New password</span>
          <input
            type="password"
            className={inputClass}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            autoComplete="new-password"
            minLength={8}
            required
          />
        </label>
        <label className="flex flex-col gap-2">
          <span className={labelClass}>Confirm new password</span>
          <input
            type="password"
            className={inputClass}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            autoComplete="new-password"
            minLength={8}
            required
          />
        </label>

        {message ? (
          <p
            role={message.ok ? "status" : "alert"}
            className={`sm:col-span-3 rounded-2xl px-4 py-3 text-[0.85rem] ${
              message.ok ? "border border-line bg-blush-soft text-gold-deep" : "border border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {message.text}
          </p>
        ) : null}

        <div className="sm:col-span-3">
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-full border border-ink px-6 py-3 text-sm font-medium text-ink transition hover:bg-ink hover:text-ivory disabled:opacity-50"
          >
            <Icon name="shield" size={15} />
            {busy ? "Updating…" : "Update password"}
          </button>
        </div>
      </form>
    </div>
  );
}
