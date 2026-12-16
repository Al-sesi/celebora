import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { Container } from "@/components/ui/Container";
import { PageHeader } from "@/components/site/PageHeader";
import { TemplateGrid } from "@/components/site/TemplateGrid";
import { CtaBand } from "@/components/sections/CtaBand";
import { listPublicTemplateCards } from "@/lib/template-catalog";

export const metadata: Metadata = {
  title: "Explore Templates",
  description:
    "Browse beautiful celebration website designs — luxury wedding, minimalist, traditional African, romantic floral, modern birthday, graduation, corporate and classic vintage.",
};

export default function TemplatesPage() {
  return (
    <>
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
  await connection();
  const items = await listPublicTemplateCards();
  if (items.length === 0) {
    return (
      <p className="rounded-[1.4rem] border border-line bg-white px-5 py-12 text-center text-[0.95rem] text-muted">
        New designs are being added right now. Please check back shortly.
      </p>
    );
  }
  return <TemplateGrid items={items} />;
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
