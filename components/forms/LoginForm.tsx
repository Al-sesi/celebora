"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { usePwa } from "@/components/pwa/PwaProvider";
import { AuthDivider, AuthOfflineNotice, GoogleAuthButton } from "@/components/auth/GoogleAuth";
import { describeAuthCallbackError } from "@/lib/auth-utils";
import { loginWithPassword, resendVerification } from "@/lib/actions/auth";
import {
  authCardClass,
  authErrorClass,
  authInputClass,
  authLabelClass,
  authNoticeClass,
} from "@/components/auth/styles";

export function LoginForm() {
  const router = useRouter();
  const { online } = usePwa();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? undefined;
  const callbackNotice = describeAuthCallbackError({
    error: searchParams.get("error"),
    error_code: searchParams.get("error_code"),
    error_description: searchParams.get("error_description"),
  });

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState<"" | "login" | "resend">("");
  const [error, setError] = useState(callbackNotice?.tone === "error" ? callbackNotice.message : "");
  const [errorCode, setErrorCode] = useState("");
  const [notice, setNotice] = useState(callbackNotice?.tone === "notice" ? callbackNotice.message : "");

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    setErrorCode("");
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setError("Signing in needs an internet connection. Reconnect and try again.");
      return;
    }
    setBusy("login");
    const result = await loginWithPassword({ email, password, next });
    if (!result.ok) {
      setBusy("");
      setError(result.error || "Sign in failed. Please try again.");
      setErrorCode(result.code ?? "");
      return;
    }
    router.replace(result.redirectTo || "/dashboard");
    router.refresh();
  }

  async function handleResend() {
    if (!email) {
      setError("Enter your email address above, then request a new link.");
      return;
    }
    setBusy("resend");
    const result = await resendVerification({ email });
    setBusy("");
    if (result.ok) {
      setError("");
      setErrorCode("");
      setNotice(result.notice || "A new verification link has been sent. Check your inbox.");
    } else {
      setError(result.error || "The verification email could not be sent. Please try again.");
    }
  }

  return (
    <div className={authCardClass}>
      <h1 className="font-display text-[1.9rem] leading-tight text-ink sm:text-[2.2rem]">Welcome back</h1>
      <p className="mt-2.5 text-[0.95rem] leading-relaxed text-muted">
        Sign in to continue building and managing your celebration websites.
      </p>

      <div className="mt-8">
        <GoogleAuthButton next={next} />
      </div>

      <AuthDivider />
      <AuthOfflineNotice text="You're offline. Signing in needs an internet connection." />

      <form className="flex flex-col gap-4" onSubmit={handleLogin} noValidate>
        <label className="flex flex-col gap-2">
          <span className={authLabelClass}>Email address</span>
          <input
            type="email"
            name="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            className={authInputClass}
          />
        </label>

        <label className="flex flex-col gap-2">
          <span className="flex items-center justify-between">
            <span className={authLabelClass}>Password</span>
            <a href="/forgot-password" className="text-[0.78rem] font-medium text-gold-deep underline-offset-4 hover:underline">
              Forgot password?
            </a>
          </span>
          <span className="relative">
            <input
              type={showPassword ? "text" : "password"}
              name="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Your password"
              className={`${authInputClass} pr-12`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-muted transition hover:text-ink"
            >
              <Icon name={showPassword ? "eye-off" : "eye"} size={18} />
            </button>
          </span>
        </label>

        <Button type="submit" variant="primary" size="lg" className="mt-2 w-full" disabled={busy === "login" || !online}>
          {busy === "login" ? "Signing in…" : "Log in"}
          {busy !== "login" && <Icon name="arrow-right" size={18} />}
        </Button>
      </form>

      {error ? (
        <div role="alert" className={`mt-6 ${authErrorClass}`}>
          <p>{error}</p>
          {errorCode === "email_not_confirmed" && (
            <button
              type="button"
              onClick={handleResend}
              disabled={busy === "resend"}
              className="mt-2 font-semibold underline underline-offset-4"
            >
              {busy === "resend" ? "Sending…" : "Resend verification email"}
            </button>
          )}
        </div>
      ) : null}

      {notice ? (
        <p role="status" className={`mt-6 ${authNoticeClass}`}>
          {notice}
        </p>
      ) : null}

      <p className="mt-7 text-center text-[0.85rem] text-muted">
        New here?{" "}
        <a href="/register" className="font-medium text-ink underline underline-offset-4">
          Create your account
        </a>
      </p>
    </div>
  );
}
