import JSZip from "jszip";
import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { getPublishedProjectBySlug } from "@/lib/public-site";
import { getEntitlementsForUser } from "@/lib/entitlements";
import { hasGalleryAccess } from "@/lib/public-access";
import { logAnalyticsEvent, requestVisitorHash } from "@/lib/analytics-server";
import { MEDIA_BUCKET } from "@/lib/media";

const MAX_ITEMS = 80;
const MAX_TOTAL_BYTES = 300 * 1024 * 1024;

function text(message: string, status: number) {
  return new NextResponse(message, { status, headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

function safeName(input: string) {
  return input.trim().replace(/[^a-zA-Z0-9 _-]+/g, "").replace(/\s+/g, "-").slice(0, 40) || "album";
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id: albumParam } = await params;
  const url = new URL(request.url);
  const slug = (url.searchParams.get("p") ?? "").trim();
  if (!slug) return text("This download link is not valid.", 400);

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
    const unassigned = albumParam === "unassigned";
    if (!unassigned && !/^[0-9a-f-]{36}$/i.test(albumParam)) return text("Album not found.", 404);

    let albumName = "Album";
    if (!unassigned) {
      const { data: album } = await admin
        .from("albums")
        .select("name, visibility, project_id")
        .eq("id", albumParam)
        .maybeSingle();
      if (!album || album.project_id !== project.id) return text("Album not found.", 404);
      if (album.visibility === "private" && project.settings.privacy.galleryAccess !== "private") {
        return text("This album is private.", 403);
      }
      albumName = album.name;
    }

    let query = admin
      .from("media")
      .select("id, kind, storage_path, caption, size_bytes, sort_order")
      .eq("project_id", project.id)
      .eq("status", "approved")
      .order("sort_order", { ascending: true });
    query = unassigned ? query.is("album_id", null) : query.eq("album_id", albumParam);
    const { data: media } = await query;

    const items = media ?? [];
    if (items.length === 0) return text("There is nothing to download in this album yet.", 404);
    if (items.length > MAX_ITEMS) {
      return text(`This album has more than ${MAX_ITEMS} items. Download individual photos instead.`, 413);
    }
    const totalBytes = items.reduce((sum, item) => sum + (Number(item.size_bytes) || 0), 0);
    if (totalBytes > MAX_TOTAL_BYTES) {
      return text("This album is too large for a single download. Download individual photos instead.", 413);
    }

    const zip = new JSZip();
    let added = 0;
    let index = 1;
    for (const item of items) {
      try {
        const ext = String(item.storage_path).split(".").pop()?.toLowerCase() || (item.kind === "video" ? "mp4" : "jpg");
        const base = safeName(item.caption || `${item.kind === "video" ? "video" : "photo"}-${String(index).padStart(2, "0")}`);
        const { data: signed } = await admin.storage.from(MEDIA_BUCKET).createSignedUrl(item.storage_path, 600);
        if (!signed?.signedUrl) continue;
        const response = await fetch(signed.signedUrl);
        if (!response.ok) continue;
        const buffer = await response.arrayBuffer();
        zip.file(`${base}.${ext}`, buffer);
        added += 1;
        index += 1;
      } catch {
        // Skip items that fail to fetch; the rest of the album still downloads.
      }
    }
    if (added === 0) return text("The album could not be prepared. Please try again.", 502);

    const blob = await zip.generateAsync({ type: "uint8array", compression: "STORE" });

    await logAnalyticsEvent(project.id, "download", {
      visitor: await requestVisitorHash(project.id),
      meta: { albumId: unassigned ? null : albumParam, count: added, zip: true },
    });

    const filename = `${safeName(albumName).toLowerCase()}.zip`;
    return new NextResponse(Buffer.from(blob), {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return text("Downloads are not available right now.", 503);
  }
}
