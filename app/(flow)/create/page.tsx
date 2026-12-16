import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { FlowHeader } from "@/components/forms/FlowHeader";
import { CreateFlow } from "@/components/forms/CreateFlow";
import { canUseTemplate, getEntitlementsForProfile, getEntitlementsForUser, requiredPackageNames } from "@/lib/entitlements";
import { listPackages } from "@/lib/packages-server";
import { getAuthUser } from "@/lib/supabase/server";
import { catalogTemplateDef, getCatalog } from "@/lib/template-catalog";
import type { TemplateDef } from "@/lib/templates";

export const metadata: Metadata = {
  title: "Create Your Website",
  description:
    "Start building a beautiful personalised website for your celebration. Choose your occasion, pick a design and make it your own.",
};

export default function CreatePage() {
  return (
    <div className="min-h-screen bg-ivory">
      <FlowHeader step={1} backHref="/dashboard" />
      <main className="mx-auto w-full max-w-[1100px] px-4 py-8 sm:px-6 lg:py-12">
        <div className="mb-8">
          <p className="eyebrow text-gold-deep">Get started</p>
          <h1 className="mt-3 font-display text-[2rem] leading-[1.08] text-ink sm:text-[2.6rem]">
            Create your celebration website.
          </h1>
          <p className="mt-2 max-w-2xl text-[0.97rem] leading-relaxed text-muted">
            Choose what you are celebrating, pick a design and make it your own. Every detail can be edited later.
          </p>
        </div>
        <Suspense
          fallback={
            <div className="flex flex-col gap-6">
              <div className="h-16 animate-pulse rounded-[1.5rem] bg-cream" />
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="h-[260px] animate-pulse rounded-[1.4rem] bg-cream" />
                ))}
              </div>
            </div>
          }
        >
          <CreateFlowLoader />
        </Suspense>
      </main>
    </div>
  );
}

async function CreateFlowLoader() {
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
      templates={templates}
      allowedSlugs={allowedSlugs}
      requiredLabels={requiredLabels}
      unlockHref={user ? "/dashboard/billing" : "/pricing"}
    />
  );
}
