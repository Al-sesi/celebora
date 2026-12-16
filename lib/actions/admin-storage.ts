"use server";

import { auditAs, requireAdmin } from "@/lib/admin";
import { MEDIA_BUCKET } from "@/lib/media";
import { isUuid } from "@/lib/projects-server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export type AdminActionResult = { ok: true } | { ok: false; error: string };

export async function moderateMedia(input: {
  mediaId: string;
  action: "approved" | "rejected" | "delete";
}): Promise<AdminActionResult> {
  const guard = await requireAdmin("storage.manage");
  if (!guard.ok) return { ok: false, error: guard.error };
  const session = guard.session;
  const mediaId = String(input.mediaId ?? "");
  const action = input.action === "approved" || input.action === "rejected" || input.action === "delete" ? input.action : "";
  if (!isUuid(mediaId) || !action) return { ok: false, error: "Media item not found." };

  try {
    const admin = createSupabaseAdminClient();
    const { data: row } = await admin
      .from("media")
      .select("id, project_id, owner_id, storage_path, thumb_path, source, status, contributor_name")
      .eq("id", mediaId)
      .maybeSingle();
    if (!row) return { ok: false, error: "Media item not found." };

    if (action === "delete") {
      const { error } = await admin.from("media").delete().eq("id", mediaId);
      if (error) return { ok: false, error: "The item could not be deleted. Please try again." };
      const paths = [row.storage_path, row.thumb_path].filter((p): p is string => typeof p === "string" && p.length > 0);
      if (paths.length > 0) {
        try {
          await admin.storage.from(MEDIA_BUCKET).remove(paths);
        } catch {
          // The database row is already gone; object cleanup is best-effort.
        }
      }
      await auditAs(session, "media.deleted", "media", mediaId, {
        project_id: row.project_id ?? null,
        owner_id: row.owner_id ?? null,
        source: row.source ?? null,
      });
      return { ok: true };
    }

    if (row.source !== "guest") {
      return { ok: false, error: "Only guest contributions can be approved or rejected here." };
    }
    const { error } = await admin.from("media").update({ status: action }).eq("id", mediaId);
    if (error) return { ok: false, error: "The review could not be saved. Please try again." };
    await auditAs(session, action === "approved" ? "media.approved" : "media.rejected", "media", mediaId, {
      project_id: row.project_id ?? null,
      contributor_name: row.contributor_name ?? null,
      previous_status: row.status ?? null,
    });
    return { ok: true };
  } catch {
    return { ok: false, error: "The review could not be saved right now." };
  }
}
