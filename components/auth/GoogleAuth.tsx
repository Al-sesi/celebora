"use client";

import { useState } from "react";
import { signInWithGoogle } from "@/lib/actions/auth";
import { usePwa } from "@/components/pwa/PwaProvider";
import { authErrorClass, authNoticeClass } from "@/components/auth/styles";

export function GoogleLogo({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

export function AuthOfflineNotice({ text }: { text: string }) {
  const { online } = usePwa();
  if (online) return null;
  return (
    <p role="status" className={`mt-6 ${authNoticeClass}`}>
      {text}
    </p>
  );
}

export function GoogleAuthButton({ next }: { next?: string }) {
  const { online } = usePwa();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleClick() {
    setError("");
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setError("Google sign-in needs an internet connection. Reconnect and try again.");
      return;
    }
    setBusy(true);
    try {
      const result = await signInWithGoogle({ next });
      if (!result.ok || !result.url) {
        setBusy(false);
        setError(result.error || "Google sign-in could not be started. Please try again.");
        return;
      }
      window.location.assign(result.url);
    } catch {
      setBusy(false);
      setError("Google sign-in could not be started. Please try again.");
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleClick}
        disabled={busy || !online}
        aria-busy={busy}
        className="inline-flex w-full items-center justify-center gap-3 rounded-full border border-charcoal/20 bg-white px-6 py-3.5 text-[0.95rem] font-medium tracking-tight text-ink shadow-[var(--shadow-soft)] transition-all duration-300 ease-[var(--ease-lux)] hover:-translate-y-0.5 hover:border-ink hover:bg-cream disabled:pointer-events-none disabled:opacity-60"
      >
        <GoogleLogo size={18} />
        <span>{busy ? "Opening Google…" : "Continue with Google"}</span>
      </button>
      {error ? (
        <p role="alert" className={`mt-4 ${authErrorClass}`}>
          {error}
        </p>
      ) : null}
      {!online && !error ? (
        <p role="status" className={`mt-4 ${authNoticeClass}`}>
          Google sign-in needs an internet connection.
        </p>
      ) : null}
    </div>
  );
}

export function AuthDivider({ label = "Or continue with email" }: { label?: string }) {
  return (
    <div className="my-6 flex items-center gap-3 sm:gap-4" role="separator" aria-label={label}>
      <span className="h-px flex-1 bg-line" />
      <span className="shrink-0 text-center text-[0.66rem] uppercase tracking-[0.14em] text-muted sm:text-[0.68rem] sm:tracking-[0.16em]">
        {label}
      </span>
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}
