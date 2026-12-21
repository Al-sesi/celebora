"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { usePwa } from "@/components/pwa/PwaProvider";
import { AuthDivider, AuthOfflineNotice, GoogleAuthButton } from "@/components/auth/GoogleAuth";
import {
  registerAccount,
  requestPasswordReset,
  resendVerification,
  updatePasswordAfterReset,
} from "@/lib/actions/auth";
import {
  authCardClass,
  authErrorClass,
  authInputClass,
  authLabelClass,
  authNoticeClass,
} from "@/components/auth/styles";

function PasswordStrengthHint({ password }: { password: string }) {
  const checks = [
    { label: "8+ characters", pass: password.length >= 8 },
    { label: "A number", pass: /\d/.test(password) },
    { label: "Mixed case", pass: /[a-z]/.test(password) && /[A-Z]/.test(password) },
  ];
  if (!password) return null;
  return (
    <ul className="flex flex-wrap gap-2">
      {checks.map((check) => (
        <li
          key={check.label}
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.68rem] font-medium ${
            check.pass ? "bg-sage/15 text-sage" : "bg-cream text-muted"
          }`}
        >
          <Icon name={check.pass ? "check" : "close"} size={11} />
          {check.label}
        </li>
      ))}
    </ul>
  );
}

/* ------------------------------------------------------------------ */
/* Register                                                            */
/* ------------------------------------------------------------------ */
export function RegisterForm() {
  const router = useRouter();
  const { online } = usePwa();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? undefined;

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState<"" | "register">("");
  const [error, setError] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (fullName.trim().length < 2) return setError("Please enter your full name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError("Please enter a valid email address.");
    if (password.length < 8) return setError("Your password must be at least 8 characters.");
    if (password !== confirm) return setError("The two passwords do not match.");
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      return setError("Creating an account needs an internet connection. Reconnect and try again.");
    }

    setBusy("register");
    const result = await registerAccount({ fullName, email, password, next });
    if (!result.ok) {
      setBusy("");
      setError(result.error || "Your account could not be created. Please try again.");
      return;
    }
    if (result.code === "verify_email") {
      router.push(`/verify-email?email=${encodeURIComponent(email.trim().toLowerCase())}`);
      return;
    }
    router.replace(result.redirectTo || "/dashboard");
    router.refresh();
  }

  return (
    <div className={authCardClass}>
      <h1 className="font-display text-[1.9rem] leading-tight text-ink sm:text-[2.2rem]">Create your account</h1>
      <p className="mt-2.5 text-[0.95rem] leading-relaxed text-muted">
        Start building a beautiful celebration website in minutes.
      </p>

      <div className="mt-8">
        <GoogleAuthButton next={next ?? "/dashboard"} />
      </div>

      <AuthDivider />
      <AuthOfflineNotice text="You're offline. Creating an account needs an internet connection." />

      <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
        <label className="flex flex-col gap-2">
          <span className={authLabelClass}>Full name</span>
          <input
            type="text"
            name="fullName"
            autoComplete="name"
            required
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            placeholder="Your full name"
            className={authInputClass}
          />
        </label>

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
          <span className={authLabelClass}>Password</span>
          <span className="relative">
            <input
              type={showPassword ? "text" : "password"}
              name="password"
              autoComplete="new-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="At least 8 characters"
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
          <PasswordStrengthHint password={password} />
        </label>

        <label className="flex flex-col gap-2">
          <span className={authLabelClass}>Confirm password</span>
          <input
            type={showPassword ? "text" : "password"}
            name="confirmPassword"
            autoComplete="new-password"
            required
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
            placeholder="Re-enter your password"
            className={authInputClass}
          />
        </label>

        <Button type="submit" variant="primary" size="lg" className="mt-2 w-full" disabled={busy === "register" || !online}>
          {busy === "register" ? "Creating your account…" : "Create account"}
          {busy !== "register" && <Icon name="arrow-right" size={18} />}
        </Button>

        <p className="text-center text-[0.8rem] leading-relaxed text-muted">
          By creating an account, you agree to our{" "}
          <a href="/terms" className="font-medium text-ink underline underline-offset-4">
            Terms and Conditions
          </a>{" "}
          and{" "}
          <a href="/privacy" className="font-medium text-ink underline underline-offset-4">
            Privacy Policy
          </a>
          .
        </p>
      </form>

      {error ? (
        <p role="alert" className={`mt-6 ${authErrorClass}`}>
          {error}
        </p>
      ) : null}

      <p className="mt-7 text-center text-[0.85rem] text-muted">
        Already have an account?{" "}
        <a href="/login" className="font-medium text-ink underline underline-offset-4">
          Log in
        </a>
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Forgot password                                                     */
/* ------------------------------------------------------------------ */
export function ForgotPasswordForm() {
  const { online } = usePwa();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setError("Sending a reset link needs an internet connection. Reconnect and try again.");
      return;
    }
    setBusy(true);
    const result = await requestPasswordReset({ email });
    setBusy(false);
    if (!result.ok) {
      setError(result.error || "The reset email could not be sent. Please try again.");
      return;
    }
    setNotice(result.notice || "If an account exists for that email, a reset link is on its way.");
  }

  return (
    <div className={authCardClass}>
      <h1 className="font-display text-[1.9rem] leading-tight text-ink sm:text-[2.2rem]">Reset your password</h1>
      <p className="mt-2.5 text-[0.95rem] leading-relaxed text-muted">
        Enter the email address linked to your account and we will send you a link to choose a new password.
      </p>
      <AuthOfflineNotice text="You're offline. Sending a password reset link needs an internet connection." />

      <form className="mt-8 flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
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
        <Button type="submit" variant="primary" size="lg" className="mt-2 w-full" disabled={busy || !online}>
          {busy ? "Sending link…" : "Send reset link"}
          {!busy && <Icon name="mail" size={17} />}
        </Button>
      </form>

      {error ? (
        <p role="alert" className={`mt-6 ${authErrorClass}`}>
          {error}
        </p>
      ) : null}
      {notice ? (
        <p role="status" className={`mt-6 ${authNoticeClass}`}>
          {notice}
        </p>
      ) : null}

      <p className="mt-7 text-center text-[0.85rem] text-muted">
        Remembered it?{" "}
        <a href="/login" className="font-medium text-ink underline underline-offset-4">
          Back to log in
        </a>
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Reset password (after opening recovery link)                        */
/* ------------------------------------------------------------------ */
export function ResetPasswordForm() {
  const router = useRouter();
  const { online } = usePwa();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [expired, setExpired] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (password.length < 8) return setError("Your new password must be at least 8 characters.");
    if (password !== confirm) return setError("The two passwords do not match.");
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      return setError("Saving a new password needs an internet connection. Reconnect and try again.");
    }
    setBusy(true);
    const result = await updatePasswordAfterReset({ password });
    if (!result.ok) {
      setBusy(false);
      if (result.code === "no_session") setExpired(true);
      setError(result.error || "Your password could not be updated. Please try again.");
      return;
    }
    router.replace(result.redirectTo || "/dashboard");
    router.refresh();
  }

  return (
    <div className={authCardClass}>
      <h1 className="font-display text-[1.9rem] leading-tight text-ink sm:text-[2.2rem]">Choose a new password</h1>
      <p className="mt-2.5 text-[0.95rem] leading-relaxed text-muted">
        Pick a strong password you have not used before.
      </p>
      <AuthOfflineNotice text="You're offline. Saving a new password needs an internet connection." />

      <form className="mt-8 flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
        <label className="flex flex-col gap-2">
          <span className={authLabelClass}>New password</span>
          <input
            type="password"
            name="newPassword"
            autoComplete="new-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="At least 8 characters"
            className={authInputClass}
          />
          <PasswordStrengthHint password={password} />
        </label>
        <label className="flex flex-col gap-2">
          <span className={authLabelClass}>Confirm new password</span>
          <input
            type="password"
            name="confirmPassword"
            autoComplete="new-password"
            required
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
            placeholder="Re-enter your new password"
            className={authInputClass}
          />
        </label>
        <Button type="submit" variant="primary" size="lg" className="mt-2 w-full" disabled={busy || !online}>
          {busy ? "Saving…" : "Save new password"}
        </Button>
      </form>

      {error ? (
        <div role="alert" className={`mt-6 ${authErrorClass}`}>
          <p>{error}</p>
          {expired && (
            <a href="/forgot-password" className="mt-2 inline-block font-semibold underline underline-offset-4">
              Request a new reset link
            </a>
          )}
        </div>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Verify email                                                        */
/* ------------------------------------------------------------------ */
export function VerifyEmailPanel() {
  const searchParams = useSearchParams();
  const { online } = usePwa();
  const initialEmail = searchParams.get("email") ?? "";
  const [email, setEmail] = useState(initialEmail);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function handleResend(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setError("Sending a verification email needs an internet connection. Reconnect and try again.");
      return;
    }
    setBusy(true);
    const result = await resendVerification({ email });
    setBusy(false);
    if (!result.ok) {
      setError(result.error || "The verification email could not be sent. Please try again.");
      return;
    }
    setNotice(result.notice || "A new verification link has been sent. Check your inbox.");
  }

  return (
    <div className={authCardClass}>
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-blush-soft text-gold-deep">
        <Icon name="mail" size={22} />
      </span>
      <h1 className="mt-4 font-display text-[1.9rem] leading-tight text-ink sm:text-[2.2rem]">Verify your email</h1>
      <p className="mt-2.5 text-[0.95rem] leading-relaxed text-muted">
        {initialEmail ? (
          <>
            We sent a verification link to <span className="font-medium text-ink">{initialEmail}</span>. Open the link to
            activate your account, then sign in.
          </>
        ) : (
          "We sent you a verification link. Open the link in your inbox to activate your account, then sign in."
        )}
      </p>
      <AuthOfflineNotice text="You're offline. Resending a verification email needs an internet connection." />

      <form className="mt-7 flex flex-col gap-4" onSubmit={handleResend} noValidate>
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
        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={busy || !online}>
          {busy ? "Sending…" : "Resend verification email"}
        </Button>
      </form>

      {error ? (
        <p role="alert" className={`mt-6 ${authErrorClass}`}>
          {error}
        </p>
      ) : null}
      {notice ? (
        <p role="status" className={`mt-6 ${authNoticeClass}`}>
          {notice}
        </p>
      ) : null}

      <p className="mt-7 text-center text-[0.85rem] text-muted">
        Already verified?{" "}
        <a href="/login" className="font-medium text-ink underline underline-offset-4">
          Log in
        </a>
      </p>
    </div>
  );
}
