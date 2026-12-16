import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { GuestsBoard, GuestsFallback } from "@/components/dashboard/GuestsBoard";
import { getOwnerProject, getOwnerSession, listOwnerProjectRsvps } from "@/lib/projects-server";
import type { Rsvp } from "@/lib/types";

export const metadata = { title: "Guest list" };

export default function GuestsPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<GuestsFallback />}>
      <GuestsLoader params={params} />
    </Suspense>
  );
}

async function GuestsLoader({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const session = await getOwnerSession();
  if (!session) redirect(`/login?next=${encodeURIComponent(`/dashboard/websites/${id}/guests`)}`);

  const project = await getOwnerProject(id);
  if (!project) redirect("/dashboard");

  const rsvps = (await listOwnerProjectRsvps(project.id)) as Rsvp[];

  return (
    <GuestsBoard
      projectId={project.id}
      projectTitle={project.content.title || project.title}
      rsvps={rsvps}
      rsvpSettings={project.settings.rsvp}
    />
  );
}
