import type { ReactNode } from "react";
import type { Model } from "./hero-kit";

export function Names({ m, amp = "text-[var(--t-accent)]" }: { m: Model; amp?: string }) {
  if (!m.secondary) return <>{m.primary}</>;
  return (
    <>
      {m.primary} <span className={amp}>&amp;</span> {m.secondary}
    </>
  );
}

export function Meta({ m, className = "" }: { m: Model; className?: string }) {
  if (m.meta.length === 0) return null;
  return (
    <p className={`text-[11px] font-semibold uppercase tracking-[0.28em] text-[var(--t-ink)] ${className}`}>
      {m.meta.join("  ·  ")}
    </p>
  );
}

export function Eyebrow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`text-[10px] font-semibold uppercase tracking-[0.32em] ${className}`}>{children}</p>;
}

/** Pointed arch clip path shared by mihrab / chapel-window heroes. */
export const POINTED_ARCH = "polygon(50% 0, 100% 20%, 100% 100%, 0 100%, 0 20%)";
