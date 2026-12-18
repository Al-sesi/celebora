import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { BillingPanel } from "@/components/dashboard/BillingPanel";
import { getAccountPlanState } from "@/lib/entitlements";
import { getStorageUsage } from "@/lib/packages-server";
import { resolvePromotionsByPackage } from "@/lib/promotions";
import { listActivePromotions } from "@/lib/promotions-server";
import { listUserTransactions, sweepStalePendingTransactions } from "@/lib/payments-server";
import { getOwnerSession, isUuid } from "@/lib/projects-server";

export const metadata: Metadata = { title: "Plan & Billing" };

type SearchParams = Promise<{ next?: string; project?: string; package?: string }>;

export default function BillingPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<BillingFallback />}>
      <BillingContent searchParams={searchParams} />
    </Suspense>
  );
}

async function BillingContent({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  const session = await getOwnerSession();
  if (!session) redirect("/login?next=/dashboard/billing");
  const sp = await searchParams;

  await sweepStalePendingTransactions(session.profile.id);

  const [state, usage, transactions] = await Promise.all([
    getAccountPlanState(session.profile, session.user.email),
    getStorageUsage(session.profile.id),
    listUserTransactions(session.profile.id, 100),
  ]);

  const now = new Date();
  const activePromotions = await listActivePromotions(now);
  const promotions = resolvePromotionsByPackage(activePromotions, state.packages, now);
  const serverNowMs = now.getTime();

  const nextParam =
    typeof sp.next === "string" && sp.next.startsWith("/") && !sp.next.startsWith("//") && !sp.next.startsWith("/\\") ? sp.next : null;
  const projectId = typeof sp.project === "string" && isUuid(sp.project) ? sp.project : null;
  const requestedPackage = typeof sp.package === "string" ? sp.package.trim().toLowerCase() : "";
  const preselect = state.packages.some((p) => p.status === "active" && p.slug === requestedPackage) ? requestedPackage : null;

  // eslint-disable-next-line react-hooks/purity
  const nowMs = Date.now();

  return (
    <BillingPanel
      effective={state.effective}
      entitlements={state.entitlements}
      packages={state.packages}
      promotions={promotions}
      serverNowMs={serverNowMs}
      usage={usage}
      transactions={transactions}
      projectId={projectId}
      preselect={preselect}
      backHref={nextParam ?? "/dashboard"}
      backLabel={nextParam ? "Back to your website" : "Back to dashboard"}
      nowMs={nowMs}
    />
  );
}

function BillingFallback() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-10 w-64 animate-pulse rounded-full bg-cream" />
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="h-56 animate-pulse rounded-[1.75rem] bg-cream" />
        <div className="h-56 animate-pulse rounded-[1.75rem] bg-cream" />
      </div>
      <div className="h-[360px] animate-pulse rounded-[1.75rem] bg-cream" />
    </div>
  );
}
