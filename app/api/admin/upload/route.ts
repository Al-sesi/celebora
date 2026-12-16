import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getAdminAccess } from "@/lib/admin";
import { ALLOWED_IMAGE_TYPES, MEDIA_BUCKET, extensionForMime, validateUploadMeta } from "@/lib/media";
import { signStoragePaths } from "@/lib/public-site";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

function guessMime(file: File): string {
  if (file.type) return file.type;
  const name = file.name.toLowerCase();
  if (name.endsWith(".jpg") || name.endsWith(".jpeg")) return "image/jpeg";
  if (name.endsWith(".png")) return "image/png";
  if (name.endsWith(".webp")) return "image/webp";
  if (name.endsWith(".gif")) return "image/gif";
  if (name.endsWith(".avif")) return "image/avif";
  return "";
}

function fail(error: string, status = 400) {
  return NextResponse.json({ ok: false, error }, { status });
}

export async function POST(request: Request) {
  const access = await getAdminAccess("templates.manage");
  if (!access.ok) {
    return fail(access.reason === "unauthenticated" ? "Sign in required." : "Not allowed.", access.reason === "unauthenticated" ? 401 : 403);
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail("The upload could not be read. Please try again.");
  }
  const file = form.get("file");
  if (!(file instanceof File)) return fail("Choose an image to upload.");

  const mime = guessMime(file);
  if (!ALLOWED_IMAGE_TYPES.includes(mime)) return fail("Preview images must be JPEG, PNG, WebP, GIF or AVIF.");
  const sizeError = validateUploadMeta(mime, file.size);
  if (sizeError) return fail(sizeError, 413);

  const path = `templates/${randomUUID()}.${extensionForMime(mime)}`;
  try {
    const admin = createSupabaseAdminClient();
    const { error } = await admin.storage.from(MEDIA_BUCKET).upload(path, file, { contentType: mime, upsert: false });
    if (error) return fail("The image could not be uploaded. Please try again.", 500);
    const signed = await signStoragePaths([path]);
    return NextResponse.json({ ok: true, path, url: signed[path] ?? null });
  } catch {
    return fail("Storage is not available right now.", 503);
  }
}
