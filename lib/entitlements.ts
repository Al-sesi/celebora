import "server-only";

import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { listPackages, getPlatformSettings } from "@/lib/packages-server";
import {
  entitlementsFromPlan,
  resolveEffectivePlan,
  type Entitlements,
  type Package,
  type PlanSnapshot,
} from "@/lib/packages";
import { withComplimentaryPlan } from "@/lib/complimentary";
import { draftStorageLimitBytesFromMb } from "@/lib/drafts";
import type { Profile } from "@/lib/types";

export type ProfilePlanFields = PlanSnapshot & Pick<Profile, "id">;

/** Applies the admin-configured temporary draft storage allowance to accounts without an active package. */
async function withDraftStorageLimit(entitlements: Entitlements): Promise<Entitlements> {
  if (entitlements.active) return entitlements;
  try {
    const settings = await getPlatformSettings();
    return { ...entitlements, storageLimitBytes: draftStorageLimitBytesFromMb(settings.draftStorageLimitMb) };
  } catch {
    return entitlements;
  }
}

/** Reads a profile row (service role) and resolves its live entitlements. */
export async function getEntitlementsForUser(userId: string, email?: string | null): Promise<Entitlements> {
  if (!userId) {
    const packages = await listPackages();
    return withDraftStorageLimit(entitlementsFromPlan({ plan: "none", plan_status: "none" }, packages));
  }
  try {
    const admin = createSupabaseAdminClient();
    const { data } = await admin
      .from("profiles")
      .select("plan, plan_status, plan_started_at, plan_expires_at")
      .eq("id", userId)
      .maybeSingle();
    const packages = await listPackages();
    const profile = withComplimentaryPlan(
      {
        plan: data?.plan ?? "none",
        plan_status: data?.plan_status ?? "none",
        plan_started_at: data?.plan_started_at ?? null,
        plan_expires_at: data?.plan_expires_at ?? null,
      },
      email,
      packages,
    );
    return withDraftStorageLimit(entitlementsFromPlan(profile, packages));
  } catch {
    const packages = await listPackages();
    return withDraftStorageLimit(entitlementsFromPlan({ plan: "none", plan_status: "none" }, packages));
  }
}

export async function getEntitlementsForProfile(
  profile: {
    plan: string;
    plan_status?: string | null;
    plan_started_at?: string | null;
    plan_expires_at?: string | null;
  },
  email?: string | null,
): Promise<Entitlements> {
  const packages = await listPackages();
  return withDraftStorageLimit(entitlementsFromPlan(withComplimentaryPlan(profile, email, packages), packages));
}

export type AccountPlanState = {
  effective: ReturnType<typeof resolveEffectivePlan>;
  entitlements: Entitlements;
  package: Package | null;
  packages: Package[];
};

export async function getAccountPlanState(
  profile: {
    plan: string;
    plan_status?: string | null;
    plan_started_at?: string | null;
    plan_expires_at?: string | null;
  },
  email?: string | null,
): Promise<AccountPlanState> {
  const packages = await listPackages();
  const effectiveProfile = withComplimentaryPlan(profile, email, packages);
  const entitlements = await withDraftStorageLimit(entitlementsFromPlan(effectiveProfile, packages));
  const effective = resolveEffectivePlan(effectiveProfile, packages);
  return {
    effective,
    entitlements,
    package: effective.package,
    packages,
  };
}

/** Display names of the packages that unlock a design, e.g. ["Premium", "Luxury"]. */
export function requiredPackageNames(packageSlugs: string[], packages: Package[]): string[] {
  const matching = packages.filter((p) => packageSlugs.includes(p.slug));
  const sellable = matching.filter((p) => p.status === "active");
  const names = (sellable.length > 0 ? sellable : matching).map((p) => p.name);
  return names.length > 0 ? names : packageSlugs;
}
