"use client";

import { PWA_OFFLINE_DB } from "@/lib/pwa/policy";
import type { OfflineDraft, OfflineUpload } from "@/lib/pwa/offline-core";

const DRAFT_STORE = "drafts";
const UPLOAD_STORE = "uploads";
const DRAFT_FALLBACK_PREFIX = "celebora_offline_draft_";

let dbPromise: Promise<IDBDatabase | null> | null = null;
const memoryDrafts = new Map<string, OfflineDraft>();
const memoryUploads = new Map<string, OfflineUpload>();

function openDb(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || typeof indexedDB === "undefined") return Promise.resolve(null);
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    let request: IDBOpenDBRequest;
    try {
      request = indexedDB.open(PWA_OFFLINE_DB, 1);
    } catch {
      resolve(null);
      return;
    }
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(DRAFT_STORE)) {
        db.createObjectStore(DRAFT_STORE, { keyPath: "key" });
      }
      if (!db.objectStoreNames.contains(UPLOAD_STORE)) {
        db.createObjectStore(UPLOAD_STORE, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
    request.onblocked = () => resolve(null);
  });
  return dbPromise;
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

function readLocalDraft(key: string): OfflineDraft | null {
  try {
    const raw = window.localStorage.getItem(DRAFT_FALLBACK_PREFIX + key);
    if (raw) return JSON.parse(raw) as OfflineDraft;
  } catch {
    // fall through to memory
  }
  return memoryDrafts.get(key) ?? null;
}

function writeLocalDraft(record: OfflineDraft): void {
  memoryDrafts.set(record.key, record);
  try {
    window.localStorage.setItem(DRAFT_FALLBACK_PREFIX + record.key, JSON.stringify(record));
  } catch {
    // Memory copy is still available for this session.
  }
}

function listLocalDrafts(): OfflineDraft[] {
  const out = new Map<string, OfflineDraft>();
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (!key || !key.startsWith(DRAFT_FALLBACK_PREFIX)) continue;
      try {
        const parsed = JSON.parse(window.localStorage.getItem(key) ?? "null") as OfflineDraft | null;
        if (parsed?.key) out.set(parsed.key, parsed);
      } catch {
        // Ignore corrupt fallback entries.
      }
    }
  } catch {
    // localStorage unavailable
  }
  for (const [key, record] of memoryDrafts) out.set(key, record);
  return Array.from(out.values());
}

function removeLocalDraft(key: string): void {
  memoryDrafts.delete(key);
  try {
    window.localStorage.removeItem(DRAFT_FALLBACK_PREFIX + key);
  } catch {
    // ignore
  }
}

export async function getDraft(key: string): Promise<OfflineDraft | null> {
  const db = await openDb();
  if (!db) return readLocalDraft(key);
  try {
    const tx = db.transaction(DRAFT_STORE, "readonly");
    const result = await requestResult(tx.objectStore(DRAFT_STORE).get(key) as IDBRequest<OfflineDraft | undefined>);
    return result ?? null;
  } catch {
    return readLocalDraft(key);
  }
}

export async function putDraft(record: OfflineDraft): Promise<void> {
  const db = await openDb();
  if (!db) {
    writeLocalDraft(record);
    return;
  }
  try {
    const tx = db.transaction(DRAFT_STORE, "readwrite");
    tx.objectStore(DRAFT_STORE).put(record);
    await txDone(tx);
    removeLocalDraft(record.key);
  } catch {
    writeLocalDraft(record);
  }
}

export async function deleteDraft(key: string): Promise<void> {
  removeLocalDraft(key);
  const db = await openDb();
  if (!db) return;
  try {
    const tx = db.transaction(DRAFT_STORE, "readwrite");
    tx.objectStore(DRAFT_STORE).delete(key);
    await txDone(tx);
  } catch {
    // ignore
  }
}

export async function listDrafts(): Promise<OfflineDraft[]> {
  const db = await openDb();
  if (!db) return listLocalDrafts();
  try {
    const tx = db.transaction(DRAFT_STORE, "readonly");
    return await requestResult(tx.objectStore(DRAFT_STORE).getAll() as IDBRequest<OfflineDraft[]>);
  } catch {
    return listLocalDrafts();
  }
}

export async function getUpload(id: string): Promise<OfflineUpload | null> {
  const db = await openDb();
  if (!db) return memoryUploads.get(id) ?? null;
  try {
    const tx = db.transaction(UPLOAD_STORE, "readonly");
    const result = await requestResult(tx.objectStore(UPLOAD_STORE).get(id) as IDBRequest<OfflineUpload | undefined>);
    return result ?? null;
  } catch {
    return memoryUploads.get(id) ?? null;
  }
}

export async function putUpload(record: OfflineUpload): Promise<void> {
  const db = await openDb();
  if (!db) throw new Error("Saving photos for later is not available in this browser.");
  try {
    const tx = db.transaction(UPLOAD_STORE, "readwrite");
    tx.objectStore(UPLOAD_STORE).put(record);
    await txDone(tx);
  } catch {
    throw new Error("This photo could not be saved on this device. Please try again.");
  }
}

export async function deleteUpload(id: string): Promise<void> {
  memoryUploads.delete(id);
  const db = await openDb();
  if (!db) return;
  try {
    const tx = db.transaction(UPLOAD_STORE, "readwrite");
    tx.objectStore(UPLOAD_STORE).delete(id);
    await txDone(tx);
  } catch {
    // ignore
  }
}

export async function listUploads(): Promise<OfflineUpload[]> {
  const db = await openDb();
  if (!db) return Array.from(memoryUploads.values());
  try {
    const tx = db.transaction(UPLOAD_STORE, "readonly");
    return await requestResult(tx.objectStore(UPLOAD_STORE).getAll() as IDBRequest<OfflineUpload[]>);
  } catch {
    return Array.from(memoryUploads.values());
  }
}

/** Removes every draft and queued upload stored on this device. */
export async function wipeOfflineData(): Promise<void> {
  memoryDrafts.clear();
  memoryUploads.clear();
  try {
    for (let i = window.localStorage.length - 1; i >= 0; i--) {
      const key = window.localStorage.key(i);
      if (key?.startsWith(DRAFT_FALLBACK_PREFIX)) window.localStorage.removeItem(key);
    }
  } catch {
    // ignore
  }
  const db = dbPromise ? await dbPromise.catch(() => null) : null;
  if (db) {
    try {
      db.close();
    } catch {
      // ignore
    }
  }
  dbPromise = null;
  if (typeof indexedDB === "undefined") return;
  await new Promise<void>((resolve) => {
    try {
      const request = indexedDB.deleteDatabase(PWA_OFFLINE_DB);
      request.onsuccess = () => resolve();
      request.onerror = () => resolve();
      request.onblocked = () => resolve();
    } catch {
      resolve();
    }
  });
}
