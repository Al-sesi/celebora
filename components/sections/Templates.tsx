import { Suspense } from "react";
import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { TemplateGrid } from "@/components/site/TemplateGrid";
import { listPublicTemplateCards } from "@/lib/template-catalog";

/** Homepage showcase: one luxury wedding, one milestone birthday, one graduation design. */
const HOMEPAGE_SLUGS = ["reverie", "gilded", "scholar"];

export function Templates() {
  return (
    <section
      id="templates"
      className="relative overflow-hidden bg-cream/60 py-20 lg:py-28"
    >
      <Container>
        <SectionHeading
          align="left"
          eyebrow="Website designs"
          eyebrowIcon="layout"
          title="Find the Perfect Look for Your Celebration."
          description="Every design is crafted with care and built to look stunning on every screen. Preview a template, then make it entirely your own."
        />

        <div className="mt-14">
          <Suspense fallback={<TemplatesGridSkeleton />}>
            <TemplatesGridLoader />
          </Suspense>
        </div>
      </Container>
    </section>
  );
}

async function TemplatesGridLoader() {
  const items = await listPublicTemplateCards();
  if (items.length === 0) {
    return (
      <p className="rounded-[1.4rem] border border-line bg-white px-5 py-10 text-center text-[0.92rem] text-muted">
        New designs are being added right now. Please check back shortly.
      </p>
    );
  }

  const picked = HOMEPAGE_SLUGS.map((slug) => items.find((item) => item.slug === slug)).filter(
    (item): item is (typeof items)[number] => Boolean(item),
  );
  const shown = picked.length === HOMEPAGE_SLUGS.length ? picked : items.slice(0, 3);

  return (
    <>
      <TemplateGrid items={shown} columns={3} />
      <div className="mt-12 flex justify-center">
        <Link
          href="/templates"
          aria-label={`View all ${items.length} templates`}
          className="group flex flex-col items-center gap-3"
        >
          <span className="grid h-14 w-14 place-items-center rounded-full border border-charcoal/20 bg-white text-ink shadow-[var(--shadow-soft)] transition-all duration-300 ease-[var(--ease-lux)] group-hover:-translate-y-0.5 group-hover:border-ink group-hover:bg-ink group-hover:text-ivory">
            <Icon
              name="grid"
              size={22}
              className="transition-transform duration-300 group-hover:scale-110"
            />
          </span>
          <span className="text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-muted transition-colors group-hover:text-ink">
            View all {items.length} templates
          </span>
        </Link>
      </div>
    </>
  );
}

function TemplatesGridSkeleton() {
  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-8">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-[420px] animate-pulse rounded-[1.6rem] bg-cream" />
      ))}
    </div>
  );
}
