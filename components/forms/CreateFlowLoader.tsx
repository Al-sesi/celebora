import { connection } from "next/server";
import { CreateFlow } from "@/components/forms/CreateFlow";
import { canUseTemplate, getEntitlementsForProfile, getEntitlementsForUser, requiredPackageNames } from "@/lib/entitlements";
import { listPackages } from "@/lib/packages-server";
import { getAuthUser } from "@/lib/supabase/server";
import { catalogTemplateDef, getCatalog } from "@/lib/template-catalog";
import type { TemplateDef } from "@/lib/templates";

export function CreateFlowSkeleton({ stage }: { stage: "occasion" | "design" }) {
  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      <div className="h-16 animate-pulse rounded-[1.5rem] bg-cream" />
      {stage === "design" ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-[380px] animate-pulse rounded-[1.5rem] bg-cream" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-[168px] animate-pulse rounded-[1.25rem] bg-cream sm:h-[210px]" />
          ))}
        </div>
      )}
    </div>
  );
}

export async function CreateFlowLoader({ stage }: { stage: "occasion" | "design" }) {
  await connection();
  const user = await getAuthUser();
  const [catalog, entitlements] = await Promise.all([
    getCatalog(),
    user ? getEntitlementsForUser(user.id) : getEntitlementsForProfile({ plan: "none", plan_status: "none" }),
  ]);
  const templates: TemplateDef[] = catalog.map(catalogTemplateDef);
  const allowedSlugs = catalog.filter((t) => canUseTemplate(entitlements, catalog, t.slug)).map((t) => t.slug);
  const packages = await listPackages();
  const requiredLabels = Object.fromEntries(
    catalog
      .filter((t) => t.packageSlugs.length > 0)
      .map((t) => [t.slug, requiredPackageNames(t.packageSlugs, packages).join(" or ")]),
  );
  return (
    <CreateFlow
      stage={stage}
      templates={templates}
      allowedSlugs={allowedSlugs}
      requiredLabels={requiredLabels}
      unlockHref={user ? "/dashboard/billing" : "/pricing"}
    />
  );
}
