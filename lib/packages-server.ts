import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import {
  DEFAULT_PACKAGES,
  sanitiseCurrency,
  type Package,
  type PackageStatus,
} from "@/lib/packages";
import {
  DEFAULT_PLATFORM_SETTINGS,
  SETTINGS_KEY,
  readPlatformSettings,
  type PlatformSettings,
} from "@/lib/platform";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function rowToPackage(row: any): Package {
  return {
    id: String(row.id),
    slug: String(row.slug ?? ""),
    name: String(row.name ?? ""),
    tagline: String(row.tagline ?? ""),
    description: String(row.description ?? ""),
    price_minor: Math.max(0, Math.round(Number(row.price_minor) || 0)),
    currency: sanitiseCurrency(row.currency),
    billing_note: String(row.billing_note ?? "One-time payment"),
    cta_label: String(row.cta_label ?? "Choose plan"),
    features: Array.isArray(row.features) ? row.features.map((f: unknown) => String(f)).filter(Boolean) : [],
    storage_limit_bytes: Math.max(0, Number(row.storage_limit_bytes) || 0),
    hosting_duration_days: Math.max(0, Math.round(Number(row.hosting_duration_days) || 0)),
    max_templates: Math.max(0, Math.round(Number(row.max_templates) || 0)),
    rsvp_enabled: row.rsvp_enabled !== false,
    guest_uploads_enabled: Boolean(row.guest_uploads_enabled),
    gallery_limit: Math.max(0, Math.round(Number(row.gallery_limit) || 0)),
    video_limit: Math.max(0, Math.round(Number(row.video_limit) || 0)),
    custom_domain_enabled: Boolean(row.custom_domain_enabled),
    max_events: Math.max(1, Math.round(Number(row.max_events) || 1)),
    status: (["active", "inactive", "archived"].includes(row.status) ? row.status : "inactive") as PackageStatus,
    featured: Boolean(row.featured),
    sort_order: Number(row.sort_order) || 0,
    created_at: row.created_at ?? undefined,
    updated_at: row.updated_at ?? undefined,
  };
}

/** Every package, including inactive/archived ones. Falls back to defaults without Supabase. */
export async function listPackages(): Promise<Package[]> {
  "use cache";
  cacheTag("packages");
  cacheLife({ stale: 300, revalidate: 60, expire: 3600 });
  try {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("packages")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });
    if (error || !data || data.length === 0) return [...DEFAULT_PACKAGES];
    return data.map(rowToPackage);
  } catch {
    return [...DEFAULT_PACKAGES];
  }
}

/** Packages shown on the public pricing page and checkout (active only). */
export async function listPublicPackages(): Promise<Package[]> {
  const all = await listPackages();
  const active = all.filter((p) => p.status === "active").sort((a, b) => a.sort_order - b.sort_order);
  return active;
}

export async function getPackageBySlug(slug: string): Promise<Package | null> {
  const all = await listPackages();
  return all.find((p) => p.slug === slug) ?? null;
}

export async function getPlatformSettings(): Promise<PlatformSettings> {
  "use cache";
  cacheTag("platform");
  cacheLife({ stale: 300, revalidate: 60, expire: 3600 });
  try {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin.from("platform_settings").select("value").eq("key", SETTINGS_KEY).maybeSingle();
    if (error || !data) return { ...DEFAULT_PLATFORM_SETTINGS };
    return readPlatformSettings(data.value);
  } catch {
    return { ...DEFAULT_PLATFORM_SETTINGS };
  }
}

export async function savePlatformSettings(settings: PlatformSettings): Promise<{ ok: boolean; error?: string }> {
  try {
    const admin = createSupabaseAdminClient();
    const { error } = await admin
      .from("platform_settings")
      .upsert({ key: SETTINGS_KEY, value: settings }, { onConflict: "key" });
    if (error) return { ok: false, error: "Platform settings could not be saved. Please try again." };
    return { ok: true };
  } catch {
    return { ok: false, error: "Platform settings could not be saved right now." };
  }
}

export type StorageUsage = { usedBytes: number; imageBytes: number; videoBytes: number; otherBytes: number; fileCount: number };

function toBytes(value: unknown): number {
  const num = Number(value);
  return Number.isFinite(num) && num > 0 ? Math.round(num) : 0;
}

/**
 * Actual storage consumption for an account: every object under the owner's
 * folder in the private `media` bucket (gallery media, thumbnails, covers,
 * event photos, avatars and guest uploads), totalled by Supabase Storage.
 * Falls back to the `media` table sum if the storage function is unavailable.
 */
export async function getStorageUsage(userId: string): Promise<StorageUsage> {
  if (!userId) return { usedBytes: 0, imageBytes: 0, videoBytes: 0, otherBytes: 0, fileCount: 0 };
  try {
    const admin = createSupabaseAdminClient();
    try {
      const { data, error } = await admin.rpc("storage_usage_for_owner", { p_owner: userId });
      const row = (Array.isArray(data) ? data[0] : data) as Record<string, unknown> | null | undefined;
      if (!error && row) {
        const imageBytes = toBytes(row.image_bytes);
        const videoBytes = toBytes(row.video_bytes);
        const otherBytes = toBytes(row.other_bytes);
        return {
          usedBytes: toBytes(row.used_bytes) || imageBytes + videoBytes + otherBytes,
          imageBytes,
          videoBytes,
          otherBytes,
          fileCount: toBytes(row.file_count),
        };
      }
    } catch {
      // Fall through to the media table.
    }
    const { data } = await admin.from("media").select("size_bytes, kind").eq("owner_id", userId);
    let imageBytes = 0;
    let videoBytes = 0;
    let fileCount = 0;
    for (const row of data ?? []) {
      const size = Math.max(0, Number(row.size_bytes) || 0);
      if (row.kind === "video") videoBytes += size;
      else imageBytes += size;
      fileCount += 1;
    }
    return { usedBytes: imageBytes + videoBytes, imageBytes, videoBytes, otherBytes: 0, fileCount };
  } catch {
    return { usedBytes: 0, imageBytes: 0, videoBytes: 0, otherBytes: 0, fileCount: 0 };
  }
}
