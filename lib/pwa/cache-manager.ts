"use client";

import {
  PWA_CORE_CACHE,
  PWA_CACHE_PREFIX,
  PWA_IMAGE_CACHE,
  PWA_MEDIA_CACHE,
  PWA_PAGES_CACHE,
  PWA_PRIVATE_CACHE,
  PWA_STATIC_CACHE,
} from "@/lib/pwa/policy";

export type OfflineCacheEntry = { name: string; label: string; count: number };

export type OfflineCacheSummary = {
  entries: OfflineCacheEntry[];
  totalEntries: number;
  usageBytes: number | null;
  quotaBytes: number | null;
};

const LABELS: Record<string, string> = {
  [PWA_CORE_CACHE]: "Offline shell & icons",
  [PWA_STATIC_CACHE]: "Scripts, styles & fonts",
  [PWA_IMAGE_CACHE]: "Images & illustrations",
  [PWA_MEDIA_CACHE]: "Celebration photos & media",
  [PWA_PAGES_CACHE]: "Saved public pages",
  [PWA_PRIVATE_CACHE]: "Saved dashboard pages",
};

export async function getOfflineCacheSummary(): Promise<OfflineCacheSummary> {
  if (typeof window === "undefined" || !("caches" in window)) {
    return { entries: [], totalEntries: 0, usageBytes: null, quotaBytes: null };
  }
  const entries: OfflineCacheEntry[] = [];
  let totalEntries = 0;
  try {
    for (const name of await window.caches.keys()) {
      if (!name.startsWith(PWA_CACHE_PREFIX)) continue;
      const cache = await window.caches.open(name);
      const keys = await cache.keys();
      entries.push({ name, label: LABELS[name] ?? "Cached content", count: keys.length });
      totalEntries += keys.length;
    }
  } catch {
    // Cache Storage can be unavailable (e.g. some private browsing modes).
  }
  let usageBytes: number | null = null;
  let quotaBytes: number | null = null;
  try {
    if (navigator.storage?.estimate) {
      const estimate = await navigator.storage.estimate();
      usageBytes = typeof estimate.usage === "number" ? estimate.usage : null;
      quotaBytes = typeof estimate.quota === "number" ? estimate.quota : null;
    }
  } catch {
    // ignore
  }
  return { entries, totalEntries, usageBytes, quotaBytes };
}

/** Removes cached pages, images and media — keeps the offline shell & app assets. */
export async function clearCachedContent(): Promise<void> {
  if (typeof window === "undefined" || !("caches" in window)) return;
  try {
    for (const name of await window.caches.keys()) {
      if (name.startsWith(PWA_CACHE_PREFIX) && name !== PWA_CORE_CACHE) {
        await window.caches.delete(name);
      }
    }
  } catch {
    // ignore
  }
  try {
    navigator.serviceWorker?.controller?.postMessage({ type: "CLEAR_CACHED_CONTENT" });
  } catch {
    // ignore
  }
}

export function formatStorageSize(bytes: number | null): string {
  if (bytes === null) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}
