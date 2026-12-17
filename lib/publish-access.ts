import type { Package } from "@/lib/packages";

/* ---------------------------------------------------------------------------
   Template → package publishing rules (pure; shared by UI and server checks).

   Hierarchy: Classic (lowest) → Premium → Luxury (highest).
   A plan can publish any template whose required rank is at or below its own:
     Classic  → Classic designs
     Premium  → Classic + Premium designs
     Luxury   → Classic + Premium + Luxury designs
   Editing and previewing are always free for every design.
--------------------------------------------------------------------------- */

export type TemplatePackageRef = {
  packages?: string[];
  packageSlugs?: string[];
};

function rankedPackages(packages: Package[]): Package[] {
  const all = [...packages].sort((a, b) => a.sort_order - b.sort_order || a.price_minor - b.price_minor);
  const active = all.filter((p) => p.status === "active");
  return active.length > 0 ? active : all;
}

function explicitPackages(template: TemplatePackageRef | null | undefined): string[] {
  if (!template) return [];
  const raw = template.packageSlugs ?? template.packages ?? [];
  return Array.isArray(raw) ? raw.map((s) => String(s)).filter(Boolean) : [];
}

/** Canonical package slug required to publish a design. */
export function requiredPackageSlugForTemplate(
  template: TemplatePackageRef | null | undefined,
  packages: Package[],
): string {
  const required = explicitPackages(template);
  const universe = rankedPackages(packages);
  if (required.length === 0) return universe[0]?.slug ?? "classic";
  const matching = universe.filter((p) => required.includes(p.slug));
  if (matching.length > 0) return matching[0].slug;
  const fromCatalog = required
    .map((slug) => packages.find((p) => p.slug === slug))
    .filter((p): p is Package => Boolean(p))
    .sort((a, b) => a.sort_order - b.sort_order || a.price_minor - b.price_minor);
  return fromCatalog[0]?.slug ?? required[0];
}

/** Position in the package hierarchy (−1 when unknown). */
export function packageRankForSlug(slug: string, packages: Package[]): number {
  const universe = rankedPackages(packages);
  const index = universe.findIndex((p) => p.slug === slug);
  return index === -1 ? -1 : index;
}

export type PublishCapability = {
  ok: boolean;
  /** Package that must be active to publish this design. */
  requiredSlug: string;
  requiredName: string;
};

/**
 * Whether the user's current plan allows publishing a design under the
 * Classic → Premium → Luxury hierarchy. Unpaid users always get `ok: false`
 * with the package they need to buy.
 */
export function canPublishTemplateWithPlan(
  plan: { active: boolean; planSlug: string },
  template: TemplatePackageRef | null | undefined,
  packages: Package[],
): PublishCapability {
  const requiredSlug = requiredPackageSlugForTemplate(template, packages);
  const requiredPkg = packages.find((p) => p.slug === requiredSlug);
  const requiredName = requiredPkg?.name ?? requiredSlug;
  if (!plan.active) return { ok: false, requiredSlug, requiredName };

  const explicit = explicitPackages(template);
  if (explicit.length === 0) {
    // Designs available to every tier: any active package can publish them.
    return { ok: true, requiredSlug, requiredName };
  }
  const requiredRank = packageRankForSlug(requiredSlug, packages);
  const planRank = packageRankForSlug(plan.planSlug, packages);
  if (requiredRank === -1 || planRank === -1) {
    return { ok: explicit.includes(plan.planSlug), requiredSlug, requiredName };
  }
  return { ok: planRank >= requiredRank, requiredSlug, requiredName };
}
