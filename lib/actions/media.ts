"use server";

import { createSupabaseAdminClient, createSupabaseServerClient, getAuthUser } from "@/lib/supabase/server";
import { getOwnerProject, isUuid } from "@/lib/projects-server";
import { logActivity } from "@/lib/analytics-server";
import { MEDIA_BUCKET } from "@/lib/media";
import type { RsvpSettings } from "@/lib/types";

export type MediaActionResult = { ok: boolean; error?: string; id?: string };

async function ownedProject(projectId: string) {
  const user = await getAuthUser();
  if (!user) return { error: "Please sign in again." as const };
  if (!isUuid(projectId)) return { error: "Website not found." as const };
  const project = await getOwnerProject(projectId);
  if (!project || project.owner_id !== user.id) return { error: "Website not found." as const };
  return { user, project };
}

async function removeObjects(paths: string[]): Promise<void> {
  const clean = paths.filter(Boolean);
  if (clean.length === 0) return;
  try {
    const admin = createSupabaseAdminClient();
    for (let i = 0; i < clean.length; i += 100) {
      await admin.storage.from(MEDIA_BUCKET).remove(clean.slice(i, i + 100));
    }
  } catch {
    // Storage cleanup is best-effort; the database row is already gone.
  }
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/* ---------------------------------------------------------------------------
   Albums
--------------------------------------------------------------------------- */
export async function saveAlbum(input: {
  projectId: string;
  id?: string;
  name: string;
  description?: string | null;
  visibility?: "public" | "private";
}): Promise<MediaActionResult> {
  const owned = await ownedProject(input.projectId);
  if ("error" in owned) return { ok: false, error: owned.error };
  const name = String(input.name ?? "").trim().slice(0, 80);
  if (!name) return { ok: false, error: "Give the album a name." };
  const description = String(input.description ?? "").trim().slice(0, 400) || null;
  const visibility = input.visibility === "private" ? "private" : "public";

  try {
    const supabase = await createSupabaseServerClient();
    if (input.id) {
      if (!UUID_RE.test(input.id)) return { ok: false, error: "Album not found." };
      const { data: existing } = await supabase
        .from("albums")
        .select("id, project_id")
        .eq("id", input.id)
        .maybeSingle();
      if (!existing || existing.project_id !== input.projectId) return { ok: false, error: "Album not found." };
      const { error } = await supabase
        .from("albums")
        .update({ name, description, visibility })
        .eq("id", input.id)
        .eq("project_id", input.projectId);
      if (error) return { ok: false, error: "The album could not be saved. Please try again." };
      return { ok: true, id: input.id };
    }

    const { data: last } = await supabase
      .from("albums")
      .select("sort_order")
      .eq("project_id", input.projectId)
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle();
    const { data, error } = await supabase
      .from("albums")
      .insert({
        project_id: input.projectId,
        owner_id: owned.user.id,
        name,
        description,
        visibility,
        sort_order: (last?.sort_order ?? 0) + 1,
      })
      .select("id")
      .single();
    if (error || !data) return { ok: false, error: "The album could not be created. Please try again." };
    return { ok: true, id: data.id };
  } catch {
    return { ok: false, error: "The album could not be saved right now. Please try again." };
  }
}

export async function deleteAlbum(input: { projectId: string; albumId: string }): Promise<MediaActionResult> {
  const owned = await ownedProject(input.projectId);
  if ("error" in owned) return { ok: false, error: owned.error };
  if (!UUID_RE.test(input.albumId)) return { ok: false, error: "Album not found." };
  try {
    const supabase = await createSupabaseServerClient();
    const { data: album } = await supabase
      .from("albums")
      .select("id, project_id")
      .eq("id", input.albumId)
      .maybeSingle();
    if (!album || album.project_id !== input.projectId) return { ok: false, error: "Album not found." };

    const { data: media } = await supabase
      .from("media")
      .select("id, storage_path, thumb_path")
      .eq("project_id", input.projectId)
      .eq("album_id", input.albumId);

    const paths = (media ?? []).flatMap((m) => [m.storage_path, m.thumb_path].filter(Boolean) as string[]);
    const { error: mediaError } = await supabase
      .from("media")
      .delete()
      .eq("project_id", input.projectId)
      .eq("album_id", input.albumId);
    if (mediaError) return { ok: false, error: "The album could not be deleted. Please try again." };

    const { error } = await supabase
      .from("albums")
      .delete()
      .eq("id", input.albumId)
      .eq("project_id", input.projectId);
    if (error) return { ok: false, error: "The album could not be deleted. Please try again." };
    await removeObjects(paths);
    return { ok: true, id: input.albumId };
  } catch {
    return { ok: false, error: "The album could not be deleted right now. Please try again." };
  }
}

export async function reorderAlbums(input: { projectId: string; ids: string[] }): Promise<MediaActionResult> {
  const owned = await ownedProject(input.projectId);
  if ("error" in owned) return { ok: false, error: owned.error };
  try {
    const supabase = await createSupabaseServerClient();
    const ids = (input.ids ?? []).filter((id) => UUID_RE.test(id));
    for (let i = 0; i < ids.length; i++) {
      const { error } = await supabase
        .from("albums")
        .update({ sort_order: i })
        .eq("id", ids[i])
        .eq("project_id", input.projectId);
      if (error) return { ok: false, error: "The album order could not be saved." };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "The album order could not be saved right now." };
  }
}

/* ---------------------------------------------------------------------------
   Media
--------------------------------------------------------------------------- */
export async function updateMedia(input: {
  projectId: string;
  mediaId: string;
  caption?: string | null;
  description?: string | null;
  albumId?: string | null;
}): Promise<MediaActionResult> {
  const owned = await ownedProject(input.projectId);
  if ("error" in owned) return { ok: false, error: owned.error };
  if (!UUID_RE.test(input.mediaId)) return { ok: false, error: "Media not found." };
  try {
    const supabase = await createSupabaseServerClient();
    const patch: Record<string, unknown> = {};
    if (input.caption !== undefined) patch.caption = String(input.caption ?? "").trim().slice(0, 240) || null;
    if (input.description !== undefined) {
      patch.description = String(input.description ?? "").trim().slice(0, 600) || null;
    }
    if (input.albumId !== undefined) {
      if (input.albumId === null) {
        patch.album_id = null;
      } else {
        if (!UUID_RE.test(input.albumId)) return { ok: false, error: "Album not found." };
        const { data: album } = await supabase
          .from("albums")
          .select("id, project_id")
          .eq("id", input.albumId)
          .maybeSingle();
        if (!album || album.project_id !== input.projectId) return { ok: false, error: "Album not found." };
        patch.album_id = input.albumId;
      }
    }
    if (Object.keys(patch).length === 0) return { ok: true, id: input.mediaId };
    const { error } = await supabase
      .from("media")
      .update(patch)
      .eq("id", input.mediaId)
      .eq("project_id", input.projectId);
    if (error) return { ok: false, error: "The changes could not be saved. Please try again." };
    return { ok: true, id: input.mediaId };
  } catch {
    return { ok: false, error: "The changes could not be saved right now. Please try again." };
  }
}

export async function setMediaAlbum(input: {
  projectId: string;
  mediaIds: string[];
  albumId: string | null;
}): Promise<MediaActionResult> {
  const owned = await ownedProject(input.projectId);
  if ("error" in owned) return { ok: false, error: owned.error };
  const ids = (input.mediaIds ?? []).filter((id) => UUID_RE.test(id));
  if (ids.length === 0) return { ok: false, error: "Choose at least one item." };
  try {
    const supabase = await createSupabaseServerClient();
    if (input.albumId !== null) {
      if (!UUID_RE.test(input.albumId)) return { ok: false, error: "Album not found." };
      const { data: album } = await supabase
        .from("albums")
        .select("id, project_id")
        .eq("id", input.albumId)
        .maybeSingle();
      if (!album || album.project_id !== input.projectId) return { ok: false, error: "Album not found." };
    }
    const { error } = await supabase
      .from("media")
      .update({ album_id: input.albumId })
      .in("id", ids)
      .eq("project_id", input.projectId);
    if (error) return { ok: false, error: "The items could not be moved. Please try again." };
    return { ok: true };
  } catch {
    return { ok: false, error: "The items could not be moved right now. Please try again." };
  }
}

export async function deleteMedia(input: { projectId: string; mediaId: string }): Promise<MediaActionResult> {
  const owned = await ownedProject(input.projectId);
  if ("error" in owned) return { ok: false, error: owned.error };
  if (!UUID_RE.test(input.mediaId)) return { ok: false, error: "Media not found." };
  try {
    const supabase = await createSupabaseServerClient();
    const { data: row } = await supabase
      .from("media")
      .select("id, project_id, storage_path, thumb_path")
      .eq("id", input.mediaId)
      .maybeSingle();
    if (!row || row.project_id !== input.projectId) return { ok: false, error: "Media not found." };
    const { error } = await supabase.from("media").delete().eq("id", input.mediaId).eq("project_id", input.projectId);
    if (error) return { ok: false, error: "The item could not be deleted. Please try again." };
    await removeObjects([row.storage_path, row.thumb_path].filter(Boolean) as string[]);
    return { ok: true, id: input.mediaId };
  } catch {
    return { ok: false, error: "The item could not be deleted right now. Please try again." };
  }
}

export async function reorderMedia(input: { projectId: string; ids: string[] }): Promise<MediaActionResult> {
  const owned = await ownedProject(input.projectId);
  if ("error" in owned) return { ok: false, error: owned.error };
  try {
    const supabase = await createSupabaseServerClient();
    const ids = (input.ids ?? []).filter((id) => UUID_RE.test(id));
    for (let i = 0; i < ids.length; i++) {
      await supabase
        .from("media")
        .update({ sort_order: i })
        .eq("id", ids[i])
        .eq("project_id", input.projectId);
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "The order could not be saved right now." };
  }
}

export async function reviewGuestMedia(input: {
  projectId: string;
  mediaId: string;
  status: "approved" | "rejected";
}): Promise<MediaActionResult> {
  const owned = await ownedProject(input.projectId);
  if ("error" in owned) return { ok: false, error: owned.error };
  if (!UUID_RE.test(input.mediaId)) return { ok: false, error: "Media not found." };
  const status = input.status === "approved" ? "approved" : "rejected";
  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
      .from("media")
      .update({ status })
      .eq("id", input.mediaId)
      .eq("project_id", input.projectId);
    if (error) return { ok: false, error: "The review could not be saved. Please try again." };
    return { ok: true, id: input.mediaId };
  } catch {
    return { ok: false, error: "The review could not be saved right now. Please try again." };
  }
}

/* ---------------------------------------------------------------------------
   RSVP settings
--------------------------------------------------------------------------- */
export async function saveRsvpSettings(input: {
  projectId: string;
  rsvp: Partial<RsvpSettings>;
}): Promise<MediaActionResult> {
  const owned = await ownedProject(input.projectId);
  if ("error" in owned) return { ok: false, error: owned.error };
  const current = owned.project.settings.rsvp;
  const next: RsvpSettings = {
    enabled: input.rsvp.enabled === undefined ? current.enabled : Boolean(input.rsvp.enabled),
    requireEmail: input.rsvp.requireEmail === undefined ? current.requireEmail : Boolean(input.rsvp.requireEmail),
    allowPlusOnes: input.rsvp.allowPlusOnes === undefined ? current.allowPlusOnes : Boolean(input.rsvp.allowPlusOnes),
    maxGuests: Math.min(20, Math.max(1, Number(input.rsvp.maxGuests ?? current.maxGuests) || 4)),
    closed: input.rsvp.closed === undefined ? current.closed : Boolean(input.rsvp.closed),
  };
  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
      .from("projects")
      .update({ settings: { ...owned.project.settings, rsvp: next } })
      .eq("id", owned.project.id)
      .eq("owner_id", owned.user.id);
    if (error) return { ok: false, error: "RSVP settings could not be saved. Please try again." };
    await logActivity(owned.user.id, "rsvp-updated", `Updated RSVP settings for "${owned.project.title}"`, owned.project.id);
    return { ok: true, id: owned.project.id };
  } catch {
    return { ok: false, error: "RSVP settings could not be saved right now. Please try again." };
  }
}
