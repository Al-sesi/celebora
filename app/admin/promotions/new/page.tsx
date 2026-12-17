import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { PageHead } from "@/components/admin/AdminKit";
import { PromotionForm, type PromotionFormPackage, type PromotionFormValues } from "@/components/admin/PromotionForm";
import { requireAdminPage } from "@/lib/admin";
import type { Package } from "@/lib/packages";
import { getPlatformSettings, listPackages } from "@/lib/packages-server";

export const metadata: Metadata = { title: "New promotion" };

export default function NewPromotionPage() {
  return (
    <Suspense fallback={<FormFallback />}>
      <NewPromotionContent />
    </Suspense>
  );
}

function toPromotionFormPackage(pkg: Package): PromotionFormPackage {
  return {
    slug: pkg.slug,
    name: pkg.name,
    tagline: pkg.tagline,
    currency: pkg.currency,
    priceMinor: pkg.price_minor,
    featured: pkg.featured,
    billingNote: pkg.billing_note,
    hostingDurationDays: pkg.hosting_duration_days,
  };
}

async function NewPromotionContent() {
  await connection();
  await requireAdminPage("promotions.manage");
  const [packages, settings] = await Promise.all([listPackages(), getPlatformSettings()]);
  const active = packages.filter((p) => p.status === "active").sort((a, b) => a.sort_order - b.sort_order);
  const nowMs = new Date().getTime();

  const initial: PromotionFormValues = {
    id: null,
    name: "",
    message: "Limited-Time Offer",
    description: "",
    discountType: "percent",
    discountValue: "10",
    startsAt: "",
    expiresAt: "",
    active: false,
    activatedAt: null,
    plans: [],
  };

  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/promotions" className="w-fit text-[0.8rem] font-medium text-muted transition hover:text-ink">
        ← Back to promotions
      </Link>
      <PageHead
        title="New promotion"
        description="Create a discounted price for selected plans. It stays hidden by default and only appears on the site once activated or when its scheduled start arrives."
      />
      <PromotionForm
        initial={initial}
        packages={active.map(toPromotionFormPackage)}
        defaultCurrency={settings.defaultCurrency}
        serverNowMs={nowMs}
      />
    </div>
  );
}

function FormFallback() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-5 w-32 animate-pulse rounded-full bg-cream" />
      <div className="h-14 w-64 animate-pulse rounded-2xl bg-cream" />
      <div className="h-[460px] animate-pulse rounded-[1.4rem] bg-cream" />
    </div>
  );
}
