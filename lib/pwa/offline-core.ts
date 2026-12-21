import { SYNC_STATUS_LABELS, type SyncStatus } from "@/lib/pwa/policy";
import type { SiteContent, SiteSettings } from "@/lib/types";

export type DraftEvent = {
  name: string;
  event_date: string | null;
  start_time: string | null;
  end_time: string | null;
  venue: string | null;
  address: string | null;
  description: string | null;
  dress_code: string | null;
  image_url: string | null;
};

export type DraftSnapshot = {
  title: string;
  content: SiteContent;
  settings?: SiteSettings;
  templateSlug?: string;
  events?: DraftEvent[];
};

export type DraftStatus = "local" | "waiting" | "syncing" | "failed" | "conflict";

export type OfflineDraft = {
  key: string;
  ownerId: string;
  projectId: string;
  kind: "editor" | "details";
  snapshot: DraftSnapshot;
  /** Last server revision this client knows about. */
  baseUpdatedAt: string | null;
  savedAt: number;
  revision: number;
  status: DraftStatus;
  error?: string;
  conflictUpdatedAt?: string | null;
  /** True when a connection failure caused the error, so reconnecting retries automatically. */
  retryOnReconnect?: boolean;
};

export type UploadStatus = "waiting" | "syncing" | "synced" | "failed";

export type OfflineUpload = {
  id: string;
  ownerId: string;
  projectId: string;
  albumId: string | null;
  caption: string | null;
  fileName: string;
  mime: string;
  size: number;
  lastModified: number;
  blob?: Blob;
  status: UploadStatus;
  error?: string;
  retryOnReconnect?: boolean;
  createdAt: number;
  syncedAt?: number;
  serverId?: string;
};

export type SyncFailureCode = "conflict" | "offline" | "network" | "auth" | "validation" | "unknown";

export function draftKey(ownerId: string, projectId: string): string {
  return `${ownerId}:${projectId}`;
}

export function syncStatusLabel(status: SyncStatus): string {
  return SYNC_STATUS_LABELS[status];
}

export function failureDraftStatus(code: SyncFailureCode): "waiting" | "conflict" | "failed" {
  if (code === "offline") return "waiting";
  if (code === "conflict") return "conflict";
  return "failed";
}

export function snapshotsEqual(a: DraftSnapshot, b: DraftSnapshot): boolean {
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
}

export function newerRevision(
  a: string | null | undefined,
  b: string | null | undefined,
): string | null {
  if (!a) return b ?? null;
  if (!b) return a;
  const am = Date.parse(a);
  const bm = Date.parse(b);
  if (!Number.isFinite(am)) return b;
  if (!Number.isFinite(bm)) return a;
  return am >= bm ? a : b;
}

export function makeClientId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
