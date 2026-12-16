import { Suspense } from "react";
import { connection } from "next/server";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { TemplateGrid } from "@/components/site/TemplateGrid";
import { listPublicTemplateCards } from "@/lib/template-catalog";

export function Templates() {
  return (
    <section
      id="templates"
      className="relative overflow-hidden bg-cream/60 py-20 lg:py-28"
    >
      <Container>
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeading
            align="left"
            eyebrow="Website designs"
            eyebrowIcon="layout"
            title="Find the Perfect Look for Your Celebration."
            description="Every design is crafted with care and built to look stunning on every screen. Preview a template, then make it entirely your own."
          />
          <Button href="/templates" variant="outline" size="md" className="shrink-0">
            View all templates
            <Icon
              name="arrow-right"
              size={17}
              className="transition-transform duration-300 group-hover:translate-x-1"
            />
          </Button>
        </div>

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
  await connection();
  const items = await listPublicTemplateCards();
  if (items.length === 0) {
    return (
      <p className="rounded-[1.4rem] border border-line bg-white px-5 py-10 text-center text-[0.92rem] text-muted">
        New designs are being added right now. Please check back shortly.
      </p>
    );
  }
  return <TemplateGrid items={items} />;
}

function TemplatesGridSkeleton() {
  return (
    <div className="grid gap-6 md:grid-cols-2 lg:gap-8">
      {[0, 1].map((i) => (
        <div key={i} className="h-[420px] animate-pulse rounded-[1.6rem] bg-cream" />
      ))}
    </div>
  );
}
