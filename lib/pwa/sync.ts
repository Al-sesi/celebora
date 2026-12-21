"use client";

import { uploadOwnerFile } from "@/components/editor/upload";
import {
  deleteDraft,
  deleteUpload,
  getDraft,
  getUpload,
  listDrafts,
  listUploads,
  putDraft,
  putUpload,
  wipeOfflineData,
} from "@/lib/pwa/db";
import {
  draftKey,
  makeClientId,
  newerRevision,
  snapshotsEqual,
  type DraftSnapshot,
  type OfflineDraft,
  type OfflineUpload,
  type SyncFailureCode,
} from "@/lib/pwa/offline-core";
import {
  PWA_IMAGE_CACHE,
  PWA_MEDIA_CACHE,
  PWA_OWNER_STORAGE_KEY,
  PWA_PRIVATE_CACHE,
} from "@/lib/pwa/policy";

export type OfflineChangeDetail = {
  kind: "draft" | "upload" | "cleared";
  ownerId?: string;
  projectId?: string;
  status?: string;
  updatedAt?: string | null;
};

export type SyncDraftResult =
  | { ok: true; snapshot: DraftSnapshot; updatedAt: string | null }
  | { ok: false; code: SyncFailureCode; error: string; updatedAt?: string | null };

export type UploadSyncOutcome = { ok: true } | { ok: false; code: "waiting" | "failed" };

function emit(detail: OfflineChangeDetail): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<OfflineChangeDetail>("celebora:offline-change", { detail }));
}

export function subscribeOfflineChange(handler: (detail: OfflineChangeDetail) => void): () => void {
  if (typeof window === "undefined") return () => undefined;
  const listener = (event: Event) => handler((event as CustomEvent<OfflineChangeDetail>).detail);
  window.addEventListener("celebora:offline-change", listener);
  return () => window.removeEventListener("celebora:offline-change", listener);
}

export function getActiveOfflineOwner(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(PWA_OWNER_STORAGE_KEY);
  } catch {
    return null;
  }
}

async function deletePrivateCaches(): Promise<void> {
  if (typeof window === "undefined" || !("caches" in window)) return;
  try {
    await Promise.all(
      [PWA_PRIVATE_CACHE, PWA_IMAGE_CACHE, PWA_MEDIA_CACHE].map((name) => window.caches.delete(name)),
    );
  } catch {
    // Cache Storage may be unavailable in private modes; nothing else to clear.
  }
  try {
    navigator.serviceWorker?.controller?.postMessage({ type: "CLEAR_PRIVATE_DATA" });
  } catch {
    // ignore
  }
}

/**
 * Records which account owns this device's offline drafts. If a different
 * account signs in, the previous account's drafts, queued uploads and private
 * cached pages are removed before the new account can use offline features.
 */
export async function claimOfflineOwner(ownerId: string): Promise<void> {
  if (!ownerId || typeof window === "undefined") return;
  const previous = getActiveOfflineOwner();
  try {
    window.localStorage.setItem(PWA_OWNER_STORAGE_KEY, ownerId);
  } catch {
    // ignore
  }
  if (previous && previous !== ownerId) {
    for (const draft of await listDrafts()) {
      if (draft.ownerId !== ownerId) await deleteDraft(draft.key);
    }
    for (const upload of await listUploads()) {
      if (upload.ownerId !== ownerId) await deleteUpload(upload.id);
    }
    await deletePrivateCaches();
    emit({ kind: "cleared", ownerId });
  }
}

/** Clears private cached pages/media and all local drafts & queued uploads (used on logout). */
export async function clearPrivateOfflineData(): Promise<void> {
  await deletePrivateCaches();
  await wipeOfflineData();
  try {
    window.localStorage.removeItem(PWA_OWNER_STORAGE_KEY);
  } catch {
    // ignore
  }
  emit({ kind: "cleared" });
}

/* -------------------------------------------------------------------------- */
/* Draft locks                                                                */
/* -------------------------------------------------------------------------- */

const draftLocks = new Map<string, Promise<unknown>>();

async function withDraftLock<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const previous = draftLocks.get(key) ?? Promise.resolve();
  const run = previous.catch(() => undefined).then(fn);
  draftLocks.set(key, run);
  try {
    return await run;
  } finally {
    if (draftLocks.get(key) === run) draftLocks.delete(key);
  }
}

async function patchDraft(
  key: string,
  updater: (current: OfflineDraft) => OfflineDraft,
): Promise<OfflineDraft | null> {
  return withDraftLock(key, async () => {
    const current = await getDraft(key);
    if (!current) return null;
    const next = updater(current);
    if (next === current) return current;
    await putDraft(next);
    emit({ kind: "draft", ownerId: next.ownerId, projectId: next.projectId, status: next.status });
    return next;
  });
}

export async function saveDraftLocal(input: {
  ownerId: string;
  projectId: string;
  kind: OfflineDraft["kind"];
  snapshot: DraftSnapshot;
  baseUpdatedAt?: string | null;
  status?: OfflineDraft["status"];
  error?: string;
  conflictUpdatedAt?: string | null;
  retryOnReconnect?: boolean;
}): Promise<OfflineDraft> {
  const key = draftKey(input.ownerId, input.projectId);
  return withDraftLock(key, async () => {
    const existing = await getDraft(key);
    const online = typeof navigator === "undefined" ? true : navigator.onLine;
    const nextStatus = input.status ?? existing?.status ?? (online ? "local" : "waiting");
    const keepFailure = nextStatus === "conflict" || nextStatus === "failed";
    const record: OfflineDraft = {
      key,
      ownerId: input.ownerId,
      projectId: input.projectId,
      kind: input.kind,
      snapshot: input.snapshot,
      baseUpdatedAt: newerRevision(input.baseUpdatedAt, existing?.baseUpdatedAt),
      savedAt: Date.now(),
      revision: (existing?.revision ?? 0) + 1,
      status: nextStatus,
      error: keepFailure ? (input.error !== undefined ? input.error : existing?.error) : undefined,
      conflictUpdatedAt:
        nextStatus === "conflict"
          ? input.conflictUpdatedAt !== undefined
            ? input.conflictUpdatedAt
            : existing?.conflictUpdatedAt ?? null
          : undefined,
      retryOnReconnect: keepFailure
        ? input.retryOnReconnect !== undefined
          ? input.retryOnReconnect
          : existing?.retryOnReconnect
        : undefined,
    };
    await putDraft(record);
    emit({ kind: "draft", ownerId: record.ownerId, projectId: record.projectId, status: record.status });
    return record;
  });
}

/* -------------------------------------------------------------------------- */
/* Draft sync                                                                 */
/* -------------------------------------------------------------------------- */

const draftFlights = new Map<string, Promise<SyncDraftResult>>();

export function syncDraft(input: { key: string; force?: boolean }): Promise<SyncDraftResult> {
  const existing = draftFlights.get(input.key);
  if (existing) return existing;
  const flight = runDraftSync(input.key, Boolean(input.force)).finally(() => {
    draftFlights.delete(input.key);
  });
  draftFlights.set(input.key, flight);
  return flight;
}

async function runDraftSync(key: string, force: boolean): Promise<SyncDraftResult> {
  const started = await getDraft(key);
  if (!started) {
    return { ok: false, code: "unknown", error: "There are no saved changes to sync." };
  }

  if (typeof navigator !== "undefined" && !navigator.onLine) {
    await patchDraft(key, (current) =>
      current.revision === started.revision
        ? { ...current, status: "waiting", error: undefined, retryOnReconnect: false }
        : current,
    );
    return { ok: false, code: "offline", error: "Waiting for an internet connection." };
  }

  await patchDraft(key, (current) =>
    current.revision === started.revision
      ? { ...current, status: "syncing", error: undefined, retryOnReconnect: false }
      : current,
  );

  let response: Response;
  try {
    response = await fetch("/api/offline/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({
        id: started.projectId,
        title: started.snapshot.title,
        content: started.snapshot.content,
        ...(started.snapshot.settings !== undefined ? { settings: started.snapshot.settings } : {}),
        ...(started.snapshot.templateSlug !== undefined ? { templateSlug: started.snapshot.templateSlug } : {}),
        ...(started.snapshot.events !== undefined ? { events: started.snapshot.events } : {}),
        baseUpdatedAt: started.baseUpdatedAt,
        force,
      }),
    });
  } catch {
    const offline = typeof navigator !== "undefined" && !navigator.onLine;
    const code: SyncFailureCode = offline ? "offline" : "network";
    const error = offline
      ? "Waiting for an internet connection."
      : "Your changes could not be synced. Check your connection and try again.";
    await patchDraft(key, (current) =>
      current.revision === started.revision
        ? { ...current, status: offline ? "waiting" : "failed", error: offline ? undefined : error, retryOnReconnect: !offline }
        : current,
    );
    return { ok: false, code, error };
  }

  let data: { ok?: boolean; error?: string; code?: string; updatedAt?: string | null } = {};
  try {
    data = (await response.json()) as typeof data;
  } catch {
    data = {};
  }

  if (response.ok && data.ok) {
    const updatedAt = typeof data.updatedAt === "string" ? data.updatedAt : started.baseUpdatedAt;
    await withDraftLock(key, async () => {
      const current = await getDraft(key);
      if (!current) return;
      if (current.revision === started.revision || snapshotsEqual(current.snapshot, started.snapshot)) {
        await deleteDraft(key);
        return;
      }
      // Newer local edits arrived while the request was in flight: keep them and
      // advance their base revision so the next sync doesn't conflict with our own save.
      await putDraft({
        ...current,
        baseUpdatedAt: newerRevision(current.baseUpdatedAt, updatedAt),
        status: current.status === "syncing" ? (navigator.onLine ? "local" : "waiting") : current.status,
      });
      emit({ kind: "draft", ownerId: current.ownerId, projectId: current.projectId, status: current.status });
    });
    emit({ kind: "draft", ownerId: started.ownerId, projectId: started.projectId, status: "synced", updatedAt });
    return { ok: true, snapshot: started.snapshot, updatedAt };
  }

  if (response.status === 409 || data.code === "conflict") {
    const conflictError = data.error || "This website was changed somewhere else since you saved this device copy.";
    const serverUpdatedAt = typeof data.updatedAt === "string" ? data.updatedAt : null;
    await patchDraft(key, (current) => ({
      ...current,
      baseUpdatedAt: newerRevision(current.baseUpdatedAt, started.baseUpdatedAt),
      status: "conflict",
      error: conflictError,
      conflictUpdatedAt: serverUpdatedAt,
      retryOnReconnect: false,
    }));
    return { ok: false, code: "conflict", error: conflictError, updatedAt: serverUpdatedAt };
  }

  if (response.status === 401 || data.code === "auth") {
    const authError = "Please sign in again to sync your changes.";
    await patchDraft(key, (current) =>
      current.revision === started.revision
        ? { ...current, status: "failed", error: authError, retryOnReconnect: false }
        : current,
    );
    return { ok: false, code: "auth", error: authError };
  }

  const error = data.error || "Your changes could not be synced. Please try again.";
  const updatedAt = typeof data.updatedAt === "string" ? data.updatedAt : started.baseUpdatedAt;
  await withDraftLock(key, async () => {
    const current = await getDraft(key);
    if (!current) return;
    if (current.revision === started.revision) {
      await putDraft({
        ...current,
        status: "failed",
        error,
        baseUpdatedAt: newerRevision(current.baseUpdatedAt, updatedAt),
        retryOnReconnect: false,
      });
    } else {
      await putDraft({ ...current, baseUpdatedAt: newerRevision(current.baseUpdatedAt, updatedAt) });
    }
    emit({ kind: "draft", ownerId: current.ownerId, projectId: current.projectId, status: "failed" });
  });
  return { ok: false, code: "validation", error, updatedAt };
}

export async function retryDraft(key: string): Promise<SyncDraftResult> {
  await patchDraft(key, (current) => ({ ...current, status: "waiting", error: undefined, retryOnReconnect: false }));
  return syncDraft({ key });
}

export async function resolveDraftKeepLocal(key: string): Promise<SyncDraftResult> {
  return syncDraft({ key, force: true });
}

export async function discardDraft(key: string): Promise<void> {
  await withDraftLock(key, async () => {
    const current = await getDraft(key);
    await deleteDraft(key);
    if (current) emit({ kind: "draft", ownerId: current.ownerId, projectId: current.projectId, status: "discarded" });
  });
}

/* -------------------------------------------------------------------------- */
/* Upload queue                                                               */
/* -------------------------------------------------------------------------- */

async function patchUpload(
  id: string,
  updater: (current: OfflineUpload) => OfflineUpload,
): Promise<OfflineUpload | null> {
  const current = await getUpload(id);
  if (!current) return null;
  const next = updater(current);
  await putUpload(next);
  emit({ kind: "upload", ownerId: next.ownerId, projectId: next.projectId, status: next.status });
  return next;
}

export async function enqueueUpload(input: {
  ownerId: string;
  projectId: string;
  albumId: string | null;
  caption?: string;
  file: File;
  /** Id already used for a direct upload attempt, so a retry reuses the same server record. */
  clientId?: string;
}): Promise<{ ok: true; upload: OfflineUpload; duplicate: boolean } | { ok: false; error: string }> {
  try {
    const existing = (await listUploads()).find(
      (item) =>
        item.ownerId === input.ownerId &&
        item.projectId === input.projectId &&
        (item.albumId ?? null) === (input.albumId ?? null) &&
        item.fileName === input.file.name &&
        item.size === input.file.size &&
        item.lastModified === input.file.lastModified,
    );
    if (existing) {
      if (existing.status === "synced") return { ok: true, upload: existing, duplicate: true };
      const revived: OfflineUpload = {
        ...existing,
        ...(input.clientId ? { id: input.clientId } : {}),
        blob: input.file,
        caption: input.caption?.trim() || existing.caption,
        status: "waiting",
        error: undefined,
        retryOnReconnect: false,
      };
      await putUpload(revived);
      emit({ kind: "upload", ownerId: revived.ownerId, projectId: revived.projectId, status: revived.status });
      return { ok: true, upload: revived, duplicate: true };
    }
    const record: OfflineUpload = {
      id: input.clientId ?? makeClientId(),
      ownerId: input.ownerId,
      projectId: input.projectId,
      albumId: input.albumId ?? null,
      caption: input.caption?.trim() || null,
      fileName: input.file.name,
      mime: input.file.type,
      size: input.file.size,
      lastModified: input.file.lastModified,
      blob: input.file,
      status: "waiting",
      createdAt: Date.now(),
    };
    await putUpload(record);
    emit({ kind: "upload", ownerId: record.ownerId, projectId: record.projectId, status: record.status });
    return { ok: true, upload: record, duplicate: false };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "This photo could not be saved on this device.",
    };
  }
}

const uploadFlights = new Map<string, Promise<UploadSyncOutcome>>();

export function syncUpload(id: string): Promise<UploadSyncOutcome> {
  const existing = uploadFlights.get(id);
  if (existing) return existing;
  const flight = runUploadSync(id).finally(() => {
    uploadFlights.delete(id);
  });
  uploadFlights.set(id, flight);
  return flight;
}

async function runUploadSync(id: string): Promise<UploadSyncOutcome> {
  const record = await getUpload(id);
  if (!record || record.status === "synced") return { ok: true };

  if (typeof navigator !== "undefined" && !navigator.onLine) {
    await patchUpload(id, (current) => ({ ...current, status: "waiting", error: undefined, retryOnReconnect: false }));
    return { ok: false, code: "waiting" };
  }

  await patchUpload(id, (current) => ({ ...current, status: "syncing", error: undefined, retryOnReconnect: false }));

  if (!record.blob) {
    await patchUpload(id, (current) => ({
      ...current,
      status: "failed",
      error: "The saved photo data is missing. Please add it again.",
      retryOnReconnect: false,
    }));
    return { ok: false, code: "failed" };
  }

  let file: File;
  try {
    file = new File([record.blob], record.fileName, {
      type: record.mime || record.blob.type || "application/octet-stream",
      lastModified: record.lastModified,
    });
  } catch {
    await patchUpload(id, (current) => ({
      ...current,
      status: "failed",
      error: "This photo could not be prepared for upload. Please add it again.",
      retryOnReconnect: false,
    }));
    return { ok: false, code: "failed" };
  }

  const result = await uploadOwnerFile({
    projectId: record.projectId,
    purpose: "media",
    file,
    albumId: record.albumId,
    caption: record.caption ?? undefined,
    clientId: record.id,
  });

  if (result.ok) {
    await patchUpload(id, (current) => ({
      ...current,
      status: "synced",
      syncedAt: Date.now(),
      serverId: result.id,
      error: undefined,
      retryOnReconnect: false,
      blob: undefined,
    }));
    emit({ kind: "upload", ownerId: record.ownerId, projectId: record.projectId, status: "synced" });
    return { ok: true };
  }

  const offline = typeof navigator !== "undefined" && !navigator.onLine;
  if (result.network || offline) {
    const error = result.error || "The upload was interrupted. Check your connection and try again.";
    await patchUpload(id, (current) => ({
      ...current,
      status: offline ? "waiting" : "failed",
      error: offline ? undefined : error,
      retryOnReconnect: !offline,
    }));
    return { ok: false, code: offline ? "waiting" : "failed" };
  }

  await patchUpload(id, (current) => ({
    ...current,
    status: "failed",
    error: result.error || "The upload failed. Please try again.",
    retryOnReconnect: false,
  }));
  emit({ kind: "upload", ownerId: record.ownerId, projectId: record.projectId, status: "failed" });
  return { ok: false, code: "failed" };
}

export async function retryUpload(id: string): Promise<UploadSyncOutcome> {
  await patchUpload(id, (current) => ({ ...current, status: "waiting", error: undefined, retryOnReconnect: false }));
  return syncUpload(id);
}

export async function removeUpload(id: string): Promise<void> {
  const current = await getUpload(id);
  await deleteUpload(id);
  if (current) emit({ kind: "upload", ownerId: current.ownerId, projectId: current.projectId, status: "removed" });
}

/* -------------------------------------------------------------------------- */
/* Batch sync                                                                 */
/* -------------------------------------------------------------------------- */

let syncAllFlight: Promise<void> | null = null;

export function syncAllPending(ownerId?: string): Promise<void> {
  if (syncAllFlight) return syncAllFlight;
  syncAllFlight = (async () => {
    if (typeof window === "undefined" || !navigator.onLine) return;
    const owner = ownerId ?? getActiveOfflineOwner();
    if (!owner) return;
    try {
      const drafts = (await listDrafts()).filter(
        (draft) =>
          draft.ownerId === owner &&
          (draft.status === "waiting" ||
            draft.status === "local" ||
            draft.status === "syncing" ||
            (draft.status === "failed" && draft.retryOnReconnect)),
      );
      for (const draft of drafts) {
        if (!navigator.onLine) break;
        await syncDraft({ key: draft.key });
      }
      const uploads = (await listUploads()).filter(
        (upload) =>
          upload.ownerId === owner &&
          (upload.status === "waiting" ||
            upload.status === "syncing" ||
            (upload.status === "failed" && upload.retryOnReconnect)),
      );
      for (const upload of uploads) {
        if (!navigator.onLine) break;
        await syncUpload(upload.id);
      }
      const stale = (await listUploads()).filter(
        (upload) =>
          upload.ownerId === owner &&
          upload.status === "synced" &&
          upload.syncedAt !== undefined &&
          Date.now() - upload.syncedAt > 5 * 60 * 1000,
      );
      for (const upload of stale) await deleteUpload(upload.id);
    } finally {
      syncAllFlight = null;
    }
  })();
  return syncAllFlight;
}

export async function discardAllPendingChanges(ownerId: string): Promise<void> {
  for (const draft of await listDrafts()) {
    if (draft.ownerId === ownerId) await deleteDraft(draft.key);
  }
  for (const upload of await listUploads()) {
    if (upload.ownerId === ownerId) await deleteUpload(upload.id);
  }
  emit({ kind: "cleared", ownerId });
}
