"use client";

import { prepareImage } from "@/lib/image-client";

export type UploadResult = {
  ok: boolean;
  error?: string;
  id?: string;
  path?: string;
  thumbPath?: string | null;
  url?: string;
  thumbUrl?: string;
  kind?: "image" | "video";
  /** True when the request never reached the server (offline / connection failure). */
  network?: boolean;
};

type Purpose = "media" | "cover" | "background" | "event";

/**
 * Uploads an owner asset through /api/upload. Raster images are resized and a
 * thumbnail is generated in the browser first; videos are sent as-is.
 */
export async function uploadOwnerFile(input: {
  projectId: string;
  purpose: Purpose;
  file: File;
  albumId?: string | null;
  caption?: string;
  /** Stable client-generated id so retries are idempotent on the server. */
  clientId?: string;
}): Promise<UploadResult> {
  const { file } = input;
  const isVideo = file.type.startsWith("video/");

  if (isVideo) {
    if (input.purpose !== "media") return { ok: false, error: "Videos can only be added to the gallery." };
    const form = new FormData();
    form.append("file", file);
    form.append("purpose", "media");
    form.append("projectId", input.projectId);
    if (input.albumId) form.append("albumId", input.albumId);
    if (input.caption) form.append("caption", input.caption);
    if (input.clientId) form.append("clientId", input.clientId);
    return postForm(form);
  }

  if (!file.type.startsWith("image/")) {
    return { ok: false, error: "Only images and videos can be uploaded." };
  }

  try {
    const prepared = await prepareImage(file);
    const form = new FormData();
    form.append("file", new File([prepared.main], "photo.jpg", { type: "image/jpeg" }));
    form.append("purpose", input.purpose === "background" ? "cover" : input.purpose);
    form.append("projectId", input.projectId);
    if (input.purpose === "media") {
      form.append("thumb", new File([prepared.thumb], "thumb.jpg", { type: "image/jpeg" }));
      form.append("width", String(prepared.width));
      form.append("height", String(prepared.height));
      if (input.albumId) form.append("albumId", input.albumId);
      if (input.caption) form.append("caption", input.caption);
      if (input.clientId) form.append("clientId", input.clientId);
    }
    return postForm(form);
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "This image could not be processed." };
  }
}

async function postForm(form: FormData): Promise<UploadResult> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return { ok: false, network: true, error: "You're offline. Connect to the internet to upload this file." };
  }
  try {
    const response = await fetch("/api/upload", { method: "POST", body: form });
    let data: UploadResult;
    try {
      data = (await response.json()) as UploadResult;
    } catch {
      return { ok: false, network: true, error: "The upload was interrupted. Check your connection and try again." };
    }
    if (!response.ok || !data.ok) {
      return { ok: false, error: data.error || "The upload failed. Please try again." };
    }
    return data;
  } catch {
    return { ok: false, network: true, error: "The upload failed. Check your connection and try again." };
  }
}
