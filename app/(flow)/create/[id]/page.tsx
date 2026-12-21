import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { FlowHeader } from "@/components/forms/FlowHeader";
import { DetailsStep, type DetailsProject } from "@/components/forms/DetailsStep";
import { getOwnerProject, getOwnerSession } from "@/lib/projects-server";
import { projectOccasionName, signStoragePaths } from "@/lib/public-site";
import { getTemplate } from "@/lib/templates";

export const metadata: Metadata = { title: "Website Details", robots: { index: false, follow: false } };

export default function CreateDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className="min-h-screen bg-ivory">
      <FlowHeader step={3} backHref="/dashboard" />
      <main className="mx-auto w-full max-w-[1000px] px-4 py-8 sm:px-6 lg:py-12">
        <Suspense
          fallback={
            <div className="flex flex-col gap-6">
              <div className="h-16 animate-pulse rounded-[1.5rem] bg-cream" />
              <div className="h-[560px] animate-pulse rounded-[1.75rem] bg-cream" />
            </div>
          }
        >
          <DetailsLoader params={params} />
        </Suspense>
      </main>
    </div>
  );
}

async function DetailsLoader({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const session = await getOwnerSession();
  if (!session) redirect(`/login?next=${encodeURIComponent(`/create/${id}`)}`);
  const project = await getOwnerProject(id);
  if (!project || project.owner_id !== session.user.id) redirect("/dashboard");

  let heroImageUrl = project.content.heroImage;
  if (heroImageUrl && !/^https?:\/\//i.test(heroImageUrl)) {
    const signed = await signStoragePaths([heroImageUrl]);
    heroImageUrl = signed[heroImageUrl] ?? "";
  }

  // eslint-disable-next-line react-hooks/purity
  const serverNowMs = Date.now();
  const data: DetailsProject = {
    id: project.id,
    ownerId: session.user.id,
    updatedAt: project.updated_at,
    categorySlug: project.occasion_category,
    occasionLabel: projectOccasionName(project),
    templateName: getTemplate(project.template_slug).name,
    status: project.status,
    expiresAt: project.expires_at ?? null,
    publishedAt: project.published_at ?? null,
    serverNowMs,
    content: project.content,
    heroImageUrl,
  };

  return <DetailsStep project={data} />;
}
