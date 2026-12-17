import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/JsonLd";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Reveal } from "@/components/ui/Reveal";
import { SmartImage } from "@/components/ui/SmartImage";
import { PageHeader } from "@/components/site/PageHeader";
import { CtaBand } from "@/components/sections/CtaBand";
import { breadcrumbJsonLd } from "@/lib/seo";
import { pageMetadata } from "@/lib/seo-server";
import { occasions } from "@/lib/site";

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata({
    title: "Occasions",
    description:
      "From weddings and naming ceremonies to graduations, corporate galas and family reunions — create a beautiful website for every kind of celebration.",
    path: "/occasions",
    imageAlt: "Celebrations of every kind — weddings, birthdays, graduations, naming ceremonies and corporate events",
  });
}

export default function OccasionsPage() {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Occasions", path: "/occasions" }])} />
      <PageHeader
        eyebrow="Every occasion"
        eyebrowIcon="heart"
        title="There is a celebration for every occasion."
        description="Choose the occasion you are planning and we will help you build a website that feels made for the day. Each one can be created in minutes."
      />

      <Container className="pb-20 lg:pb-24">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {occasions.map((occasion, index) => (
            <Reveal
              key={occasion.slug}
              delay={((index % 3) + 1) as 1 | 2 | 3}
              className="scroll-mt-28"
            >
              <article
                id={occasion.slug}
                className="group flex h-full scroll-mt-28 flex-col overflow-hidden rounded-[1.5rem] border border-line bg-white shadow-[var(--shadow-soft)] transition-all duration-500 ease-[var(--ease-lux)] hover:-translate-y-1 hover:shadow-[var(--shadow-card)]"
              >
                <div className="relative aspect-[16/11] overflow-hidden">
                  <SmartImage
                    src={occasion.image}
                    alt={occasion.title}
                    className="h-full w-full"
                    imgClassName="transition-transform duration-[1.3s] ease-[var(--ease-lux)] group-hover:scale-[1.06]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/55 via-transparent to-transparent" />
                  <span className="absolute left-4 top-4 rounded-full bg-ivory/90 px-3 py-1.5 text-[0.6rem] font-semibold uppercase tracking-[0.18em] text-gold-deep backdrop-blur">
                    {occasion.featured ? "Most loved" : "Occasion"}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-6">
                  <h2 className="font-display text-[1.5rem] leading-tight text-ink">
                    {occasion.title}
                  </h2>
                  <p className="mt-2.5 flex-1 text-[0.925rem] leading-relaxed text-muted">
                    {occasion.blurb}
                  </p>
                  <Button
                    href={`/create?occasion=${occasion.slug}`}
                    variant="soft"
                    size="sm"
                    className="mt-6 self-start"
                  >
                    Create a {occasion.title} website
                    <Icon
                      name="arrow-right"
                      size={15}
                      className="transition-transform duration-300 group-hover:translate-x-1"
                    />
                  </Button>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </Container>

      <CtaBand />
    </>
  );
}
