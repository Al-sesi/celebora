"use client";

import type { ReactNode } from "react";

export const inputClass =
  "w-full rounded-2xl border border-line bg-white px-4 py-2.5 text-[0.9rem] text-ink outline-none transition placeholder:text-muted/60 focus:border-gold";
export const labelClass = "text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-muted";

export function Panel({
  title,
  description,
  children,
  actions,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <section className="rounded-[1.4rem] border border-line bg-white p-5 shadow-[var(--shadow-soft)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-[1.25rem] leading-tight text-ink">{title}</h3>
          {description ? <p className="mt-1 text-[0.82rem] text-muted">{description}</p> : null}
        </div>
        {actions}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function Field({
  label,
  hint,
  children,
  className = "",
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`flex flex-col gap-1.5 ${className}`}>
      <span className={labelClass}>{label}</span>
      {children}
      {hint ? <span className="text-[0.75rem] leading-relaxed text-muted">{hint}</span> : null}
    </label>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  hint,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  hint?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="flex w-full items-start justify-between gap-4 rounded-2xl border border-line bg-white px-4 py-3 text-left transition hover:border-gold/60 disabled:opacity-50"
    >
      <span>
        <span className="block text-[0.88rem] font-medium text-ink">{label}</span>
        {hint ? <span className="mt-0.5 block text-[0.78rem] leading-relaxed text-muted">{hint}</span> : null}
      </span>
      <span
        className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
          checked ? "bg-ink" : "bg-line"
        }`}
      >
        <span
          className={`absolute h-4.5 w-4.5 rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-[22px]" : "translate-x-[3px]"
          }`}
          style={{ height: 18, width: 18 }}
        />
      </span>
    </button>
  );
}

export function MiniButton({
  children,
  onClick,
  disabled,
  tone = "line",
  title,
  type = "button",
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  tone?: "line" | "ink" | "gold" | "danger";
  title?: string;
  type?: "button" | "submit";
}) {
  const tones: Record<string, string> = {
    line: "border border-line bg-white text-ink hover:border-ink",
    ink: "border border-transparent bg-ink text-ivory hover:bg-charcoal",
    gold: "border border-transparent bg-[linear-gradient(100deg,#d9be7f,#c3a05b_45%,#9d7a38)] text-ink shadow-[var(--shadow-gold)] hover:brightness-[1.04]",
    danger: "border border-line bg-white text-muted hover:border-red-300 hover:bg-red-50 hover:text-red-700",
  };
  return (
    <button
      type={type}
      title={title}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-[0.8rem] font-medium transition disabled:pointer-events-none disabled:opacity-45 ${tones[tone]}`}
    >
      {children}
    </button>
  );
}

export function Notice({ ok, text }: { ok: boolean; text: string }) {
  return (
    <p
      role={ok ? "status" : "alert"}
      className={`rounded-2xl border px-4 py-2.5 text-[0.82rem] ${
        ok ? "border-line bg-blush-soft text-gold-deep" : "border-red-200 bg-red-50 text-red-700"
      }`}
    >
      {text}
    </p>
  );
}
