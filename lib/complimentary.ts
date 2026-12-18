import type { Package, PlanSnapshot } from "@/lib/packages";

/* ---------------------------------------------------------------------------
   Complimentary access: accounts that use every design and feature without
   paying. Matching is case-insensitive; extra addresses can be added through
   the COMPLIMENTARY_EMAILS environment variable (comma-separated).
--------------------------------------------------------------------------- */

const DEFAULT_COMPLIMENTARY_EMAILS = ["abdulmajeedsesiadam@gmail.com"];

function normalise(email: string): string {
  return email.trim().toLowerCase();
}

export function complimentaryEmails(): string[] {
  const extra = (process.env.COMPLIMENTARY_EMAILS ?? "")
    .split(",")
    .map(normalise)
    .filter(Boolean);
  return [...DEFAULT_COMPLIMENTARY_EMAILS.map(normalise), ...extra];
}

export function isComplimentaryEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return complimentaryEmails().includes(normalise(email));
}

/** Slug of the highest-ranked package tier, preferring active packages. */
export function complimentaryPlanSlug(packages: Package[]): string {
  const all = [...packages].sort((a, b) => a.sort_order - b.sort_order || a.price_minor - b.price_minor);
  const active = all.filter((p) => p.status === "active");
  const pool = active.length > 0 ? active : all;
  return pool[pool.length - 1]?.slug ?? "luxury";
}

/** Complimentary accounts hold the top package indefinitely. */
export function withComplimentaryPlan<T extends PlanSnapshot>(
  profile: T,
  email: string | null | undefined,
  packages: Package[],
): T {
  if (!isComplimentaryEmail(email)) return profile;
  return {
    ...profile,
    plan: complimentaryPlanSlug(packages),
    plan_status: "active",
    plan_expires_at: null,
  } as T;
}
