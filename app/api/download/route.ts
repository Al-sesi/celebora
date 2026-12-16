import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { getPublishedProjectBySlug } from "@/lib/public-site";
import { getEntitlementsForUser } from "@/lib/entitlements";
import { hasGalleryAccess } from "@/lib/public-access";
import { logAnalyticsEvent, requestVisitorHash } from "@/lib/analytics-server";
import { MEDIA_BUCKET } from "@/lib/media";

function text(message: string, status: number) {
  return new NextResponse(message, { status, headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const slug = (url.searchParams.get("p") ?? "").trim();
  const mediaId = (url.searchParams.get("m") ?? "").trim();
  if (!slug || !/^[0-9a-f-]{36}$/i.test(mediaId)) return text("This download link is not valid.", 400);

  let project;
  try {
    project = await getPublishedProjectBySlug(slug);
  } catch {
    project = null;
  }
  if (!project) return text("This website is not available.", 404);
  if (!project.settings.privacy.downloadsEnabled) return text("Downloads are turned off for this website.", 403);
  const entitlements = await getEntitlementsForUser(project.owner_id);
  if (!entitlements.active) return text("Downloads are paused for this website right now.", 403);
  if (!(await hasGalleryAccess(project))) return text("This gallery is private.", 403);

  try {
    const admin = createSupabaseAdminClient();
    const { data: media } = await admin
      .from("media")
      .select("id, kind, storage_path, caption, album_id, status")
      .eq("id", mediaId)
      .eq("project_id", project.id)
      .maybeSingle();
    if (!media || media.status !== "approved") return text("This photo is not available for download.", 404);

    if (media.album_id) {
      const { data: album } = await admin
        .from("albums")
        .select("visibility, project_id")
        .eq("id", media.album_id)
        .maybeSingle();
      if (!album || album.project_id !== project.id) return text("This photo is not available for download.", 404);
      if (album.visibility === "private" && project.settings.privacy.galleryAccess !== "private") {
        return text("This photo is private.", 403);
      }
    }

    const ext = String(media.storage_path).split(".").pop()?.toLowerCase() || (media.kind === "video" ? "mp4" : "jpg");
    const baseName = String(media.caption ?? "").trim().replace(/[^a-zA-Z0-9 _-]+/g, "").trim().slice(0, 40).replace(/\s+/g, "-") || (media.kind === "video" ? "video" : "photo");
    const filename = `${baseName}.${ext}`;

    const { data: signed } = await admin.storage
      .from(MEDIA_BUCKET)
      .createSignedUrl(media.storage_path, 300, { download: filename });
    if (!signed?.signedUrl) return text("This photo could not be prepared. Please try again.", 500);

    await logAnalyticsEvent(project.id, "download", {
      visitor: await requestVisitorHash(project.id),
      meta: { mediaId: media.id, kind: media.kind, albumId: media.album_id ?? null },
    });

    return NextResponse.redirect(signed.signedUrl, 302);
  } catch {
    return text("Downloads are not available right now.", 503);
  }
}
