import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { PageHead } from "@/components/admin/AdminKit";
import { DiscountForm, type DiscountFormValues } from "@/components/admin/DiscountForm";
import { requireAdminPage } from "@/lib/admin";
import { getPlatformSettings, listPackages } from "@/lib/packages-server";

export const metadata: Metadata = { title: "New discount" };

export default function NewDiscountPage() {
  return (
    <Suspense fallback={<FormFallback />}>
      <NewDiscountContent />
    </Suspense>
  );
}

async function NewDiscountContent() {
  await connection();
  await requireAdminPage("discounts.manage");
  const [packages, settings] = await Promise.all([listPackages(), getPlatformSettings()]);
  const initial: DiscountFormValues = {
    id: null,
    code: "",
    description: "",
    type: "percent",
    value: "10",
    startsAt: "",
    expiresAt: "",
    maxUses: "",
    packageSlugs: [],
    active: true,
  };

  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/discounts" className="w-fit text-[0.8rem] font-medium text-muted transition hover:text-ink">
        ← Back to discounts
      </Link>
      <PageHead title="New discount" description="Create a promo code. It is validated on the server before any payment starts." />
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
