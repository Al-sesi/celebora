import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createSupabaseAdminClient, createSupabaseServerClient, getAuthUser } from "@/lib/supabase/server";
import { getEntitlementsForUser } from "@/lib/entitlements";
import { formatBytes } from "@/lib/format";
import { getStorageUsage, type StorageUsage } from "@/lib/packages-server";
import { notifyStorageUsage } from "@/lib/storage-warnings";
import type { Entitlements } from "@/lib/packages";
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
  const rawClientId = String(form.get("clientId") ?? "").trim();
  const clientId = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(rawClientId)
    ? rawClientId.toLowerCase()
    : null;
  const id = clientId ?? randomUUID();

  /* Package storage allowance — every upload counts, including avatars and cover photos. */
  let entitlements: Entitlements;
  let usage: StorageUsage;
  try {
    [entitlements, usage] = await Promise.all([getEntitlementsForUser(user.id, user.email), getStorageUsage(user.id)]);
  } catch {
    return fail("Uploads are temporarily unavailable. Please try again shortly.", 503);
  }
  const storageFullMessage = (neededBytes: number) => {
    const remaining = Math.max(0, entitlements.storageLimitBytes - usage.usedBytes);
    return `This upload needs ${formatBytes(neededBytes)} but only ${formatBytes(remaining)} of storage is left. Upgrade your package or remove some media.`;
  };

  if (purpose === "avatar") {
    if (usage.usedBytes + file.size > entitlements.storageLimitBytes) {
      return fail(storageFullMessage(file.size), 413);
    }
    const path = `${user.id}/avatars/${id}.${ext}`;
    const { error: uploadError } = await supabase.storage.from(MEDIA_BUCKET).upload(path, file, {
      contentType: mime,
      upsert: false,
    });
    if (uploadError) return fail("Your photo could not be uploaded. Please try again.", 500);
    await notifyStorageUsage({
      userId: user.id,
      usedBytes: usage.usedBytes + file.size,
      limitBytes: entitlements.storageLimitBytes,
      packageName: entitlements.planName,
    });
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

  const kind = isVideoMime(mime) ? "video" : "image";
  const mainPath = `${user.id}/${projectId}/${purpose === "media" ? "gallery" : "covers"}/${id}.${ext}`;

  /* Idempotent retries: a queued upload that already finished (but whose response
     was lost) returns the existing gallery item instead of creating a duplicate. */
  if (purpose === "media" && clientId) {
    try {
      const { data: existingMedia } = await supabase
        .from("media")
        .select("id, thumb_path, kind")
        .eq("owner_id", user.id)
        .eq("project_id", projectId)
        .eq("storage_path", mainPath)
        .maybeSingle();
      if (existingMedia) {
        const existingThumb = (existingMedia.thumb_path as string | null) ?? null;
        const { data: signed } = await supabase.storage
          .from(MEDIA_BUCKET)
          .createSignedUrls([mainPath, ...(existingThumb ? [existingThumb] : [])], 3600);
        const url = signed?.[0]?.signedUrl ?? "";
        const thumbUrl = existingThumb ? signed?.[1]?.signedUrl ?? url : url;
        return NextResponse.json({
          ok: true,
          id: existingMedia.id,
          path: mainPath,
          thumbPath: existingThumb,
          url,
          thumbUrl,
          kind: existingMedia.kind ?? kind,
          reused: true,
        });
      }
    } catch {
      // Fall through to the normal upload path.
    }
  }

  /* Package limits (checked before anything is written to storage) */
  const thumb = form.get("thumb");
  const thumbFile =
    purpose === "media" && thumb instanceof File && thumb.size > 0 && ALLOWED_IMAGE_TYPES.includes(guessMime(thumb))
      ? thumb
      : null;
  const requestedBytes = file.size + (thumbFile ? thumbFile.size : 0);

  if (usage.usedBytes + requestedBytes > entitlements.storageLimitBytes) {
    return fail(storageFullMessage(requestedBytes), 413);
  }

  if (purpose === "media") {
    try {
      const admin = createSupabaseAdminClient();
      const countQuery = (kindFilter: "image" | "video") =>
        admin
          .from("media")
          .select("id", { count: "exact", head: true })
          .eq("project_id", projectId)
          .eq("kind", kindFilter)
          .neq("status", "rejected");
      const [imageRes, videoRes] = await Promise.all([countQuery("image"), countQuery("video")]);
      const imageCount = imageRes.count ?? 0;
      const videoCount = videoRes.count ?? 0;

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

  const path = mainPath;
  const { error: uploadError } = await supabase.storage.from(MEDIA_BUCKET).upload(path, file, {
    contentType: mime,
    upsert: Boolean(clientId),
  });
  if (uploadError) return fail("The file could not be uploaded. Please try again.", 500);

  if (purpose !== "media") {
    await notifyStorageUsage({
      userId: user.id,
      usedBytes: usage.usedBytes + file.size,
      limitBytes: entitlements.storageLimitBytes,
      packageName: entitlements.planName,
    });
    const { data: signed } = await supabase.storage.from(MEDIA_BUCKET).createSignedUrl(path, 3600);
    return NextResponse.json({ ok: true, path, url: signed?.signedUrl ?? null });
  }

  let thumbPath: string | null = null;
  if (thumbFile) {
    const candidate = `${user.id}/${projectId}/thumbs/${id}.${extensionForMime(guessMime(thumbFile))}`;
    const { error: thumbError } = await supabase.storage.from(MEDIA_BUCKET).upload(candidate, thumbFile, {
      contentType: guessMime(thumbFile),
      upsert: Boolean(clientId),
    });
    if (!thumbError) thumbPath = candidate;
  }
  const storedBytes = file.size + (thumbPath && thumbFile ? thumbFile.size : 0);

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
      size_bytes: storedBytes,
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

  await notifyStorageUsage({
    userId: user.id,
    usedBytes: usage.usedBytes + storedBytes,
    limitBytes: entitlements.storageLimitBytes,
    packageName: entitlements.planName,
  });

  const { data: signed } = await supabase.storage
    .from(MEDIA_BUCKET)
    .createSignedUrls([path, ...(thumbPath ? [thumbPath] : [])], 3600);
  const url = signed?.[0]?.signedUrl ?? "";
  const thumbUrl = thumbPath ? signed?.[1]?.signedUrl ?? url : url;

  return NextResponse.json({ ok: true, id: inserted.id, path, thumbPath, url, thumbUrl, kind });
}
