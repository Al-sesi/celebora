import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { EditorShell, EditorFallback } from "@/components/editor/EditorShell";
import type { EditorEvent, EditorProject } from "@/components/editor/types";
import { canUseTemplate, getAccountPlanState } from "@/lib/entitlements";
import { isExternalUrl } from "@/lib/media";
import { getOwnerProject, getOwnerSession, listProjectEventsForOwner } from "@/lib/projects-server";
import { listAlbumsWithMedia, projectOccasionName, sanitiseSettingsForClient, signStoragePaths } from "@/lib/public-site";
import { catalogTemplateDef, getCatalog } from "@/lib/template-catalog";
import type { TemplateDef } from "@/lib/templates";
import type { ProjectEvent } from "@/lib/types";

export const metadata = { title: "Website editor" };

export default function EditorPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<EditorFallback />}>
      <EditorLoader params={params} />
    </Suspense>
  );
}

async function EditorLoader({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const session = await getOwnerSession();
  if (!session) redirect(`/login?next=${encodeURIComponent(`/dashboard/websites/${id}`)}`);

  const project = await getOwnerProject(id);
  if (!project) redirect("/dashboard");

  const [rawEvents, gallery, catalog, planState] = await Promise.all([
    listProjectEventsForOwner(project.id),
    listAlbumsWithMedia(project.id, { includeHiddenAlbums: true, includePending: true, includeEmpty: true }),
    getCatalog({ includeInactive: true }),
    getAccountPlanState(session.profile),
  ]);

  const templates: TemplateDef[] = catalog
    .filter((t) => t.active || t.slug === project.template_slug)
    .map(catalogTemplateDef);
  const allowedSlugs = catalog.filter((t) => canUseTemplate(planState.entitlements, catalog, t.slug)).map((t) => t.slug);

  const events = rawEvents as ProjectEvent[];
  const editorEvents: EditorEvent[] = events.map((e) => ({
    key: e.id,
    id: e.id,
    name: e.name ?? "",
    event_date: e.event_date ?? null,
    start_time: e.start_time ?? null,
    end_time: e.end_time ?? null,
    venue: e.venue ?? null,
    address: e.address ?? null,
    description: e.description ?? null,
    dress_code: e.dress_code ?? null,
    image_url: e.image_url ?? null,
  }));

  const paths = [project.content.heroImage, project.settings.backgroundImage, ...events.map((e) => e.image_url ?? "")].filter(
    (p): p is string => Boolean(p) && !isExternalUrl(p),
  );
  const extraUrls = paths.length > 0 ? await signStoragePaths(paths) : {};

  const editorProject: EditorProject = {
    id: project.id,
    title: project.title,
    slug: project.slug,
    status: project.status,
    updatedAt: project.updated_at,
    categorySlug: project.occasion_category,
    occasionLabel: projectOccasionName(project),
    templateSlug: project.template_slug,
    content: project.content,
    settings: sanitiseSettingsForClient(project.settings),
    events: editorEvents,
    albums: gallery.albums,
    assetUrls: { ...gallery.mediaUrls, ...extraUrls },
  };

  return (
    <EditorShell
      key={editorProject.id}
      project={editorProject}
      templates={templates}
      allowedSlugs={allowedSlugs}
      planActive={planState.entitlements.active}
      planName={planState.entitlements.planName}
      planStatus={planState.effective.status}
    />
  );
}
