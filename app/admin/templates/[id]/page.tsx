import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { PageHead } from "@/components/admin/AdminKit";
import { TemplateForm, type TemplateFormValues } from "@/components/admin/TemplateForm";
import { requireAdminPage } from "@/lib/admin";
import { listAdminTemplates } from "@/lib/admin-data";
import { isUuid } from "@/lib/projects-server";
import { listPackages } from "@/lib/packages-server";

export const metadata: Metadata = { title: "Edit template" };

type Params = Promise<{ id: string }>;

export default function EditTemplatePage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<FormFallback />}>
      <EditTemplateContent params={params} />
    </Suspense>
  );
}

async function EditTemplateContent({ params }: { params: Params }) {
  await connection();
  await requireAdminPage("templates.manage");
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const [rows, packages] = await Promise.all([listAdminTemplates(), listPackages()]);
  const row = rows.find((item) => item.id === id);
  if (!row) notFound();

  const initial: TemplateFormValues = {
    id: row.id,
    slug: row.slug,
    name: row.name,
    style: row.style,
    baseSlug: row.baseSlug,
    description: row.description,
    features: row.features,
    imagePath: row.imagePath,
    imagePreview: row.imagePreview,
    accent: row.accent,
    categories: row.categories,
    packageSlugs: row.packageSlugs,
    active: row.active,
    featured: row.featured,
    sortOrder: row.sortOrder,
  };

  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/templates" className="w-fit text-[0.8rem] font-medium text-muted transition hover:text-ink">
        ← Back to templates
      </Link>
      <PageHead title={`Edit ${row.name}`} description={`Catalogue entry /templates/${row.slug}`} />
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
