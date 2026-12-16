import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { PageHead } from "@/components/admin/AdminKit";
import { PackageForm, type PackageFormValues } from "@/components/admin/PackageForm";
import { requireAdminPage } from "@/lib/admin";
import { minorToMajor } from "@/lib/currencies";
import { bytesToGb } from "@/lib/packages";
import { listPackages } from "@/lib/packages-server";
import { isUuid } from "@/lib/projects-server";

export const metadata: Metadata = { title: "Edit package" };

type Params = Promise<{ id: string }>;

export default function EditPackagePage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<FormFallback />}>
      <EditPackageContent params={params} />
    </Suspense>
  );
}

async function EditPackageContent({ params }: { params: Params }) {
  await connection();
  await requireAdminPage("packages.manage");
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const packages = await listPackages();
  const pkg = packages.find((item) => item.id === id);
  if (!pkg) notFound();

  const initial: PackageFormValues = {
    id: pkg.id,
    slug: pkg.slug,
    name: pkg.name,
    tagline: pkg.tagline,
    description: pkg.description,
    priceMajor: String(minorToMajor(pkg.price_minor, pkg.currency)),
    currency: pkg.currency,
    billingNote: pkg.billing_note,
    ctaLabel: pkg.cta_label,
    features: pkg.features,
    storageGb: String(bytesToGb(pkg.storage_limit_bytes)),
    hostingDurationDays: pkg.hosting_duration_days,
    maxTemplates: pkg.max_templates,
    rsvpEnabled: pkg.rsvp_enabled,
    guestUploadsEnabled: pkg.guest_uploads_enabled,
    galleryLimit: pkg.gallery_limit,
    videoLimit: pkg.video_limit,
    customDomainEnabled: pkg.custom_domain_enabled,
    maxEvents: pkg.max_events,
    status: pkg.status,
    featured: pkg.featured,
    sortOrder: pkg.sort_order,
  };

  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/packages" className="w-fit text-[0.8rem] font-medium text-muted transition hover:text-ink">
        ← Back to packages
      </Link>
      <PageHead title={`Edit ${pkg.name}`} description={`Package /${pkg.slug} · every change is recorded in the audit log`} />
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
