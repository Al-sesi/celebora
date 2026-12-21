"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/site/Logo";
import { Icon } from "@/components/ui/Icon";
import { logout } from "@/lib/actions/auth";
import { clearPrivateOfflineData } from "@/lib/pwa/sync";

export function AccountSuspended({ email }: { email: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function signOut() {
    if (!navigator.onLine) return;
    setBusy(true);
    try {
      await logout();
    } catch {
      setBusy(false);
      return;
    }
    try {
      await clearPrivateOfflineData();
    } catch {
      // ignore
    }
    router.replace("/");
    router.refresh();
  }

  return (
    <div className="grid min-h-screen place-items-center bg-ivory px-4">
      <div className="w-full max-w-md rounded-[1.75rem] border border-line bg-white p-8 text-center shadow-[var(--shadow-card)]">
        <div className="mx-auto w-fit">
          <Logo />
        </div>
        <span className="mx-auto mt-6 grid h-12 w-12 place-items-center rounded-full bg-red-50 text-red-700">
          <Icon name="lock" size={20} />
        </span>
        <h1 className="mt-4 font-display text-[1.7rem] leading-tight text-ink">This account is suspended</h1>
        <p className="mt-2 text-[0.9rem] leading-relaxed text-muted">
          Access to the dashboard for <span className="font-medium text-ink">{email}</span> has been paused. Please contact support if you believe this is a mistake.
        </p>
        <button
          type="button"
          onClick={signOut}
          disabled={busy}
          className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-ink px-5 py-2.5 text-[0.82rem] font-semibold text-ivory transition hover:bg-charcoal disabled:opacity-60"
        >
          <Icon name="logout" size={14} />
          {busy ? "Signing out…" : "Sign out"}
        </button>
      </div>
    </div>
  );
}
