import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import manifest from "@/app/manifest";
import {
  BACK_ONLINE_TEXT,
  OFFLINE_BANNER_TEXT,
  OFFLINE_DASHBOARD_TEXT,
  SYNC_STATUS_LABELS,
  UPLOAD_STATUS_LABELS,
  isAdminPath,
  isApiPath,
  isAuthPath,
  isCacheablePrivatePath,
  isCacheablePublicPath,
  isCelebrationSitePath,
  isConflictRevision,
  isGuestActionPath,
  isPrivatePath,
  isValidClientId,
  normalisePath,
  parseTimestamp,
  uploadFingerprint,
} from "@/lib/pwa/policy";
import {
  draftKey,
  failureDraftStatus,
  makeClientId,
  newerRevision,
  snapshotsEqual,
  syncStatusLabel,
  type DraftSnapshot,
} from "@/lib/pwa/offline-core";

const ROOT = process.cwd();

describe("PWA manifest", () => {
  const m = manifest();

  it("declares an installable standalone app identity", () => {
    expect(m.name).toBe("Celebora — Celebration Websites");
    expect(m.short_name).toBe("Celebora");
    expect(m.display).toBe("standalone");
    expect(m.start_url).toBe("/");
    expect(m.scope).toBe("/");
    expect(m.theme_color).toBe("#17140f");
    expect(m.background_color).toBe("#fbf8f3");
  });

  it("includes 192, 512 and maskable icons that exist on disk", () => {
    const icons = m.icons ?? [];
    const sizes = icons.map((icon) => `${icon.sizes}:${icon.purpose ?? "any"}`);
    expect(sizes).toContain("192x192:any");
    expect(sizes).toContain("512x512:any");
    expect(sizes).toContain("512x512:maskable");
    for (const icon of icons) {
      if (!icon.src) continue;
      expect(existsSync(join(ROOT, "public", icon.src.replace(/^\//, "")))).toBe(true);
    }
  });

  it("ships the offline page, splash images and apple touch icon", () => {
    expect(existsSync(join(ROOT, "public", "offline.html"))).toBe(true);
    expect(existsSync(join(ROOT, "public", "icons", "apple-touch-icon.png"))).toBe(true);
    expect(existsSync(join(ROOT, "public", "splash", "iphone-1290x2796.png"))).toBe(true);
    expect(existsSync(join(ROOT, "public", "splash", "ipad-2048x2732.png"))).toBe(true);
  });
});

describe("PWA policy paths", () => {
  it("normalises paths", () => {
    expect(normalisePath("/w/amara/")).toBe("/w/amara");
    expect(normalisePath("dashboard?x=1")).toBe("/dashboard");
    expect(normalisePath("/")).toBe("/");
  });

  it("separates public, private, auth, admin and guest action paths", () => {
    expect(isPrivatePath("/dashboard/websites/1")).toBe(true);
    expect(isPrivatePath("/create/abc")).toBe(true);
    expect(isPrivatePath("/admin/users")).toBe(true);
    expect(isPrivatePath("/w/amara")).toBe(false);
    expect(isPrivatePath("/templates")).toBe(false);

    expect(isApiPath("/api/offline/sync")).toBe(true);
    expect(isAdminPath("/admin")).toBe(true);
    expect(isAdminPath("/admin/packages")).toBe(true);
    expect(isAdminPath("/administrator")).toBe(false);
    expect(isAuthPath("/login")).toBe(true);
    expect(isAuthPath("/forgot-password")).toBe(true);
    expect(isAuthPath("/w/amara")).toBe(false);

    expect(isCelebrationSitePath("/w/amara")).toBe(true);
    expect(isCelebrationSitePath("/w/amara/gallery")).toBe(false);
    expect(isGuestActionPath("/w/amara/upload")).toBe(true);
    expect(isGuestActionPath("/w/amara/report")).toBe(true);
    expect(isGuestActionPath("/w/amara")).toBe(false);
  });

  it("never caches API, auth, payment or guest action pages as public content", () => {
    expect(isCacheablePublicPath("/w/amara")).toBe(true);
    expect(isCacheablePublicPath("/templates")).toBe(true);
    expect(isCacheablePublicPath("/")).toBe(true);
    expect(isCacheablePublicPath("/api/offline/sync")).toBe(false);
    expect(isCacheablePublicPath("/login")).toBe(false);
    expect(isCacheablePublicPath("/payment/callback")).toBe(false);
    expect(isCacheablePublicPath("/admin/users")).toBe(false);
    expect(isCacheablePublicPath("/w/amara/upload")).toBe(false);
    expect(isCacheablePublicPath("/dashboard")).toBe(false);
    expect(isCacheablePublicPath("/sw.js")).toBe(false);
  });

  it("only keeps dashboard and create shells as private cached pages", () => {
    expect(isCacheablePrivatePath("/dashboard")).toBe(true);
    expect(isCacheablePrivatePath("/dashboard/websites/1")).toBe(true);
    expect(isCacheablePrivatePath("/create/abc")).toBe(true);
    expect(isCacheablePrivatePath("/admin/users")).toBe(false);
    expect(isCacheablePrivatePath("/w/amara")).toBe(false);
  });
});

describe("PWA sync rules and copy", () => {
  it("uses the required status labels", () => {
    expect(SYNC_STATUS_LABELS).toEqual({
      local: "Saved on this device",
      waiting: "Waiting to sync",
      syncing: "Syncing…",
      synced: "Synced",
      failed: "Sync failed",
      conflict: "Sync conflict",
    });
    expect(UPLOAD_STATUS_LABELS.synced).toBe("Synced");
    expect(syncStatusLabel("waiting")).toBe("Waiting to sync");
  });

  it("uses friendly offline and reconnection messages", () => {
    expect(OFFLINE_BANNER_TEXT).toBe("You're offline. You can still explore your saved Celebora content.");
    expect(OFFLINE_DASHBOARD_TEXT).toBe("You're offline. Showing saved content — live data is unavailable.");
    expect(BACK_ONLINE_TEXT).toBe("Back online — refreshing live content.");
  });

  it("detects revision conflicts only when the server is newer", () => {
    const base = "2026-12-20T10:00:00.000Z";
    expect(isConflictRevision(base, "2026-12-20T10:00:01.000Z")).toBe(true);
    expect(isConflictRevision(base, base)).toBe(false);
    expect(isConflictRevision(base, "2026-12-20T09:59:59.000Z")).toBe(false);
    expect(isConflictRevision(base, null)).toBe(false);
    expect(isConflictRevision(null, base)).toBe(false);
    expect(parseTimestamp("not-a-date")).toBeNull();
  });

  it("validates idempotency client ids", () => {
    expect(isValidClientId("3f1c2a9e-8b7d-4c6e-9f10-123456789abc")).toBe(true);
    expect(isValidClientId("not-a-uuid")).toBe(false);
    expect(isValidClientId(123)).toBe(false);
  });

  it("fingerprints uploads for duplicate detection", () => {
    const fingerprint = uploadFingerprint({ fileName: "photo.jpg", size: 1200, lastModified: 99, albumId: "a1" });
    expect(fingerprint).toBe("a1|photo.jpg|1200|99");
    expect(uploadFingerprint({ fileName: "photo.jpg", size: 1200, lastModified: 99, albumId: null })).toBe(
      "none|photo.jpg|1200|99",
    );
  });
});

describe("offline draft core", () => {
  it("builds per-owner draft keys", () => {
    expect(draftKey("user-1", "proj-9")).toBe("user-1:proj-9");
  });

  it("compares snapshots independent of object identity", () => {
    const snapshot: DraftSnapshot = {
      title: "Amara & Tunde",
      content: { title: "Amara & Tunde", date: "2026-12-30" } as DraftSnapshot["content"],
    };
    const clone = JSON.parse(JSON.stringify(snapshot)) as DraftSnapshot;
    expect(snapshotsEqual(snapshot, clone)).toBe(true);
    expect(snapshotsEqual(snapshot, { ...clone, title: "Other" })).toBe(false);
  });

  it("keeps the newest known server revision", () => {
    expect(newerRevision(null, "2026-12-20T10:00:00.000Z")).toBe("2026-12-20T10:00:00.000Z");
    expect(newerRevision("2026-12-20T10:00:00.000Z", null)).toBe("2026-12-20T10:00:00.000Z");
    expect(newerRevision("2026-12-20T10:00:00.000Z", "2026-12-20T11:00:00.000Z")).toBe("2026-12-20T11:00:00.000Z");
    expect(newerRevision("2026-12-20T12:00:00.000Z", "2026-12-20T11:00:00.000Z")).toBe("2026-12-20T12:00:00.000Z");
  });

  it("maps sync failures to honest draft statuses", () => {
    expect(failureDraftStatus("offline")).toBe("waiting");
    expect(failureDraftStatus("conflict")).toBe("conflict");
    expect(failureDraftStatus("network")).toBe("failed");
    expect(failureDraftStatus("auth")).toBe("failed");
    expect(failureDraftStatus("validation")).toBe("failed");
  });

  it("generates unique UUID client ids", () => {
    const a = makeClientId();
    const b = makeClientId();
    expect(a).not.toBe(b);
    expect(isValidClientId(a)).toBe(true);
    expect(isValidClientId(b)).toBe(true);
  });
});

describe("service worker and offline page", () => {
  const sw = readFileSync(join(ROOT, "public", "sw.js"), "utf8");
  const offline = readFileSync(join(ROOT, "public", "offline.html"), "utf8");

  it("precaches the offline page and install icons", () => {
    expect(sw).toContain("/offline.html");
    expect(sw).toContain("/icons/icon-192.png");
    expect(sw).toContain("/icons/maskable-512.png");
  });

  it("never stores no-store private pages and skips auth/api requests", () => {
    expect(sw).toContain("X-Celebora-Cache");
    expect(sw).toContain("no-store");
    expect(sw).toContain('"/api/"');
    expect(sw).toContain("request.headers.has(\"authorization\")");
  });

  it("supports safe updates and private cache clearing", () => {
    expect(sw).toContain("SKIP_WAITING");
    expect(sw).toContain("CLEAR_PRIVATE_DATA");
    expect(sw).toContain("CLEAR_CACHED_CONTENT");
    expect(sw).toContain("WARM_CACHE");
    expect(sw.match(/self\.skipWaiting\(\)/g)?.length).toBe(1);
  });

  it("shows the offline message and cached page shortcuts", () => {
    expect(offline).toContain("You're offline.");
    expect(offline).toContain("You can still explore your saved Celebora content.");
    expect(offline).toContain("celebora-pages-v1");
    expect(offline).toContain("celebora-private-v1");
  });
});
