import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { ShareFallback, SharePanel } from "@/components/dashboard/SharePanel";
import { isExternalUrl } from "@/lib/media";
import { getOwnerProject, getOwnerSession } from "@/lib/projects-server";
import { signStoragePaths } from "@/lib/public-site";

export const metadata = { title: "Share website" };

export default function SharePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<ShareFallback />}>
      <ShareLoader params={params} />
    </Suspense>
  );
}

async function ShareLoader({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const session = await getOwnerSession();
  if (!session) redirect(`/login?next=${encodeURIComponent(`/dashboard/websites/${id}/share`)}`);

  const project = await getOwnerProject(id);
  if (!project) redirect("/dashboard");

  const coverPath = project.content.heroImage;
  let coverUrl = "";
  if (coverPath) {
    if (isExternalUrl(coverPath)) {
      coverUrl = coverPath;
    } else {
      const signed = await signStoragePaths([coverPath]);
      coverUrl = signed[coverPath] ?? "";
    }
  }

  const description =
    project.content.description ||
    project.content.tagline ||
    project.content.story ||
    project.content.birthdayMessage ||
    "";

  return (
    <SharePanel
      projectId={project.id}
      title={project.content.title || project.title}
      description={description.slice(0, 180)}
      slug={project.slug}
      status={project.status}
      coverUrl={coverUrl}
      guestUploadsEnabled={project.settings.privacy.guestUploadsEnabled}
    />
  );
}
