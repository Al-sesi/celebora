import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { TemplateSite } from "@/components/templates/TemplateSite";
import { JsonLd } from "@/components/seo/JsonLd";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { Icon } from "@/components/ui/Icon";
import { buildDemoSite } from "@/lib/demo";
import { getTemplateLock } from "@/lib/entitlements";
import { catalogTemplateDef, getCatalog } from "@/lib/template-catalog";
import { getSeoConfig } from "@/lib/seo-server";
import { breadcrumbJsonLd, seoMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const template = (await getCatalog({ includeInactive: true })).find((t) => t.slug === slug);
  if (!template) return { title: "Template Preview", robots: { index: false, follow: false } };
  const config = await getSeoConfig();
  return seoMetadata(
    {
      title: `${template.name} — Live Preview`,
      description: template.description,
      path: `/template-preview/${template.slug}`,
      image: template.image,
      imageAlt: `${template.name} live demo — ${template.style} celebration website`,
    },
    config,
  );
}

export default function TemplatePreviewPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-ivory" />}>
      <TemplatePreview params={params} />
    </Suspense>
  );
}

async function TemplatePreview({ params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const { slug } = await params;
  const catalog = await getCatalog({ includeInactive: true });
  const found = catalog.find((t) => t.slug === slug);
  if (!found) notFound();

  const def = catalogTemplateDef(found);
  const data = buildDemoSite(found.baseSlug || found.slug);
  const lock = await getTemplateLock(def.slug, `/template-preview/${def.slug}`);

  return (
    <div className="relative pb-24">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Templates", path: "/templates" },
          { name: `${def.name} live preview`, path: `/template-preview/${def.slug}` },
        ])}
      />
      <div className="sr-only">
        <Breadcrumbs
          items={[
            { name: "Home", href: "/" },
            { name: "Templates", href: "/templates" },
            { name: `${def.name} live preview` },
          ]}
        />
      </div>
      <TemplateSite data={data} templateSlug={def.slug} template={def} />

      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4">
        <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-white/15 bg-ink/90 p-1.5 pl-4 text-ivory shadow-[var(--shadow-lift)] backdrop-blur-xl sm:gap-3">
          <span className="hidden text-[0.8rem] sm:inline">
            <span className="font-medium">{def.name}</span>
            <span className="text-ivory/60"> · {def.style}</span>
            {lock.locked ? <span className="text-ivory/60"> · {lock.requiredPackages.join(" or ")}</span> : null}
          </span>
          <Link
            href="/templates"
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[0.8rem] text-ivory/85 transition hover:bg-white/10 hover:text-ivory"
          >
            <Icon name="arrow-left" size={14} />
            Templates
          </Link>
          {lock.locked ? (
            <Link
              href={lock.unlockHref}
              className="inline-flex items-center gap-1.5 rounded-full bg-[linear-gradient(100deg,#e3cb92,#c3a05b_45%,#9d7a38)] px-4 py-2 text-[0.8rem] font-semibold text-ink transition hover:brightness-[1.05]"
            >
              <Icon name="lock" size={14} />
              Unlock templates
            </Link>
          ) : (
            <Link
              href={`/create?template=${def.slug}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-[linear-gradient(100deg,#e3cb92,#c3a05b_45%,#9d7a38)] px-4 py-2 text-[0.8rem] font-semibold text-ink transition hover:brightness-[1.05]"
            >
              Use this template
              <Icon name="arrow-right" size={14} />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
