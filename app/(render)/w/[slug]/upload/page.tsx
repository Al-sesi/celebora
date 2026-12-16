import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { PasswordForm } from "@/components/templates/AccessForms";
import { GuestUploadForm } from "@/components/templates/GuestUploadForm";
import { monogramOf, templateStyle } from "@/components/templates/utils";
import { hasSiteAccess } from "@/lib/public-access";
import { getPublishedProjectBySlug, projectOccasionName } from "@/lib/public-site";
import { getEntitlementsForUser } from "@/lib/entitlements";
import { resolveTemplate } from "@/lib/template-catalog";
import { signToken } from "@/lib/security";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import type { Project, SiteRenderData } from "@/lib/types";

export const metadata: Metadata = {
  title: "Share your photos",
  robots: { index: false, follow: false },
};

export default function GuestUploadPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#fbf7ef]" />}>
      <GuestUploadLoader params={params} />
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

async function GuestUploadLoader({ params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const { slug: raw } = await params;
  const slug = decodeURIComponent(raw).trim().toLowerCase();
  const project = await getPublishedProjectBySlug(slug);
  if (!project) notFound();

  const [template, entitlements] = await Promise.all([
    resolveTemplate(project.template_slug),
    getEntitlementsForUser(project.owner_id),
  ]);
  const style = templateStyle(styleDataFor(project, slug), template);
  const title = project.content.title.trim() || "our celebration";

  const unlocked = await hasSiteAccess(project);
  if (!unlocked) {
    return (
      <div className="tsite flex min-h-screen items-center justify-center px-5 py-16 antialiased" style={style} data-template={template.slug}>
        <div className="w-full max-w-md rounded-[2rem] border border-[var(--t-line)] bg-[var(--t-surface)] px-6 py-10 text-center shadow-[0_30px_80px_-50px_rgba(0,0,0,0.45)] sm:px-10">
          <h1 className="t-display font-[family-name:var(--t-display)] text-3xl text-[var(--t-ink)]">This celebration is private</h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--t-muted)]">
            Enter the password shared with you to upload your photos.
          </p>
          <div className="mt-6">
            <PasswordForm slug={slug} scope="site" submitLabel="Enter" />
          </div>
        </div>
      </div>
    );
  }

  if (!project.settings.privacy.guestUploadsEnabled || !entitlements.active || !entitlements.guestUploadsEnabled) {
    return (
      <div className="tsite flex min-h-screen items-center justify-center px-5 py-16 antialiased" style={style} data-template={template.slug}>
        <div className="w-full max-w-md rounded-[2rem] border border-[var(--t-line)] bg-[var(--t-surface)] px-6 py-10 text-center shadow-[0_30px_80px_-50px_rgba(0,0,0,0.45)] sm:px-10">
          <div className="t-accent-text mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-current font-[family-name:var(--t-display)] text-sm">
            {monogramOf(title)}
          </div>
          <h1 className="t-display mt-4 font-[family-name:var(--t-display)] text-3xl text-[var(--t-ink)]">Guest uploads are closed</h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--t-muted)]">
            {title} isn&apos;t accepting guest photos right now. You can still visit the celebration website.
          </p>
          <a
            href={`/w/${slug}`}
            className="mt-6 inline-flex items-center justify-center rounded-full bg-[var(--t-accent)] px-6 py-3 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--t-on-accent)] transition hover:opacity-90"
          >
            Open the website
          </a>
        </div>
      </div>
    );
  }

  // eslint-disable-next-line react-hooks/purity -- server component: signing a fresh short-lived upload token per request
  const expiresAt = Date.now() + 6 * 60 * 60 * 1000;
  const token = signToken(`${project.id}:${expiresAt}`, "guest-upload");

  let albums: { id: string; name: string }[] = [];
  try {
    const admin = createSupabaseAdminClient();
    const { data } = await admin
      .from("albums")
      .select("id, name")
      .eq("project_id", project.id)
      .eq("visibility", "public")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });
    albums = (data ?? []).map((row: { id: string; name: string }) => ({ id: row.id, name: row.name }));
  } catch {
    albums = [];
  }

  return (
    <div className="tsite min-h-screen px-5 py-12 antialiased sm:py-16" style={style} data-template={template.slug}>
      <div className="mx-auto w-full max-w-xl">
        <header className="mb-7 text-center">
          <div className="t-accent-text mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-current font-[family-name:var(--t-display)] text-base">
            {monogramOf(title)}
          </div>
          <p className="t-accent-text mt-4 text-[10px] font-semibold uppercase tracking-[0.3em]">Guest photographs</p>
          <h1 className="t-display mt-2 font-[family-name:var(--t-display)] text-4xl leading-tight text-[var(--t-ink)] sm:text-5xl">
            Share the moments you captured
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[var(--t-muted)]">
            Upload photos and videos from {title}. The host will review them and add the best ones to the gallery.
          </p>
        </header>

        <GuestUploadForm slug={slug} token={token} albums={albums} title={title} />

        <p className="mt-6 text-center">
          <a href={`/w/${slug}`} className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--t-muted)] underline-offset-4 transition hover:text-[var(--t-accent)] hover:underline">
            Back to the celebration
          </a>
        </p>
      </div>
    </div>
  );
}
