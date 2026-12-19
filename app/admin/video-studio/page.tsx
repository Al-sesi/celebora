import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { VideoStudio } from "@/components/admin/VideoStudio";
import { requireAdminPage } from "@/lib/admin";
import { can } from "@/lib/admin-permissions";
import { listAdVideos, reapStaleAdVideos } from "@/lib/video-studio/jobs";

export const metadata: Metadata = { title: "Video Studio" };

export default function AdminVideoStudioPage() {
  return (
    <Suspense fallback={<StudioFallback />}>
      <StudioContent />
    </Suspense>
  );
}

function StudioFallback() {
  return (
    <div className="flex flex-col gap-6" aria-label="Loading Video Studio">
      <div className="h-16 w-72 animate-pulse rounded-2xl bg-cream" />
      <div className="h-56 animate-pulse rounded-[1.4rem] bg-cream" />
      <div className="h-72 animate-pulse rounded-[1.4rem] bg-cream" />
    </div>
  );
}

async function StudioContent() {
  await connection();
  const session = await requireAdminPage("video.view");
  await reapStaleAdVideos();
  const videos = await listAdVideos();
  const canManage = can(session.role, "video.manage");
  return <VideoStudio initialVideos={videos} canManage={canManage} />;
}
