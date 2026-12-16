import Link from "next/link";
import type { ReactNode } from "react";

export const INPUT_CLASS =
  "w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-[0.88rem] text-ink outline-none transition placeholder:text-muted/60 focus:border-gold";
export const LABEL_CLASS = "text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-muted";
export const TH_CLASS = "whitespace-nowrap px-3 py-2.5 text-left text-[0.66rem] font-semibold uppercase tracking-[0.14em] text-muted";
export const TD_CLASS = "px-3 py-3 align-middle text-[0.84rem] text-charcoal";

export type Tone = "neutral" | "success" | "warning" | "danger" | "gold" | "info";

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  const tones: Record<Tone, string> = {
    neutral: "bg-cream text-charcoal",
    success: "bg-emerald-50 text-emerald-700",
    warning: "bg-amber-50 text-amber-800",
    danger: "bg-red-50 text-red-700",
    gold: "bg-blush-soft text-gold-deep",
    info: "bg-sky-50 text-sky-700",
  };
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[0.68rem] font-semibold ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function PageHead({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <p className="text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-gold-deep">Admin</p>
        <h1 className="mt-1 font-display text-[1.9rem] leading-tight text-ink sm:text-[2.15rem]">{title}</h1>
        {description ? <p className="mt-1.5 max-w-2xl text-[0.88rem] leading-relaxed text-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  tone = "neutral",
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  tone?: Tone;
}) {
  const accent: Record<Tone, string> = {
    neutral: "border-line",
    success: "border-emerald-200",
    warning: "border-amber-200",
    danger: "border-red-200",
    gold: "border-gold/40",
    info: "border-sky-200",
  };
  return (
    <div className={`rounded-[1.3rem] border bg-white p-4 shadow-[var(--shadow-soft)] ${accent[tone]}`}>
      <p className="text-[0.66rem] font-semibold uppercase tracking-[0.16em] text-muted">{label}</p>
      <p className="mt-2 font-display text-[1.65rem] leading-none text-ink">{value}</p>
      {hint ? <p className="mt-2 text-[0.76rem] leading-relaxed text-muted">{hint}</p> : null}
    </div>
  );
}

export function Card({
  title,
  description,
  actions,
  children,
  className = "",
}: {
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-[1.4rem] border border-line bg-white p-5 shadow-[var(--shadow-soft)] ${className}`}>
      {title || actions ? (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            {title ? <h2 className="font-display text-[1.3rem] leading-tight text-ink">{title}</h2> : null}
            {description ? <p className="mt-1 text-[0.82rem] text-muted">{description}</p> : null}
          </div>
          {actions}
        </div>
      ) : null}
      <div className={title || actions ? "mt-4" : ""}>{children}</div>
    </section>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-ivory/60 px-4 py-8 text-center text-[0.84rem] text-muted">
      {children}
    </div>
  );
}

export function TableWrap({ children }: { children: ReactNode }) {
  return (
    <div className="-mx-1 overflow-x-auto px-1">
      <table className="w-full min-w-[640px] border-collapse">{children}</table>
    </div>
  );
}

export function Pagination({
  page,
  pages,
  hrefFor,
}: {
  page: number;
  pages: number;
  hrefFor: (page: number) => string;
}) {
  if (pages <= 1) return null;
  const prev = Math.max(1, page - 1);
  const next = Math.min(pages, page + 1);
  return (
    <div className="mt-4 flex items-center justify-between gap-3 text-[0.8rem] text-muted">
      <span>
        Page {page} of {pages}
      </span>
      <div className="flex items-center gap-2">
        {page > 1 ? (
          <Link href={hrefFor(prev)} className="rounded-full border border-line bg-white px-3.5 py-1.5 font-medium text-ink transition hover:border-ink">
            Previous
          </Link>
        ) : (
          <span className="rounded-full border border-line px-3.5 py-1.5 opacity-40">Previous</span>
        )}
        {page < pages ? (
          <Link href={hrefFor(next)} className="rounded-full border border-line bg-white px-3.5 py-1.5 font-medium text-ink transition hover:border-ink">
            Next
          </Link>
        ) : (
          <span className="rounded-full border border-line px-3.5 py-1.5 opacity-40">Next</span>
        )}
      </div>
    </div>
  );
}

export function statusTone(status: string): Tone {
  switch (status) {
    case "success":
    case "published":
    case "active":
    case "approved":
    case "resolved":
    case "verified":
    case "connected":
      return "success";
    case "pending":
      return "warning";
    case "failed":
    case "rejected":
    case "error":
    case "suspended":
      return "danger";
    case "refunded":
    case "abandoned":
    case "expired":
    case "cancelled":
      return "info";
    default:
      return "neutral";
  }
}

export function prettyStatus(status: string): string {
  if (!status) return "—";
  return status.charAt(0).toUpperCase() + status.slice(1);
}
