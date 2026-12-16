import "server-only";

import { createSupabaseAdminClient, getAuthUser } from "@/lib/supabase/server";
import { listPackages } from "@/lib/packages-server";
import { getCatalog } from "@/lib/template-catalog";
import {
  entitlementsFromPlan,
  resolveEffectivePlan,
  type Entitlements,
  type Package,
  type PlanSnapshot,
} from "@/lib/packages";
import type { Profile } from "@/lib/types";

export type ProfilePlanFields = PlanSnapshot & Pick<Profile, "id">;

/** Reads a profile row (service role) and resolves its live entitlements. */
export async function getEntitlementsForUser(userId: string): Promise<Entitlements> {
  if (!userId) {
    const packages = await listPackages();
    return entitlementsFromPlan({ plan: "none", plan_status: "none" }, packages);
  }
  try {
    const admin = createSupabaseAdminClient();
    const { data } = await admin
      .from("profiles")
      .select("plan, plan_status, plan_started_at, plan_expires_at")
      .eq("id", userId)
      .maybeSingle();
    const packages = await listPackages();
    return entitlementsFromPlan(
      {
        plan: data?.plan ?? "none",
        plan_status: data?.plan_status ?? "none",
        plan_started_at: data?.plan_started_at ?? null,
        plan_expires_at: data?.plan_expires_at ?? null,
      },
      packages,
    );
  } catch {
    const packages = await listPackages();
    return entitlementsFromPlan({ plan: "none", plan_status: "none" }, packages);
  }
}

export async function getEntitlementsForProfile(profile: {
  plan: string;
  plan_status?: string | null;
  plan_started_at?: string | null;
  plan_expires_at?: string | null;
}): Promise<Entitlements> {
  const packages = await listPackages();
  return entitlementsFromPlan(profile, packages);
}

export type AccountPlanState = {
  effective: ReturnType<typeof resolveEffectivePlan>;
  entitlements: Entitlements;
  package: Package | null;
  packages: Package[];
};

export async function getAccountPlanState(profile: {
  plan: string;
  plan_status?: string | null;
  plan_started_at?: string | null;
  plan_expires_at?: string | null;
}): Promise<AccountPlanState> {
  const packages = await listPackages();
  const effective = resolveEffectivePlan(profile, packages);
  return {
    effective,
    entitlements: entitlementsFromPlan(profile, packages),
    package: effective.package,
    packages,
  };
}

/** Whether a design may be selected or switched to. Every design stays
 *  previewable; only designs tied to a package are locked. */
export function canUseTemplate(
  entitlements: Pick<Entitlements, "active" | "planSlug">,
  templates: { slug: string; packageSlugs?: string[]; active?: boolean }[],
  slug: string,
): boolean {
  const template = templates.find((t) => t.slug === slug);
  if (!template || template.active === false) return false;
  const required = Array.isArray(template.packageSlugs) ? template.packageSlugs : [];
  if (required.length === 0) return true;
  return entitlements.active && required.includes(entitlements.planSlug);
}

export async function canUserUseTemplate(userId: string, templateSlug: string): Promise<boolean> {
  const [entitlements, catalog] = await Promise.all([getEntitlementsForUser(userId), getCatalog({ includeInactive: false })]);
  return canUseTemplate(
    entitlements,
    catalog.map((t) => ({ slug: t.slug, packageSlugs: t.packageSlugs, active: t.active })),
    templateSlug,
  );
}

/** Display names of the packages that unlock a design, e.g. ["Premium", "Luxury"]. */
export function requiredPackageNames(packageSlugs: string[], packages: Package[]): string[] {
  const matching = packages.filter((p) => packageSlugs.includes(p.slug));
  const sellable = matching.filter((p) => p.status === "active");
  const names = (sellable.length > 0 ? sellable : matching).map((p) => p.name);
  return names.length > 0 ? names : packageSlugs;
}

export type TemplateLock = {
  locked: boolean;
  requiredPackages: string[];
  unlockHref: string;
};

/** Lock state behind the "Unlock templates" prompt on preview and marketing pages. */
export async function getTemplateLock(slug: string, returnPath: string): Promise<TemplateLock> {
  const [catalog, user, packages] = await Promise.all([
    getCatalog({ includeInactive: true }),
    getAuthUser(),
    listPackages(),
  ]);
  const required = catalog.find((t) => t.slug === slug)?.packageSlugs ?? [];
  if (required.length === 0) return { locked: false, requiredPackages: [], unlockHref: "" };
  const entitlements = user ? await getEntitlementsForUser(user.id) : null;
  return {
    locked: !entitlements || !canUseTemplate(entitlements, catalog, slug),
    requiredPackages: requiredPackageNames(required, packages),
    unlockHref: user ? `/dashboard/billing?next=${encodeURIComponent(returnPath)}` : "/pricing",
  };
}
