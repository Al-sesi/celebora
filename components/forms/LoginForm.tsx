"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";

/**
 * Login form UI.
 *
 * INTEGRATION POINT: authentication is not connected yet. The submit handler
 * simply surfaces a clear message instead of pretending to sign the user in.
 * Wire `handleSubmit` and the Google button to your auth provider (e.g. a
 * Next.js server action or an OAuth flow) when accounts go live.
 */
export function LoginForm() {
  const [status, setStatus] = useState<"idle" | "notice">("idle");

  return (
    <div className="w-full max-w-md rounded-[1.75rem] border border-line bg-white p-7 shadow-[var(--shadow-card)] sm:p-9">
      <h1 className="font-display text-[1.9rem] leading-tight text-ink sm:text-[2.2rem]">
        Welcome back
      </h1>
      <p className="mt-2.5 text-[0.95rem] leading-relaxed text-muted">
        Sign in to continue building and managing your celebration websites.
      </p>

      <form
        className="mt-8 flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          setStatus("notice");
        }}
      >
        <label className="flex flex-col gap-2">
          <span className="text-[0.78rem] font-medium uppercase tracking-[0.14em] text-charcoal/70">
            Email address
          </span>
          <input
            type="email"
            name="email"
            autoComplete="email"
            required
            placeholder="you@example.com"
            className="w-full rounded-2xl border border-line bg-ivory px-5 py-3.5 text-sm text-ink shadow-[inset_0_1px_2px_rgba(38,34,28,0.04)] transition-colors placeholder:text-muted/60 focus:border-gold focus:outline-none"
          />
        </label>

        <label className="flex flex-col gap-2">
          <span className="text-[0.78rem] font-medium uppercase tracking-[0.14em] text-charcoal/70">
            Password
          </span>
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            required
            placeholder="Your password"
            className="w-full rounded-2xl border border-line bg-ivory px-5 py-3.5 text-sm text-ink shadow-[inset_0_1px_2px_rgba(38,34,28,0.04)] transition-colors placeholder:text-muted/60 focus:border-gold focus:outline-none"
          />
        </label>

        <Button type="submit" variant="primary" size="lg" className="mt-2 w-full">
          Log in
          <Icon name="arrow-right" size={18} />
        </Button>
      </form>

      <div className="my-6 flex items-center gap-4">
        <span className="h-px flex-1 bg-line" />
        <span className="text-[0.7rem] uppercase tracking-[0.18em] text-muted">or</span>
        <span className="h-px flex-1 bg-line" />
      </div>

      <Button
        type="button"
        variant="outline"
        size="lg"
        className="w-full"
        onClick={() => setStatus("notice")}
      >
        <Icon name="sparkle" size={17} />
        Continue with Google
      </Button>

      {status === "notice" ? (
        <p
          role="status"
          className="mt-6 rounded-2xl border border-dashed border-gold/50 bg-blush-soft px-4 py-3.5 text-[0.82rem] leading-relaxed text-gold-deep"
        >
          Accounts are not connected yet. This form is ready for authentication — once
          sign-in goes live, this is exactly where you will continue.
        </p>
      ) : null}

      <p className="mt-7 text-center text-[0.85rem] text-muted">
        New here?{" "}
        <a href="/create" className="font-medium text-ink underline underline-offset-4">
          Create your website
        </a>
      </p>
    </div>
  );
}
