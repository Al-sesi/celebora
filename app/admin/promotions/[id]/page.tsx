import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { PageHead } from "@/components/admin/AdminKit";
import { PromotionForm, type PromotionFormPackage, type PromotionFormValues } from "@/components/admin/PromotionForm";
import { requireAdminPage } from "@/lib/admin";
import { listAdminPromotions } from "@/lib/admin-data";
import { minorToMajor } from "@/lib/currencies";
import { getPlatformSettings, listPackages } from "@/lib/packages-server";
import { PROMOTION_STATUS_LABELS, promotionStatus } from "@/lib/promotions";
import { isUuid } from "@/lib/projects-server";

export const metadata: Metadata = { title: "Edit promotion" };

type Params = Promise<{ id: string }>;

export default function EditPromotionPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<FormFallback />}>
      <EditPromotionContent params={params} />
    </Suspense>
  );
}

function majorString(minor: number, currency: string): string {
  return String(Math.round(minorToMajor(minor, currency) * 100) / 100);
}

async function EditPromotionContent({ params }: { params: Params }) {
  await connection();
  await requireAdminPage("promotions.manage");
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const [rows, packages, settings] = await Promise.all([listAdminPromotions(), listPackages(), getPlatformSettings()]);
  const row = rows.find((item) => item.id === id);
  if (!row) notFound();

  const now = new Date();
  const status = promotionStatus(
    { active: row.active, activatedAt: row.activatedAt, startsAt: row.startsAt, expiresAt: row.expiresAt },
    now,
  );

  const initial: PromotionFormValues = {
    id: row.id,
    name: row.name,
    message: row.message,
    description: row.description,
    discountType: row.discountType,
    discountValue: row.discountType === "fixed" ? majorString(row.discountValue, settings.defaultCurrency) : String(row.discountValue),
    startsAt: row.startsAt ?? "",
    expiresAt: row.expiresAt ?? "",
    active: row.active,
    activatedAt: row.activatedAt,
    plans: row.items.map((item) => ({
      packageSlug: item.packageSlug,
      originalPrice: majorString(item.originalMinor, item.currency),
    })),
  };

  const formPackages: PromotionFormPackage[] = packages
    .filter((pkg) => pkg.status === "active" || row.items.some((item) => item.packageSlug === pkg.slug))
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((pkg) => ({
      slug: pkg.slug,
      name: pkg.name,
      tagline: pkg.tagline,
      currency: pkg.currency,
      priceMinor: pkg.price_minor,
      featured: pkg.featured,
      billingNote: pkg.billing_note,
      hostingDurationDays: pkg.hosting_duration_days,
    }));

  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/promotions" className="w-fit text-[0.8rem] font-medium text-muted transition hover:text-ink">
        ← Back to promotions
      </Link>
      <PageHead title={`Edit ${row.name}`} description={`Current status: ${PROMOTION_STATUS_LABELS[status]}. Changes take effect on the next page load.`} />
      <PromotionForm
        initial={initial}
        packages={formPackages}
        defaultCurrency={settings.defaultCurrency}
        serverNowMs={now.getTime()}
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
