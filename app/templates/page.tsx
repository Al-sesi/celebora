import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import { PageHeader } from "@/components/site/PageHeader";
import { TemplateGrid } from "@/components/site/TemplateGrid";
import { CtaBand } from "@/components/sections/CtaBand";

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
        <TemplateGrid />
      </Container>

      <CtaBand />
    </>
  );
}
