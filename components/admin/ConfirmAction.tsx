"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";

export type ActionOutcome = { ok: boolean; error?: string; message?: string };

const TONES: Record<string, string> = {
  line: "border border-line bg-white text-ink hover:border-ink",
  ink: "border border-transparent bg-ink text-ivory hover:bg-charcoal",
  gold: "border border-transparent bg-[linear-gradient(100deg,#d9be7f,#c3a05b_45%,#9d7a38)] text-ink shadow-[var(--shadow-gold)] hover:brightness-[1.04]",
  danger: "border border-red-200 bg-white text-red-700 hover:bg-red-50",
};

/**
 * Runs a bound server action with an optional confirmation step. Shows server
 * errors inline and refreshes the route after a successful mutation.
 */
export function ConfirmAction({
  run,
  confirm,
  children,
  tone = "line",
  className = "",
  pendingLabel = "Working…",
  onDone,
}: {
  run: () => Promise<ActionOutcome>;
  confirm?: string;
  children: ReactNode;
  tone?: "line" | "ink" | "gold" | "danger";
  className?: string;
  pendingLabel?: string;
  onDone?: (outcome: ActionOutcome) => void;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [note, setNote] = useState("");

  function handleClick() {
    if (confirm && !window.confirm(confirm)) return;
    setError("");
    setNote("");
    startTransition(async () => {
      try {
        const res = await run();
        if (!res.ok) {
          setError(res.error ?? "Something went wrong. Please try again.");
          return;
        }
        if (res.message) setNote(res.message);
        router.refresh();
        onDone?.(res);
      } catch {
        setError("Something went wrong. Please try again.");
      }
    });
  }

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={handleClick}
        disabled={pending}
        className={`inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 py-1.5 text-[0.78rem] font-medium transition disabled:pointer-events-none disabled:opacity-50 ${TONES[tone]} ${className}`}
      >
        {pending ? pendingLabel : children}
      </button>
      {error ? (
        <span role="alert" className="max-w-[240px] text-[0.72rem] leading-snug text-red-700">
          {error}
        </span>
      ) : null}
      {note ? (
        <span role="status" className="max-w-[240px] text-[0.72rem] leading-snug text-emerald-700">
          {note}
        </span>
      ) : null}
    </span>
  );
}
