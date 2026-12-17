import type { Metadata } from "next";
import { Suspense } from "react";
import { after, connection } from "next/server";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/seo/JsonLd";
import { PasswordForm } from "@/components/templates/AccessForms";
import { TemplateSite } from "@/components/templates/TemplateSite";
import { templateStyle } from "@/components/templates/utils";
import { logAnalyticsEvent, requestVisitorHash } from "@/lib/analytics-server";
import { isExternalUrl } from "@/lib/media";
import { hasGalleryAccess, hasSiteAccess } from "@/lib/public-access";
import { buildRenderData, getPublishedProjectBySlug, projectOccasionName, signStoragePaths } from "@/lib/public-site";
import { getEntitlementsForUser } from "@/lib/entitlements";
import { resolveTemplate } from "@/lib/template-catalog";
import { eventJsonLd, parseEventDate, seoMetadata } from "@/lib/seo";
import { siteIndexingState, type SeoConfig } from "@/lib/seo-config";
import { getSeoConfig } from "@/lib/seo-server";
import type { Project, SiteRenderData } from "@/lib/types";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  try {
    const { slug: raw } = await params;
    const slug = decodeURIComponent(raw).trim().toLowerCase();
    const [project, config] = await Promise.all([getPublishedProjectBySlug(slug), getSeoConfig()]);
    if (!project) return { title: "Celebration not found", robots: { index: false, follow: false } };
    if (project.settings.privacy.siteAccess === "password") {
      return {
        title: "A private celebration",
        description: "Enter the password to view this celebration website.",
        robots: { index: false, follow: false },
      };
    }

    const title = project.content.title.trim() || "Our Celebration";
    const occasion = projectOccasionName(project);
    const description =
      (project.content.description || project.content.tagline || project.content.story || "").trim().slice(0, 180) ||
      (occasion
        ? `${title} — ${occasion.toLowerCase()} invitation with event details, RSVP and guest photos in one shareable link.`.slice(0, 180)
        : `You're invited to celebrate ${title}. View event details, RSVP and share guest photos in one shareable link.`);
    const state = siteIndexingState(project.settings, config);

    let cover = "";
    const hero = project.content.heroImage;
    if (hero) {
      if (isExternalUrl(hero)) {
        cover = hero;
      } else {
        const signed = await signStoragePaths([hero]);
        cover = signed[hero] ?? "";
      }
    }

    return seoMetadata(
      {
        title,
        description,
        path: `/w/${slug}`,
        image: cover || undefined,
        imageAlt: title,
        noindex: state !== "indexable",
      },
      config,
    );
  } catch {
    return { title: "Celebration" };
  }
}

export default function PublicSitePage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#fbf7ef]" />}>
      <PublicSiteLoader params={params} />
    </Suspense>
  );
}

function gateRenderData(project: Project, slug: string): SiteRenderData {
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

async function PublicSiteLoader({ params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const { slug: raw } = await params;
  const slug = decodeURIComponent(raw).trim().toLowerCase();
  const project = await getPublishedProjectBySlug(slug);
  if (!project) notFound();

  const [template, entitlements] = await Promise.all([
    resolveTemplate(project.template_slug),
    getEntitlementsForUser(project.owner_id),
  ]);

  // Without an active package the website stays online and readable, but
  // interactive features (RSVP, guest uploads, downloads) are paused.
  const readableProject: Project = entitlements.active
    ? project
    : {
        ...project,
        settings: {
          ...project.settings,
          rsvp: { ...project.settings.rsvp, enabled: false, closed: true },
          privacy: { ...project.settings.privacy, downloadsEnabled: false, guestUploadsEnabled: false },
        },
      };

  const unlocked = await hasSiteAccess(project);

  after(async () => {
    const visitor = await requestVisitorHash(project.id);
    await logAnalyticsEvent(project.id, "visit", { visitor });
  });

  if (!unlocked) {
    const gate = gateRenderData(readableProject, slug);
    return (
      <div
        className="tsite flex min-h-screen items-center justify-center px-5 py-16 antialiased"
        style={templateStyle(gate, template)}
        data-template={template.slug}
      >
        <div className="w-full max-w-md rounded-[2rem] border border-[var(--t-line)] bg-[var(--t-surface)] px-6 py-10 text-center shadow-[0_30px_80px_-50px_rgba(0,0,0,0.45)] sm:px-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--t-accent)]/10 text-[var(--t-accent)]">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="5" y="10.5" width="14" height="10" rx="2.2" />
              <path d="M8.3 10.5V8a3.7 3.7 0 0 1 7.4 0v2.5M12 14.5v2.5" />
            </svg>
          </div>
          <h1 className="t-display mt-4 font-[family-name:var(--t-display)] text-3xl text-[var(--t-ink)]">This celebration is private</h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--t-muted)]">
            Enter the password shared with you to open the invitation.
          </p>
          <div className="mt-6">
            <PasswordForm slug={slug} scope="site" submitLabel="Enter" />
          </div>
        </div>
      </div>
    );
  }

  const galleryUnlocked = await hasGalleryAccess(project);
  const [data, seoConfig] = await Promise.all([
    buildRenderData(readableProject, { galleryUnlocked, mode: "live" }),
    getSeoConfig(),
  ]);

  // Event structured data is only emitted for genuinely public, indexable
  // celebrations so private or opted-out websites never appear in rich results.
  const indexable = siteIndexingState(readableProject.settings, seoConfig) === "indexable";
  const eventData = indexable ? buildSiteEventJsonLd(project, data, seoConfig, slug) : null;

  return (
    <>
      {eventData ? <JsonLd data={eventData} /> : null}
      <TemplateSite data={data} templateSlug={project.template_slug} template={template} />
    </>
  );
}

function buildSiteEventJsonLd(project: Project, data: SiteRenderData, config: SeoConfig, slug: string) {
  const datedEvent = data.events.find((event) => event.event_date);
  const startDate = parseEventDate(project.content.date) ?? parseEventDate(datedEvent?.event_date ?? "", datedEvent?.start_time ?? null);
  if (!startDate) return null;

  const hero = project.content.heroImage;
  const heroUrl = hero ? (isExternalUrl(hero) ? hero : data.mediaUrls[hero] ?? "") : "";
  const primary = data.events[0];
  const name = project.content.title.trim() || data.occasionName || "Celebration";
  const description =
    (project.content.description || project.content.tagline || project.content.story || "").trim().slice(0, 300) ||
    `Join us to celebrate ${name}.`;

  return eventJsonLd(
    {
      name,
      description,
      path: `/w/${slug}`,
      startDate,
      image: heroUrl || undefined,
      venueName: project.content.venueName || primary?.venue || undefined,
      address: project.content.venueAddress || primary?.address || undefined,
      location: project.content.location || undefined,
      hostName: project.content.hostName.trim() || undefined,
      eventType: data.occasionName || undefined,
    },
    config,
  );
}
