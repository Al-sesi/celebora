import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { ReportForm } from "@/components/templates/ReportForm";
import { templateStyle } from "@/components/templates/utils";
import { getPublishedProjectBySlug, projectOccasionName } from "@/lib/public-site";
import { resolveTemplate } from "@/lib/template-catalog";
import type { Project, SiteRenderData } from "@/lib/types";

export const metadata: Metadata = {
  title: "Report this website",
  robots: { index: false, follow: false },
};

export default function ReportPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#fbf7ef]" />}>
      <ReportLoader params={params} />
    </Suspense>
  );
}

function styleDataFor(project: Project, slug: string): SiteRenderData {
  return {
    content: project.content,
    settings: project.settings,
    events: [],
    albums: [],
    mediaUrls: {},
    slug,
    occasionName: projectOccasionName(project),
    categorySlug: project.occasion_category,
    isPastEvent: false,
    galleryUnlocked: false,
    mode: "live",
  };
}

async function ReportLoader({ params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const { slug: raw } = await params;
  const slug = decodeURIComponent(raw).trim().toLowerCase();
  const project = await getPublishedProjectBySlug(slug);
  if (!project) notFound();

  const template = await resolveTemplate(project.template_slug);
  const style = templateStyle(styleDataFor(project, slug), template);
  const title = project.content.title.trim() || "this celebration";

  return (
    <div className="tsite flex min-h-screen items-center justify-center px-5 py-16 antialiased" style={style} data-template={template.slug}>
      <div className="w-full max-w-lg rounded-[2rem] border border-[var(--t-line)] bg-[var(--t-surface)] px-6 py-9 text-center shadow-[0_30px_80px_-50px_rgba(0,0,0,0.45)] sm:px-10">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--t-muted)]">Report a website</p>
        <h1 className="t-display mt-2 font-[family-name:var(--t-display)] text-3xl leading-tight text-[var(--t-ink)]">Report this website</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-[var(--t-muted)]">
          Tell us what is wrong with the celebration website for <span className="text-[var(--t-ink)]">{title}</span>. Reports are
          reviewed by our moderation team.
        </p>
        <div className="mt-6">
          <ReportForm slug={slug} />
        </div>
      </div>
    </div>
  );
}
