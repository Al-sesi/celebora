import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { logActivity, logAnalyticsEvent, requestVisitorHash } from "@/lib/analytics-server";
import { sendEmail } from "@/lib/email";
import { getEntitlementsForUser } from "@/lib/entitlements";
import { getStorageUsage } from "@/lib/packages-server";
import { notifyStorageUsage } from "@/lib/storage-warnings";
import {
  ALLOWED_IMAGE_TYPES,
  MEDIA_BUCKET,
  extensionForMime,
  isVideoMime,
  validateUploadMeta,
} from "@/lib/media";
import { rowToProject } from "@/lib/public-site";
import { verifyToken } from "@/lib/security";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_PENDING_PER_PROJECT = 200;
const MAX_UPLOADS_PER_VISITOR = 15;
const RATE_WINDOW_MS = 10 * 60 * 1000;

const buckets = new Map<string, { count: number; resetAt: number }>();

function rateLimited(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = buckets.get(key);
  if (!entry || entry.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    if (buckets.size > 5000) buckets.clear();
    return false;
  }
  entry.count += 1;
  return entry.count > limit;
}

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
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail("The upload could not be read. Please try again.");
  }

  // Honeypot: pretend success so bots gain nothing.
  if (String(form.get("website") ?? "").trim().length > 0) {
    return NextResponse.json({ ok: true });
  }

  const token = String(form.get("token") ?? "");
  const payload = verifyToken(token, "guest-upload");
  if (!payload) return fail("This upload link is not valid. Please reopen the link from the invitation.", 403);
  const [tokenProjectId, expRaw] = payload.split(":");
  const expiresAt = Number(expRaw);
  if (!tokenProjectId || !UUID_RE.test(tokenProjectId) || !Number.isFinite(expiresAt) || expiresAt < Date.now()) {
    return fail("This upload link has expired. Reopen the upload page from the invitation to continue.", 403);
  }

  const guestName = String(form.get("guestName") ?? "").trim().replace(/\s+/g, " ");
  if (guestName.length < 2) return fail("Please tell us your name so the host knows who sent it.");
  if (guestName.length > 60) return fail("Please use a shorter name.");

  const caption = String(form.get("caption") ?? "").trim().slice(0, 240) || null;
  const rawAlbum = String(form.get("albumId") ?? "");
  const file = form.get("file");
  if (!(file instanceof File)) return fail("Choose a photo or video to upload.");

  const mime = guessMime(file);
  const sizeError = validateUploadMeta(mime, file.size);
  if (sizeError) return fail(sizeError, 413);

  let admin;
  try {
    admin = createSupabaseAdminClient();
  } catch {
    return fail("Uploads are not available right now. Please try again shortly.", 503);
  }

  const { data: projectRow } = await admin.from("projects").select("*").eq("id", tokenProjectId).maybeSingle();
  if (!projectRow) return fail("This website could not be found.", 404);
  const project = rowToProject(projectRow);
  if (project.status !== "published" || !project.settings.privacy.guestUploadsEnabled) {
    return fail("This celebration is not accepting guest uploads right now.", 403);
  }

  // The owner's active package must include guest uploads and have room left.
  let entitlements: Awaited<ReturnType<typeof getEntitlementsForUser>> | null = null;
  try {
    entitlements = await getEntitlementsForUser(project.owner_id);
  } catch {
    return fail("Uploads are temporarily unavailable. Please try again shortly.", 503);
  }
  if (!entitlements.active || !entitlements.guestUploadsEnabled) {
    return fail("This celebration is not accepting guest uploads right now.", 403);
  }

  const uploadKind = isVideoMime(mime) ? "video" : "image";
  const preThumb = form.get("thumb");
  const preThumbBytes =
    preThumb instanceof File && preThumb.size > 0 && ALLOWED_IMAGE_TYPES.includes(guessMime(preThumb)) ? preThumb.size : 0;
  let usedBytes = 0;
  let imageCount = 0;
  let videoCount = 0;
  try {
    const [usage, imageRes, videoRes] = await Promise.all([
      getStorageUsage(project.owner_id),
      admin.from("media").select("id", { count: "exact", head: true }).eq("project_id", project.id).eq("kind", "image").neq("status", "rejected"),
      admin.from("media").select("id", { count: "exact", head: true }).eq("project_id", project.id).eq("kind", "video").neq("status", "rejected"),
    ]);
    usedBytes = usage.usedBytes;
    imageCount = imageRes.count ?? 0;
    videoCount = videoRes.count ?? 0;
  } catch {
    return fail("Uploads are temporarily unavailable. Please try again shortly.", 503);
  }
  if (usedBytes + file.size + preThumbBytes > entitlements.storageLimitBytes) {
    return fail("This celebration's gallery storage is full right now. Please let the host know.", 413);
  }
  if (uploadKind === "video" && videoCount >= entitlements.videoLimit) {
    return fail("This celebration is not accepting more videos right now.", 403);
  }
  if (uploadKind === "image" && imageCount >= entitlements.galleryLimit) {
    return fail("This celebration's gallery is full right now and is not accepting more photos.", 403);
  }

  const visitor = await requestVisitorHash(project.id);
  if (rateLimited(`guest-upload:${project.id}:${visitor}`, MAX_UPLOADS_PER_VISITOR, RATE_WINDOW_MS)) {
    return fail("You have sent many files in a short time. Please wait a few minutes and try again.", 429);
  }

  const { count: pendingCount } = await admin
    .from("media")
    .select("id", { count: "exact", head: true })
    .eq("project_id", project.id)
    .eq("source", "guest")
    .eq("status", "pending");
  if ((pendingCount ?? 0) >= MAX_PENDING_PER_PROJECT) {
    return fail("This celebration has reached its guest upload limit for now. Please try again later.", 429);
  }

  let albumId: string | null = null;
  if (rawAlbum && UUID_RE.test(rawAlbum)) {
    const { data: album } = await admin
      .from("albums")
      .select("id, project_id, visibility")
      .eq("id", rawAlbum)
      .maybeSingle();
    if (album && album.project_id === project.id && album.visibility === "public") {
      albumId = album.id;
    }
  }

  const id = randomUUID();
  const ext = extensionForMime(mime);
  const base = `${project.owner_id}/guest/${project.id}`;
  const path = `${base}/${id}.${ext}`;

  const { error: uploadError } = await admin.storage.from(MEDIA_BUCKET).upload(path, file, {
    contentType: mime,
    upsert: false,
  });
  if (uploadError) return fail("Your file could not be uploaded. Please check its size and try again.", 500);

  const cleanupPaths = [path];
  let thumbPath: string | null = null;
  const thumb = form.get("thumb");
  if (thumb instanceof File && thumb.size > 0 && ALLOWED_IMAGE_TYPES.includes(guessMime(thumb))) {
    const candidate = `${base}/thumbs/${id}.${extensionForMime(guessMime(thumb))}`;
    const { error: thumbError } = await admin.storage.from(MEDIA_BUCKET).upload(candidate, thumb, {
      contentType: guessMime(thumb),
      upsert: false,
    });
    if (!thumbError) {
      thumbPath = candidate;
      cleanupPaths.push(candidate);
    }
  }

  const kind = isVideoMime(mime) ? "video" : "image";
  const widthRaw = Number(form.get("width"));
  const heightRaw = Number(form.get("height"));
  const width = Number.isFinite(widthRaw) && widthRaw > 0 ? Math.round(widthRaw) : null;
  const height = Number.isFinite(heightRaw) && heightRaw > 0 ? Math.round(heightRaw) : null;

  const { data: last } = await admin
    .from("media")
    .select("sort_order")
    .eq("project_id", project.id)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();
  const sortOrder = (last?.sort_order ?? 0) + 1;

  const { data: inserted, error: insertError } = await admin
    .from("media")
    .insert({
      project_id: project.id,
      owner_id: project.owner_id,
      album_id: albumId,
      kind,
      storage_path: path,
      thumb_path: thumbPath,
      caption,
      description: null,
      width,
      height,
      size_bytes: file.size + (thumb instanceof File && thumbPath ? thumb.size : 0),
      source: "guest",
      contributor_name: guestName,
      status: "pending",
      sort_order: sortOrder,
    })
    .select("id")
    .single();

  if (insertError || !inserted) {
    try {
      await admin.storage.from(MEDIA_BUCKET).remove(cleanupPaths);
    } catch {
      // best effort cleanup
    }
    return fail("Your file could not be saved. Please try again.", 500);
  }

  await logAnalyticsEvent(project.id, "guest_upload", {
    visitor,
    meta: { mediaId: inserted.id, contributor: guestName, kind },
  });
  await logActivity(
    project.owner_id,
    "guest-upload",
    `${guestName} contributed a ${kind === "video" ? "video" : "photo"} to "${project.content.title || project.title}"`,
    project.id,
  );

  await notifyStorageUsage({
    userId: project.owner_id,
    usedBytes: usedBytes + file.size + (thumbPath && thumb instanceof File ? thumb.size : 0),
    limitBytes: entitlements.storageLimitBytes,
    packageName: entitlements.planName,
  });

  try {
    const { data: owner } = await admin.auth.admin.getUserById(project.owner_id);
    const ownerEmail = owner?.user?.email;
    if (ownerEmail) {
      const { data: ownerProfile } = await admin.from("profiles").select("full_name").eq("id", project.owner_id).maybeSingle();
      await sendEmail({
        to: ownerEmail,
        template: "guest_contribution",
        data: {
          name: ownerProfile?.full_name || "there",
          guestName,
          count: 1,
          title: project.content.title.trim() || "your website",
          projectId: project.id,
        },
      });
    }
  } catch {
    // Notification failure does not affect the guest's upload.
  }

  return NextResponse.json({ ok: true, id: inserted.id });
}
