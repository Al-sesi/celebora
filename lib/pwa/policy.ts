export const PWA_CACHE_PREFIX = "celebora-";
export const PWA_CORE_CACHE = "celebora-core-v1";
export const PWA_STATIC_CACHE = "celebora-static-v1";
export const PWA_IMAGE_CACHE = "celebora-images-v1";
export const PWA_MEDIA_CACHE = "celebora-media-v1";
export const PWA_PAGES_CACHE = "celebora-pages-v1";
export const PWA_PRIVATE_CACHE = "celebora-private-v1";
export const PWA_OWNER_STORAGE_KEY = "celebora_pwa_owner";
export const PWA_OFFLINE_DB = "celebora-offline";
export const PWA_CACHE_NO_STORE_HEADER = "X-Celebora-Cache";

export const OFFLINE_BANNER_TEXT =
  "You're offline. You can still explore your saved Celebora content.";
export const OFFLINE_DASHBOARD_TEXT =
  "You're offline. Showing saved content — live data is unavailable.";
export const BACK_ONLINE_TEXT = "Back online — refreshing live content.";

export const SYNC_STATUS_LABELS = {
  local: "Saved on this device",
  waiting: "Waiting to sync",
  syncing: "Syncing…",
  synced: "Synced",
  failed: "Sync failed",
  conflict: "Sync conflict",
} as const;

export type SyncStatus = keyof typeof SYNC_STATUS_LABELS;

export const UPLOAD_STATUS_LABELS = {
  waiting: "Waiting to sync",
  syncing: "Syncing…",
  synced: "Synced",
  failed: "Sync failed",
} as const;

const PRIVATE_PREFIXES = [
  "/dashboard",
  "/create",
  "/admin",
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/payment",
  "/auth",
];

export function normalisePath(pathname: string): string {
  const clean = (pathname.split(/[?#]/)[0] || "/").trim();
  if (!clean.startsWith("/")) return `/${clean}`;
  return clean.length > 1 && clean.endsWith("/") ? clean.slice(0, -1) : clean;
}

export function isPrivatePath(pathname: string): boolean {
  const path = normalisePath(pathname);
  return PRIVATE_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

export function isApiPath(pathname: string): boolean {
  return normalisePath(pathname).startsWith("/api/");
}

export function isAdminPath(pathname: string): boolean {
  const path = normalisePath(pathname);
  return path === "/admin" || path.startsWith("/admin/");
}

export function isAuthPath(pathname: string): boolean {
  const path = normalisePath(pathname);
  return [
    "/login",
    "/register",
    "/forgot-password",
    "/reset-password",
    "/verify-email",
    "/auth",
  ].some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

export function isCelebrationSitePath(pathname: string): boolean {
  return /^\/w\/[^/]+\/?$/.test(normalisePath(pathname));
}

export function isGuestActionPath(pathname: string): boolean {
  return /^\/w\/[^/]+\/(upload|report)$/.test(normalisePath(pathname));
}

export function isCacheablePublicPath(pathname: string): boolean {
  const path = normalisePath(pathname);
  if (path === "/sw.js" || isApiPath(path) || isAdminPath(path) || isAuthPath(path)) return false;
  if (path === "/payment" || path.startsWith("/payment/")) return false;
  if (isGuestActionPath(path)) return false;
  if (path === "/dashboard" || path.startsWith("/dashboard/")) return false;
  if (path === "/create" || path.startsWith("/create/")) return false;
  return true;
}

export function isCacheablePrivatePath(pathname: string): boolean {
  const path = normalisePath(pathname);
  if (isAdminPath(path)) return false;
  if (path === "/create" || path.startsWith("/create/")) return true;
  if (path === "/dashboard" || path.startsWith("/dashboard/")) return true;
  return false;
}

export function parseTimestamp(value: string | null | undefined): number | null {
  if (!value) return null;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
}

export function isConflictRevision(
  baseUpdatedAt: string | null | undefined,
  serverUpdatedAt: string | null | undefined,
): boolean {
  const base = parseTimestamp(baseUpdatedAt);
  const server = parseTimestamp(serverUpdatedAt);
  if (base === null || server === null) return false;
  return server > base;
}

export function isValidClientId(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export function uploadFingerprint(input: {
  fileName: string;
  size: number;
  lastModified: number;
  albumId?: string | null;
}): string {
  return [input.albumId ?? "none", input.fileName, input.size, input.lastModified].join("|");
}
