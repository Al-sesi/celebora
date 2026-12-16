import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { PageHead } from "@/components/admin/AdminKit";
import { PackageForm, type PackageFormValues } from "@/components/admin/PackageForm";
import { requireAdminPage } from "@/lib/admin";
import { getPlatformSettings, listPackages } from "@/lib/packages-server";

export const metadata: Metadata = { title: "New package" };

export default function NewPackagePage() {
  return (
    <Suspense fallback={<FormFallback />}>
      <NewPackageContent />
    </Suspense>
  );
}

async function NewPackageContent() {
  await connection();
  await requireAdminPage("packages.manage");
  const [packages, settings] = await Promise.all([listPackages(), getPlatformSettings()]);
  const initial: PackageFormValues = {
    id: null,
    slug: "",
    name: "",
    tagline: "",
    description: "",
    priceMajor: "0",
    currency: settings.defaultCurrency,
    billingNote: "One-time payment",
    ctaLabel: "Create Your Website",
    features: [],
    storageGb: "1",
    hostingDurationDays: 365,
    maxTemplates: 0,
    rsvpEnabled: true,
    guestUploadsEnabled: false,
    galleryLimit: 60,
    videoLimit: 3,
    customDomainEnabled: false,
    maxEvents: 2,
    status: "inactive",
    featured: false,
    sortOrder: packages.length + 1,
  };

  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/packages" className="w-fit text-[0.8rem] font-medium text-muted transition hover:text-ink">
        ← Back to packages
      </Link>
      <PageHead title="New package" description="Create a package. It stays hidden from pricing until its status is Active." />
      <PackageForm initial={initial} />
    </div>
  );
}

function FormFallback() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-5 w-32 animate-pulse rounded-full bg-cream" />
      <div className="h-14 w-64 animate-pulse rounded-2xl bg-cream" />
      <div className="h-[520px] animate-pulse rounded-[1.4rem] bg-cream" />
    </div>
  );
}
