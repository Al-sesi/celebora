import type { Metadata } from "next";
import { Suspense } from "react";
import { JsonLd } from "@/components/seo/JsonLd";
import { Container } from "@/components/ui/Container";
import { PageHeader } from "@/components/site/PageHeader";
import { TemplateExplorer } from "@/components/site/TemplateExplorer";
import { CtaBand } from "@/components/sections/CtaBand";
import { celebrationChoices } from "@/lib/celebrations";
import { breadcrumbJsonLd } from "@/lib/seo";
import { pageMetadata } from "@/lib/seo-server";
import { listPublicTemplateCards } from "@/lib/template-catalog";

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata({
    title: "Explore Templates",
    description:
      "Browse celebration website designs — weddings, birthdays, graduations, academic events, student events, naming ceremonies, christenings, anniversaries, corporate events and more.",
    path: "/templates",
    imageAlt: "Celebora celebration website templates",
  });
}

export default function TemplatesPage() {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Templates", path: "/templates" }])} />
      <PageHeader
        eyebrow="Website designs"
        eyebrowIcon="layout"
        title="Find the Perfect Look for Your Celebration."
        description="Every design is crafted with care and built to look stunning on every screen. Preview a template, then make it entirely your own."
      />

      <Container className="pb-20 lg:pb-28">
        <Suspense fallback={<TemplatesFallback />}>
          <TemplatesGrid />
        </Suspense>
      </Container>

      <CtaBand />
    </>
  );
}

async function TemplatesGrid() {
  const items = await listPublicTemplateCards();
  if (items.length === 0) {
    return (
      <p className="rounded-[1.4rem] border border-line bg-white px-5 py-12 text-center text-[0.95rem] text-muted">
        New designs are being added right now. Please check back shortly.
      </p>
    );
  }
  const celebrations = celebrationChoices.map((choice) => ({
    id: choice.id,
    label: choice.label,
    description: choice.description,
    category: choice.category,
  }));
  return <TemplateExplorer items={items} celebrations={celebrations} />;
}

function TemplatesFallback() {
  return (
    <div className="grid gap-6 md:grid-cols-2 lg:gap-8">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-[420px] animate-pulse rounded-[1.6rem] bg-cream" />
      ))}
    </div>
  );
}
