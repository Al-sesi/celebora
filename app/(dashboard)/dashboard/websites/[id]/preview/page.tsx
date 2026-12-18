import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { TemplateSite } from "@/components/templates/TemplateSite";
import { buildRenderData } from "@/lib/public-site";
import { getOwnerProject, getOwnerSession } from "@/lib/projects-server";
import { resolveTemplate } from "@/lib/template-catalog";

export const metadata = { title: "Website preview" };

export default function WebsitePreviewPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="-mx-4 -my-7 flex min-h-[60vh] items-center justify-center sm:-mx-6 lg:-mx-10 lg:-my-10">
          <span className="text-[0.85rem] text-muted">Loading preview…</span>
        </div>
      }
    >
      <PreviewLoader params={params} />
    </Suspense>
  );
}

async function PreviewLoader({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const session = await getOwnerSession();
  if (!session) redirect(`/login?next=${encodeURIComponent(`/dashboard/websites/${id}/preview`)}`);

  const project = await getOwnerProject(id);
  if (!project) redirect("/dashboard");

  const data = await buildRenderData(project, { galleryUnlocked: true, mode: "preview" });
  const preview = { ...data, slug: undefined };
  const liveSlug = project.status === "published" ? project.slug : null;
  const template = await resolveTemplate(project.template_slug);

  return (
    <div className="-mx-4 -my-7 sm:-mx-6 lg:-mx-10 lg:-my-10">
      <TemplateSite data={preview} templateSlug={project.template_slug} template={template} countdownDownload />
      <div className="pointer-events-none fixed inset-x-0 bottom-5 z-50 flex justify-center px-4">
        <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-line bg-ivory/95 p-1.5 pl-4 shadow-[var(--shadow-lift)] backdrop-blur">
          <span className="text-[0.78rem] font-medium text-charcoal/80">Preview mode</span>
          <Link
            href={`/dashboard/websites/${project.id}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-2 text-[0.78rem] font-medium text-ink transition hover:border-ink"
          >
            <Icon name="edit" size={13} />
            Back to editor
          </Link>
          {liveSlug ? (
            <a
              href={`/w/${liveSlug}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-[linear-gradient(100deg,#d9be7f,#c3a05b_45%,#9d7a38)] px-3.5 py-2 text-[0.78rem] font-semibold text-ink"
            >
              <Icon name="external" size={13} />
              Open live site
            </a>
          ) : (
            <Link
              href={`/dashboard/websites/${project.id}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-2 text-[0.78rem] font-semibold text-ivory"
            >
              <Icon name="globe" size={13} />
              Publish
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
