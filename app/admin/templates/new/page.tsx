import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { PageHead } from "@/components/admin/AdminKit";
import { TemplateForm, type TemplateFormValues } from "@/components/admin/TemplateForm";
import { requireAdminPage } from "@/lib/admin";
import { listPackages } from "@/lib/packages-server";
import { TEMPLATES } from "@/lib/templates";

export const metadata: Metadata = { title: "New template" };

export default function NewTemplatePage() {
  return (
    <Suspense fallback={<FormFallback />}>
      <NewTemplateContent />
    </Suspense>
  );
}

async function NewTemplateContent() {
  await connection();
  await requireAdminPage("templates.manage");
  const packages = await listPackages();
  const base = TEMPLATES[0];
  const initial: TemplateFormValues = {
    id: null,
    slug: "",
    name: "",
    style: base.style,
    baseSlug: base.slug,
    description: base.description,
    features: base.features,
    imagePath: "",
    imagePreview: base.image,
    accent: base.accent,
    categories: base.categories,
    packageSlugs: [],
    active: true,
    featured: false,
    sortOrder: packages.length + 10,
  };

  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/templates" className="w-fit text-[0.8rem] font-medium text-muted transition hover:text-ink">
        ← Back to templates
      </Link>
      <PageHead title="New template" description="Add a design to the catalogue. It becomes available as soon as it is active." />
      <TemplateForm initial={initial} packages={packages.map((p) => ({ slug: p.slug, name: p.name }))} />
    </div>
  );
}

function FormFallback() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-5 w-32 animate-pulse rounded-full bg-cream" />
      <div className="h-14 w-64 animate-pulse rounded-2xl bg-cream" />
      <div className="h-[480px] animate-pulse rounded-[1.4rem] bg-cream" />
    </div>
  );
}
