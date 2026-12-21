import "server-only";

import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { normaliseContent, occasionLabel } from "@/lib/occasions";
import { defaultSettingsFor, getTemplate } from "@/lib/templates";
import { isCelebrationOver } from "@/lib/countdown-schedule";
import { MEDIA_BUCKET, isExternalUrl } from "@/lib/media";
import type {
  Album,
  AlbumWithMedia,
  AnalyticsEvent,
  MediaItem,
  MediaWithUrls,
  OccasionCategorySlug,
  Project,
  ProjectEvent,
  Rsvp,
  SiteSettings,
  SiteRenderData,
} from "@/lib/types";

const SIGNED_URL_TTL = 60 * 60 * 2;

export function normaliseSettings(input: unknown, categorySlug: string, templateSlug: string): SiteSettings {
  const base = defaultSettingsFor(categorySlug, templateSlug);
  if (!input || typeof input !== "object") return base;
  const raw = input as Partial<SiteSettings>;
  const colors = raw.colors && typeof raw.colors === "object" ? { ...base.colors, ...raw.colors } : base.colors;
  const rsvp = raw.rsvp && typeof raw.rsvp === "object" ? { ...base.rsvp, ...raw.rsvp } : base.rsvp;
  const privacy = raw.privacy && typeof raw.privacy === "object" ? { ...base.privacy, ...raw.privacy } : base.privacy;
  const sectionOrder =
    Array.isArray(raw.sectionOrder) && raw.sectionOrder.every((item) => typeof item === "string")
      ? raw.sectionOrder
      : base.sectionOrder;
  const hiddenSections = Array.isArray(raw.hiddenSections) ? raw.hiddenSections.filter((v): v is string => typeof v === "string") : [];
  const sectionTitles: Record<string, string> = {};
  if (raw.sectionTitles && typeof raw.sectionTitles === "object") {
    for (const [key, value] of Object.entries(raw.sectionTitles)) {
      if (typeof value === "string") sectionTitles[key] = value;
    }
  }
  const customSections = Array.isArray(raw.customSections)
    ? raw.customSections
        .filter((s): s is { id: string; title: string; body: string } => Boolean(s && typeof s === "object" && typeof s.id === "string"))
        .map((s) => ({ id: s.id, title: String(s.title ?? ""), body: String(s.body ?? "") }))
    : [];
  return {
    fontPair: typeof raw.fontPair === "string" && raw.fontPair ? raw.fontPair : base.fontPair,
    colors,
    backgroundImage: typeof raw.backgroundImage === "string" ? raw.backgroundImage : "",
    sectionOrder,
    hiddenSections,
    sectionTitles,
    customSections,
    rsvp: {
      enabled: rsvp.enabled !== false,
      requireEmail: rsvp.requireEmail !== false,
      allowPlusOnes: Boolean(rsvp.allowPlusOnes),
      maxGuests: Math.min(20, Math.max(1, Number(rsvp.maxGuests) || 4)),
      closed: Boolean(rsvp.closed),
    },
    privacy: {
      siteAccess: privacy.siteAccess === "password" ? "password" : "public",
      sitePasswordHash: typeof privacy.sitePasswordHash === "string" ? privacy.sitePasswordHash : undefined,
      galleryAccess: privacy.galleryAccess === "private" ? "private" : "public",
      galleryPasswordHash: typeof privacy.galleryPasswordHash === "string" ? privacy.galleryPasswordHash : undefined,
      downloadsEnabled: privacy.downloadsEnabled !== false,
      guestUploadsEnabled: Boolean(privacy.guestUploadsEnabled),
      searchIndexing: privacy.searchIndexing !== false,
    },
  };
}

function normalisePublishState(row: Record<string, unknown>): string {
  if (row.status === "published") return "published";
  if (row.published_at) return "unpublished";
  const value = typeof row.publish_state === "string" ? row.publish_state : "";
  if (value === "awaiting_payment" || value === "paid" || value === "unpublished" || value === "draft") return value;
  return "draft";
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function rowToProject(row: any): Project {
  const categorySlug = String(row.occasion_category ?? "other") as OccasionCategorySlug;
  const templateSlug = row.template_slug ?? "aurelia";
  // The search-indexing preference lives in its own column so the sitemap and
  // admin can read it cheaply; inject it so normalised settings always match.
  const rawSettings = row.settings && typeof row.settings === "object" ? (row.settings as Record<string, unknown>) : {};
  const rawPrivacy = rawSettings.privacy && typeof rawSettings.privacy === "object" ? (rawSettings.privacy as Record<string, unknown>) : {};
  return {
    id: row.id,
    owner_id: row.owner_id,
    title: row.title ?? "",
    slug: row.slug ?? null,
    occasion_category: categorySlug,
    occasion_slug: row.occasion_slug ?? "",
    custom_occasion: row.custom_occasion ?? null,
    template_slug: templateSlug,
    status: row.status === "published" ? "published" : "draft",
    publish_state: normalisePublishState(row),
    expires_at: row.expires_at ?? null,
    publish_requested_at: row.publish_requested_at ?? null,
    content: normaliseContent(row.content),
    settings: normaliseSettings(
      { ...rawSettings, privacy: { ...rawPrivacy, searchIndexing: row.search_indexing !== false } },
      categorySlug,
      templateSlug,
    ),
    published_at: row.published_at ?? null,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export function projectOccasionName(project: Pick<Project, "occasion_category" | "occasion_slug" | "custom_occasion">): string {
  return occasionLabel(project.occasion_category, project.occasion_slug, project.custom_occasion);
}

export async function getPublishedProjectBySlug(slug: string): Promise<Project | null> {
  try {
    const admin = createSupabaseAdminClient();
    const { data } = await admin.from("projects").select("*").eq("slug", slug).eq("status", "published").maybeSingle();
    return data ? rowToProject(data) : null;
  } catch {
    return null;
  }
}

export async function listProjectEvents(projectId: string): Promise<ProjectEvent[]> {
  try {
    const admin = createSupabaseAdminClient();
    const { data } = await admin
      .from("project_events")
      .select("*")
      .eq("project_id", projectId)
      .order("event_date", { ascending: true, nullsFirst: false })
      .order("start_time", { ascending: true, nullsFirst: true })
      .order("sort_order", { ascending: true });
    return (data ?? []) as ProjectEvent[];
  } catch {
    return [];
  }
}

export async function signStoragePaths(paths: string[]): Promise<Record<string, string>> {
  const unique = Array.from(new Set(paths.filter((p) => p && !isExternalUrl(p) && !p.startsWith("/"))));
  if (unique.length === 0) return {};
  try {
    const admin = createSupabaseAdminClient();
    const map: Record<string, string> = {};
    for (let i = 0; i < unique.length; i += 50) {
      const batch = unique.slice(i, i + 50);
      const { data } = await admin.storage.from(MEDIA_BUCKET).createSignedUrls(batch, SIGNED_URL_TTL);
      for (const entry of data ?? []) {
        if (entry.path && entry.signedUrl) map[entry.path] = entry.signedUrl;
      }
    }
    return map;
  } catch {
    return {};
  }
}

export async function listAlbumsWithMedia(
  projectId: string,
  opts: { includeHiddenAlbums: boolean; includePending?: boolean; includeEmpty?: boolean },
): Promise<{ albums: AlbumWithMedia[]; mediaUrls: Record<string, string> }> {
  try {
    const admin = createSupabaseAdminClient();
    const [albumsRes, mediaRes] = await Promise.all([
      admin.from("albums").select("*").eq("project_id", projectId).order("sort_order", { ascending: true }).order("created_at", { ascending: true }),
      admin
        .from("media")
        .select("*")
        .eq("project_id", projectId)
        .in("status", opts.includePending ? ["approved", "pending"] : ["approved"])
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
    ]);
    const allAlbums = (albumsRes.data ?? []) as Album[];
    const albums = opts.includeHiddenAlbums ? allAlbums : allAlbums.filter((a) => a.visibility === "public");
    const media = (mediaRes.data ?? []) as MediaItem[];

    const paths: string[] = [];
    for (const m of media) {
      if (!isExternalUrl(m.storage_path)) paths.push(m.storage_path);
      if (m.thumb_path && !isExternalUrl(m.thumb_path)) paths.push(m.thumb_path);
    }
    const mediaUrls = await signStoragePaths(paths);

    const withUrls: MediaWithUrls[] = media.map((m) => ({
      ...m,
      url: isExternalUrl(m.storage_path) ? m.storage_path : mediaUrls[m.storage_path] ?? "",
      thumbUrl: m.thumb_path
        ? isExternalUrl(m.thumb_path)
          ? m.thumb_path
          : mediaUrls[m.thumb_path] ?? mediaUrls[m.storage_path] ?? ""
        : isExternalUrl(m.storage_path)
          ? m.storage_path
          : mediaUrls[m.storage_path] ?? "",
    }));

    const grouped: AlbumWithMedia[] = albums.map((album) => ({
      ...album,
      media: withUrls.filter((m) => m.album_id === album.id),
    }));
    const unassigned = withUrls.filter((m) => !m.album_id || !albums.some((a) => a.id === m.album_id));
    if (unassigned.length > 0) {
      grouped.push({
        id: "unassigned",
        project_id: projectId,
        owner_id: unassigned[0].owner_id,
        name: "Gallery",
        description: null,
        visibility: "public",
        sort_order: 9999,
        media: unassigned,
      });
    }
    return { albums: grouped.filter((a) => a.media.length > 0 || opts.includeEmpty), mediaUrls };
  } catch {
    return { albums: [], mediaUrls: {} };
  }
}

export async function buildRenderData(
  project: Project,
  opts: { galleryUnlocked: boolean; mode: "preview" | "live" },
): Promise<SiteRenderData> {
  const [events, gallery] = await Promise.all([
    listProjectEvents(project.id),
    opts.galleryUnlocked
      ? listAlbumsWithMedia(project.id, { includeHiddenAlbums: project.settings.privacy.galleryAccess === "private" })
      : Promise.resolve({ albums: [] as AlbumWithMedia[], mediaUrls: {} as Record<string, string> }),
  ]);

  const extraPaths = [
    project.content.heroImage,
    project.settings.backgroundImage,
    ...events.map((e) => e.image_url ?? ""),
  ].filter((p): p is string => Boolean(p) && !isExternalUrl(p));
  const extraUrls = extraPaths.length > 0 ? await signStoragePaths(extraPaths) : {};

  return {
    content: project.content,
    settings: project.settings,
    events,
    albums: gallery.albums,
    mediaUrls: { ...gallery.mediaUrls, ...extraUrls },
    slug: project.slug ?? undefined,
    occasionName: projectOccasionName(project),
    categorySlug: project.occasion_category,
    isPastEvent: isCelebrationOver(project.content.date, events),
    galleryUnlocked: opts.galleryUnlocked,
    mode: opts.mode,
  };
}

export async function listProjectRsvps(projectId: string): Promise<Rsvp[]> {
  try {
    const admin = createSupabaseAdminClient();
    const { data } = await admin.from("rsvps").select("*").eq("project_id", projectId).order("created_at", { ascending: false });
    return (data ?? []) as Rsvp[];
  } catch {
    return [];
  }
}

export async function listProjectAnalytics(projectId: string): Promise<AnalyticsEvent[]> {
  try {
    const admin = createSupabaseAdminClient();
    const { data } = await admin
      .from("analytics_events")
      .select("*")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false })
      .limit(5000);
    return (data ?? []) as AnalyticsEvent[];
  } catch {
    return [];
  }
}

export function templateOf(project: Project) {
  return getTemplate(project.template_slug);
}

/** Strips secrets so project settings are safe to hand to client components. */
export function sanitiseSettingsForClient(settings: SiteSettings): SiteSettings {
  return {
    ...settings,
    privacy: {
      ...settings.privacy,
      sitePasswordHash: settings.privacy.siteAccess === "password" ? "set" : undefined,
      galleryPasswordHash: settings.privacy.galleryAccess === "private" ? "set" : undefined,
    },
  };
}
