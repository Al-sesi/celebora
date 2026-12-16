export const MEDIA_BUCKET = "media";

export const MAX_IMAGE_BYTES = 12 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 80 * 1024 * 1024;

export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
];

export const ALLOWED_VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];

const MIME_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
};

export function extensionForMime(mime: string): string {
  return MIME_EXTENSIONS[mime] ?? "bin";
}

export function isAllowedMime(mime: string): boolean {
  return ALLOWED_IMAGE_TYPES.includes(mime) || ALLOWED_VIDEO_TYPES.includes(mime);
}

export function isVideoMime(mime: string): boolean {
  return ALLOWED_VIDEO_TYPES.includes(mime);
}

/** Storage quota allowances per plan (prepared for future pricing tiers). */
export const PLAN_STORAGE_BYTES: Record<string, number> = {
  classic: 1 * 1024 * 1024 * 1024,
  premium: 5 * 1024 * 1024 * 1024,
  luxury: 25 * 1024 * 1024 * 1024,
};

export function storageQuotaForPlan(plan: string | null | undefined): number {
  return PLAN_STORAGE_BYTES[plan ?? "classic"] ?? PLAN_STORAGE_BYTES.classic;
}

/** Validates an upload's declared mime type and size. Returns an error message or null. */
export function validateUploadMeta(mime: string, size: number): string | null {
  if (!mime) return "The file type could not be determined.";
  if (size <= 0) return "That file is empty.";
  if (ALLOWED_IMAGE_TYPES.includes(mime)) {
    if (size > MAX_IMAGE_BYTES) {
      return `Images must be under ${Math.round(MAX_IMAGE_BYTES / (1024 * 1024))} MB.`;
    }
    return null;
  }
  if (ALLOWED_VIDEO_TYPES.includes(mime)) {
    if (size > MAX_VIDEO_BYTES) {
      return `Videos must be under ${Math.round(MAX_VIDEO_BYTES / (1024 * 1024))} MB.`;
    }
    return null;
  }
  return "Only JPEG, PNG, WebP, GIF, AVIF images and MP4, WebM or MOV videos are supported.";
}

export function isExternalUrl(ref: string | null | undefined): boolean {
  return Boolean(ref && /^https?:\/\//i.test(ref));
}

/** Resolves a stored media reference (storage path or external URL) to a display URL. */
export function mediaUrl(
  ref: string | null | undefined,
  urls: Record<string, string>,
): string {
  if (!ref) return "";
  if (isExternalUrl(ref) || ref.startsWith("/") || ref.startsWith("data:") || ref.startsWith("blob:")) {
    return ref;
  }
  return urls[ref] ?? "";
}

export function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 KB";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
