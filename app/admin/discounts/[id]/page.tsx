import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { PageHead } from "@/components/admin/AdminKit";
import { DiscountForm, type DiscountFormValues } from "@/components/admin/DiscountForm";
import { requireAdminPage } from "@/lib/admin";
import { listAdminDiscounts } from "@/lib/admin-data";
import { minorToMajor } from "@/lib/currencies";
import { getPlatformSettings, listPackages } from "@/lib/packages-server";
import { isUuid } from "@/lib/projects-server";

export const metadata: Metadata = { title: "Edit discount" };

type Params = Promise<{ id: string }>;

export default function EditDiscountPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<FormFallback />}>
      <EditDiscountContent params={params} />
    </Suspense>
  );
}

async function EditDiscountContent({ params }: { params: Params }) {
  await connection();
  await requireAdminPage("discounts.manage");
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const [rows, packages, settings] = await Promise.all([listAdminDiscounts(), listPackages(), getPlatformSettings()]);
  const row = rows.find((item) => item.id === id);
  if (!row) notFound();

  const initial: DiscountFormValues = {
    id: row.id,
    code: row.code,
    description: row.description,
    type: row.type,
    value: row.type === "fixed" ? String(minorToMajor(row.value, settings.defaultCurrency)) : String(row.value),
    startsAt: row.startsAt ?? "",
    expiresAt: row.expiresAt ?? "",
    maxUses: row.maxUses !== null ? String(row.maxUses) : "",
    packageSlugs: row.packageSlugs,
    active: row.active,
  };

  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/discounts" className="w-fit text-[0.8rem] font-medium text-muted transition hover:text-ink">
        ← Back to discounts
      </Link>
      <PageHead title={`Edit ${row.code}`} description={`Used ${Math.max(row.uses, row.confirmedUses)} time${Math.max(row.uses, row.confirmedUses) === 1 ? "" : "s"} so far`} />
      <DiscountForm
        initial={initial}
        packages={packages.map((p) => ({ slug: p.slug, name: p.name }))}
        defaultCurrency={settings.defaultCurrency}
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
