import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createSupabaseAdminClient, createSupabaseServerClient, getAuthUser } from "@/lib/supabase/server";
import { sendEmail } from "@/lib/email";
import { getEntitlementsForUser } from "@/lib/entitlements";
import { formatBytes } from "@/lib/format";
import {
  ALLOWED_IMAGE_TYPES,
  MEDIA_BUCKET,
  extensionForMime,
  isVideoMime,
  validateUploadMeta,
} from "@/lib/media";

type Purpose = "avatar" | "media" | "cover" | "event";

function fail(error: string, status = 400) {
  return NextResponse.json({ ok: false, error }, { status });
}

function guessMime(file: File): string {
  if (file.type) return file.type;
  const name = file.name.toLowerCase();
  if (name.endsWith(".jpg") || name.endsWith(".jpeg")) return "image/jpeg";
  if (name.endsWith(".png")) return "image/png";
  if (name.endsWith(".webp")) return "image/webp";
  if (name.endsWith(".gif")) return "image/gif";
  if (name.endsWith(".avif")) return "image/avif";
  if (name.endsWith(".mp4")) return "video/mp4";
  if (name.endsWith(".webm")) return "video/webm";
  if (name.endsWith(".mov")) return "video/quicktime";
  return "";
}

export async function POST(request: Request) {
  const user = await getAuthUser();
  if (!user) return fail("Please sign in again.", 401);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail("The upload could not be read. Please try again.");
  }

  const file = form.get("file");
  if (!(file instanceof File)) return fail("Choose a file to upload.");

  const purpose = String(form.get("purpose") ?? "media") as Purpose;
  if (!["avatar", "media", "cover", "event"].includes(purpose)) return fail("Unknown upload type.");

  const mime = guessMime(file);
  const sizeError = validateUploadMeta(mime, file.size);
  if (sizeError) return fail(sizeError, 413);

  if (purpose === "avatar" && !ALLOWED_IMAGE_TYPES.includes(mime)) {
    return fail("Profile photos must be JPEG, PNG, WebP, GIF or AVIF images.");
  }

  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    return fail("Storage is not available right now.", 503);
  }

  const ext = extensionForMime(mime);
  const id = randomUUID();

  if (purpose === "avatar") {
    const path = `${user.id}/avatars/${id}.${ext}`;
    const { error: uploadError } = await supabase.storage.from(MEDIA_BUCKET).upload(path, file, {
      contentType: mime,
      upsert: false,
    });
    if (uploadError) return fail("Your photo could not be uploaded. Please try again.", 500);
    const { data: signed } = await supabase.storage.from(MEDIA_BUCKET).createSignedUrl(path, 3600);
    return NextResponse.json({ ok: true, path, url: signed?.signedUrl ?? null });
  }

  const projectId = String(form.get("projectId") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(projectId)) return fail("Website not found.");
  const { data: project } = await supabase
    .from("projects")
    .select("id, owner_id")
    .eq("id", projectId)
    .maybeSingle();
  if (!project || project.owner_id !== user.id) return fail("Website not found.", 404);

  let albumId: string | null = null;
  const rawAlbum = String(form.get("albumId") ?? "");
  if (rawAlbum && rawAlbum !== "unassigned") {
    if (!/^[0-9a-f-]{36}$/i.test(rawAlbum)) return fail("Album not found.");
    const { data: album } = await supabase
      .from("albums")
      .select("id, project_id")
      .eq("id", rawAlbum)
      .maybeSingle();
    if (!album || album.project_id !== projectId) return fail("Album not found.", 404);
    albumId = album.id;
  }

  /* Package limits (checked before anything is written to storage) */
  const kind = isVideoMime(mime) ? "video" : "image";
  const thumb = form.get("thumb");
  const thumbBytes = purpose === "media" && thumb instanceof File && thumb.size > 0 && ALLOWED_IMAGE_TYPES.includes(guessMime(thumb)) ? thumb.size : 0;
  let entitlements: Awaited<ReturnType<typeof getEntitlementsForUser>> | null = null;
  let usageBefore = 0;

  if (purpose === "media") {
    try {
      entitlements = await getEntitlementsForUser(user.id);
      const admin = createSupabaseAdminClient();
      const countQuery = (kindFilter: "image" | "video") =>
        admin
          .from("media")
          .select("id", { count: "exact", head: true })
          .eq("project_id", projectId)
          .eq("kind", kindFilter)
          .neq("status", "rejected");
      const [{ data: usedRows }, imageRes, videoRes] = await Promise.all([
        admin.from("media").select("size_bytes").eq("owner_id", user.id),
        countQuery("image"),
        countQuery("video"),
      ]);
      usageBefore = (usedRows ?? []).reduce((sum, row) => sum + (Number(row.size_bytes) || 0), 0);
      const imageCount = imageRes.count ?? 0;
      const videoCount = videoRes.count ?? 0;

      if (usageBefore + file.size + thumbBytes > entitlements.storageLimitBytes) {
        const remaining = Math.max(0, entitlements.storageLimitBytes - usageBefore);
        return fail(
          `This upload needs ${formatBytes(file.size + thumbBytes)} but only ${formatBytes(remaining)} of storage is left. Upgrade your package or remove some media.`,
          413,
        );
      }
      if (kind === "video" && videoCount >= entitlements.videoLimit) {
        return fail(
          entitlements.videoLimit <= 0
            ? "Videos are not included in your current package. Upgrade to add videos to your gallery."
            : `Your package includes up to ${entitlements.videoLimit} video${entitlements.videoLimit === 1 ? "" : "s"} per website. Upgrade to add more.`,
          403,
        );
      }
      if (kind === "image" && imageCount >= entitlements.galleryLimit) {
        return fail(
          `Your package includes up to ${entitlements.galleryLimit} photo${entitlements.galleryLimit === 1 ? "" : "s"} per gallery. Upgrade to add more.`,
          403,
        );
      }
    } catch {
      return fail("Uploads are temporarily unavailable. Please try again shortly.", 503);
    }
  }

  const path = `${user.id}/${projectId}/${purpose === "media" ? "gallery" : "covers"}/${id}.${ext}`;
  const { error: uploadError } = await supabase.storage.from(MEDIA_BUCKET).upload(path, file, {
    contentType: mime,
    upsert: false,
  });
  if (uploadError) return fail("The file could not be uploaded. Please try again.", 500);

  if (purpose !== "media") {
    const { data: signed } = await supabase.storage.from(MEDIA_BUCKET).createSignedUrl(path, 3600);
    return NextResponse.json({ ok: true, path, url: signed?.signedUrl ?? null });
  }

  let thumbPath: string | null = null;
  if (thumb instanceof File && thumb.size > 0 && ALLOWED_IMAGE_TYPES.includes(guessMime(thumb))) {
    const candidate = `${user.id}/${projectId}/thumbs/${id}.${extensionForMime(guessMime(thumb))}`;
    const { error: thumbError } = await supabase.storage.from(MEDIA_BUCKET).upload(candidate, thumb, {
      contentType: guessMime(thumb),
      upsert: false,
    });
    if (!thumbError) thumbPath = candidate;
  }

  const caption = String(form.get("caption") ?? "").trim().slice(0, 240) || null;
  const description = String(form.get("description") ?? "").trim().slice(0, 600) || null;
  const widthRaw = Number(form.get("width"));
  const heightRaw = Number(form.get("height"));
  const width = Number.isFinite(widthRaw) && widthRaw > 0 ? Math.round(widthRaw) : null;
  const height = Number.isFinite(heightRaw) && heightRaw > 0 ? Math.round(heightRaw) : null;

  const { data: last } = await supabase
    .from("media")
    .select("sort_order")
    .eq("project_id", projectId)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();
  const sortOrder = (last?.sort_order ?? 0) + 1;

  const { data: inserted, error: insertError } = await supabase
    .from("media")
    .insert({
      project_id: projectId,
      owner_id: user.id,
      album_id: albumId,
      kind,
      storage_path: path,
      thumb_path: thumbPath,
      caption,
      description,
      width,
      height,
      size_bytes: file.size + (thumb instanceof File && thumbPath ? thumb.size : 0),
      source: "owner",
      status: "approved",
      sort_order: sortOrder,
    })
    .select("id")
    .single();

  if (insertError || !inserted) {
    await supabase.storage.from(MEDIA_BUCKET).remove([path, ...(thumbPath ? [thumbPath] : [])]);
    return fail("The file could not be saved. Please try again.", 500);
  }

  if (entitlements && entitlements.storageLimitBytes > 0) {
    const limit = entitlements.storageLimitBytes;
    const after = usageBefore + file.size + (thumb instanceof File && thumbPath ? thumb.size : 0);
    const beforeRatio = usageBefore / limit;
    const afterRatio = after / limit;
    const crossedWarning = (beforeRatio < 0.8 && afterRatio >= 0.8) || (beforeRatio < 0.95 && afterRatio >= 0.95);
    if (crossedWarning && user.email) {
      const metaName = typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name : "";
      await sendEmail({
        to: user.email,
        template: "storage_warning",
        data: {
          name: metaName || "there",
          used: formatBytes(after),
          limit: formatBytes(limit),
          percent: Math.round(afterRatio * 100),
        },
      });
    }
  }

  const { data: signed } = await supabase.storage
    .from(MEDIA_BUCKET)
    .createSignedUrls([path, ...(thumbPath ? [thumbPath] : [])], 3600);
  const url = signed?.[0]?.signedUrl ?? "";
  const thumbUrl = thumbPath ? signed?.[1]?.signedUrl ?? url : url;

  return NextResponse.json({ ok: true, id: inserted.id, path, thumbPath, url, thumbUrl, kind });
}
