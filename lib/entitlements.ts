import "server-only";

import { createSupabaseAdminClient } from "@/lib/supabase/server";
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

/** Templates visible to a user given their entitlement (template limit / access). */
export function canUseTemplate(
  entitlements: Pick<Entitlements, "active" | "planSlug" | "maxTemplates">,
  templates: { slug: string; packageSlugs?: string[]; active?: boolean }[],
  slug: string,
): boolean {
  const index = templates.findIndex((t) => t.slug === slug);
  if (index < 0) return false;
  const template = templates[index];
  if (template.active === false) return false;
  const restricted = Array.isArray(template.packageSlugs) && template.packageSlugs.length > 0;
  if (restricted) {
    return entitlements.active && template.packageSlugs!.includes(entitlements.planSlug);
  }
  if (!entitlements.active) {
    const limit = Math.max(1, entitlements.maxTemplates || 4);
    return index < limit;
  }
  if (entitlements.maxTemplates > 0) {
    return index < entitlements.maxTemplates;
  }
  return true;
}

export async function canUserUseTemplate(userId: string, templateSlug: string): Promise<boolean> {
  const [entitlements, catalog] = await Promise.all([getEntitlementsForUser(userId), getCatalog({ includeInactive: false })]);
  return canUseTemplate(
    entitlements,
    catalog.map((t) => ({ slug: t.slug, packageSlugs: t.packageSlugs, active: t.active })),
    templateSlug,
  );
}
