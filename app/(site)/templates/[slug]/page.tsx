import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { SmartImage } from "@/components/ui/SmartImage";
import { BrowserFrame } from "@/components/ui/BrowserFrame";
import { TemplateGrid } from "@/components/site/TemplateGrid";
import { TemplatePackageBadge } from "@/components/site/TemplatePackageBadge";
import { requiredPackageNames } from "@/lib/entitlements";
import { listPackages } from "@/lib/packages-server";
import { getCatalog, relatedCatalogTemplates, resolvePublicTemplate, toTemplateCard } from "@/lib/template-catalog";
import { templateTier } from "@/lib/templates";
import { getSeoConfig } from "@/lib/seo-server";
import { breadcrumbJsonLd, seoMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";

export async function generateMetadata({
  params,
}: PageProps<"/templates/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const template = await resolvePublicTemplate(slug);
  if (!template) return { title: "Template not found", robots: { index: false, follow: false } };
  const config = await getSeoConfig();
  return seoMetadata(
    {
      title: `${template.name} — ${template.style} Template`,
      description: template.description,
      path: `/templates/${template.slug}`,
      image: template.image,
      imageAlt: `${template.name} — ${template.style} celebration website template preview`,
    },
    config,
  );
}

export default function TemplateDetailPage({
  params,
}: PageProps<"/templates/[slug]">) {
  return (
    <Suspense fallback={<div className="min-h-[70vh] bg-ivory" />}>
      <TemplateDetail params={params} />
    </Suspense>
  );
}

async function TemplateDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const all = await getCatalog();
  const template = all.find((item) => item.slug === slug);
  if (!template) notFound();

  const related = relatedCatalogTemplates(all, template.slug).map(toTemplateCard);
  const included = template.features.slice(0, 6);
  const requiredNames =
    template.packageSlugs.length > 0 ? requiredPackageNames(template.packageSlugs, await listPackages()) : [];

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Templates", path: "/templates" },
          { name: template.name, path: `/templates/${template.slug}` },
        ])}
      />
      <section className="relative overflow-hidden pt-32 pb-16 sm:pt-36 lg:pt-40">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -right-32 top-0 h-[28rem] w-[28rem] rounded-full bg-champagne/50 blur-[130px]" />
          <div className="absolute -left-40 top-20 h-[26rem] w-[26rem] rounded-full bg-blush/40 blur-[130px]" />
        </div>

        <Container>
          <Link
            href="/templates"
            className="inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-ink"
          >
            <Icon name="arrow-right" size={15} className="rotate-180" />
            All templates
          </Link>

          <div className="mt-8 grid gap-12 lg:grid-cols-[0.9fr_1.2fr] lg:items-center lg:gap-16">
            <div>
              <span className="eyebrow text-gold-deep">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: template.accent }}
                />
                {template.style}
              </span>
              <h1 className="mt-5 font-display text-[2.6rem] leading-[1.05] text-ink sm:text-[3.2rem]">
                {template.name}
              </h1>
              <p className="mt-5 max-w-lg text-[1.0625rem] leading-relaxed text-muted">
                {template.description}
              </p>

              <Suspense fallback={<TemplateActionsFallback />}>
                <TemplateActions slug={template.slug} />
              </Suspense>

              <p className="mt-5 flex items-center gap-2 text-[0.8rem] text-muted">
                <Icon name="sparkle" size={14} className="text-gold-deep" />
                Perfect for {template.occasionLabel}
              </p>
              {requiredNames.length > 0 ? (
                <p className="mt-2 flex items-center gap-2 text-[0.8rem] text-muted">
                  <Icon name="lock" size={14} className="text-gold-deep" />
                  Included with {requiredNames.join(" or ")}
                </p>
              ) : null}
            </div>

            {/* Device composition */}
            <div className="relative">
              <BrowserFrame url={`celebora.link/your-celebration`}>
                <div className="relative">
                  <SmartImage
                    src={template.image}
                    alt={`${template.name} template`}
                    className="aspect-[16/11] w-full"
                    sizes="(max-width: 1024px) 100vw, 55vw"
                    priority
                  />
                  <TemplatePackageBadge tier={templateTier(template)} className="absolute left-3 top-3" />
                </div>
              </BrowserFrame>

              {/* Phone mockup */}
              <div className="absolute -bottom-8 -right-2 hidden w-[8.5rem] rounded-[1.5rem] border-[6px] border-ink bg-ink shadow-[var(--shadow-lift)] sm:block lg:w-[9.5rem]">
                <div className="overflow-hidden rounded-[1.1rem] bg-ivory">
                  <div className="flex justify-center bg-ink py-1.5">
                    <span className="h-1 w-8 rounded-full bg-white/30" />
                  </div>
                  <SmartImage
                    src={template.image}
                    alt={`${template.name} on a phone`}
                    sizes="152px"
                    className="aspect-[9/16] w-full"
                  />
                </div>
              </div>

              <div
                aria-hidden
                className="absolute -bottom-6 left-1/2 -z-10 h-32 w-[80%] -translate-x-1/2 rounded-full bg-champagne/60 blur-3xl"
              />
            </div>
          </div>
        </Container>
      </section>

      <section className="bg-cream/60 py-16 lg:py-20">
        <Container>
          <div className="grid gap-10 lg:grid-cols-[0.7fr_1.3fr] lg:gap-16">
            <div>
              <h2 className="font-display text-[1.8rem] leading-tight text-ink sm:text-[2.2rem]">
                What this design includes
              </h2>
              <p className="mt-3 text-[0.95rem] leading-relaxed text-muted">
                Every template is fully personalisable — colours, fonts, photographs and
                sections, all under your control.
              </p>
            </div>
            <ul className="grid gap-4 sm:grid-cols-2">
              {included.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-3 rounded-[1.25rem] border border-line bg-white p-5 shadow-[var(--shadow-soft)]"
                >
                  <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-blush-soft text-gold-deep">
                    <Icon name="check" size={13} />
                  </span>
                  <span className="text-[0.9rem] leading-relaxed text-charcoal/80">
                    {item}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </section>

      {related.length > 0 ? (
        <section className="py-20 lg:py-24">
          <Container>
            <div className="flex items-end justify-between gap-6">
              <h2 className="font-display text-[1.8rem] leading-tight text-ink sm:text-[2.2rem]">
                You might also love
              </h2>
              <Button href="/templates" variant="ghost" size="sm" className="shrink-0">
                View all
                <Icon name="arrow-right" size={16} />
              </Button>
            </div>
            <div className="mt-10">
              <TemplateGrid items={related} />
            </div>
          </Container>
        </section>
      ) : null}
    </>
  );
}

function TemplateActions({ slug }: { slug: string }) {
  return (
    <div className="mt-8 flex flex-col gap-3 sm:flex-row">
      <Button href={`/create?template=${slug}`} variant="gold" size="lg">
        Use this template
        <Icon
          name="arrow-right"
          size={18}
          className="transition-transform duration-300 group-hover:translate-x-1"
        />
      </Button>
      <Button href={`/template-preview/${slug}`} variant="outline" size="lg">
        <Icon name="eye" size={17} />
        Live preview
      </Button>
    </div>
  );
}

function TemplateActionsFallback() {
  return (
    <div aria-hidden className="mt-8 flex flex-col gap-3 sm:flex-row">
      <span className="h-[3.45rem] w-full animate-pulse rounded-full bg-cream sm:w-56" />
      <span className="h-[3.45rem] w-full animate-pulse rounded-full bg-cream sm:w-44" />
    </div>
  );
}
