import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { logAdminAudit } from "@/lib/admin";
import { sendEmail } from "@/lib/email";
import {
  draftReminderEmailKey,
  draftReminderMarkerColumn,
  draftReminderStage,
} from "@/lib/drafts";
import { MEDIA_BUCKET } from "@/lib/media";
import { isSupabaseAdminConfigured } from "@/lib/supabase/env";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const REMINDER_HORIZON_MS = 4 * DAY_MS;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type DueDraft = {
  id: string;
  owner_id: string;
  title: string | null;
  template_slug: string | null;
  status: string | null;
  published_at: string | null;
  expires_at: string | null;
  created_at: string | null;
  draft_reminder_3d_sent_at: string | null;
  draft_reminder_24h_sent_at: string | null;
};

type AdminClient = ReturnType<typeof createSupabaseAdminClient>;

function authorized(request: NextRequest, secret: string): boolean {
  const provided = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  if (provided.length !== expected.length) return false;
  return timingSafeEqual(provided, expected);
}

function isFolder(entry: { id?: string | null; metadata?: unknown }): boolean {
  return entry.id === null || entry.id === undefined || entry.metadata === null || entry.metadata === undefined;
}

/** Recursively deletes every file under a storage prefix. Reports failures instead of hiding them. */
async function removePrefix(admin: AdminClient, prefix: string): Promise<{ files: number; bytes: number; error?: string }> {
  const bucket = admin.storage.from(MEDIA_BUCKET);
  let files = 0;
  let bytes = 0;

  async function walk(dir: string): Promise<string | undefined> {
    const { data: entries, error } = await bucket.list(dir, { limit: 1000 });
    if (error) return error.message || "list failed";
    for (const entry of entries ?? []) {
      const path = `${dir}/${entry.name}`;
      if (isFolder(entry)) {
        const nested = await walk(path);
        if (nested) return nested;
      } else {
        const size = Number((entry.metadata as { size?: number } | null)?.size ?? 0);
        const { error: removeError } = await bucket.remove([path]);
        if (removeError) return removeError.message || "remove failed";
        files += 1;
        if (Number.isFinite(size) && size > 0) bytes += size;
      }
    }
    return undefined;
  }

  const error = await walk(prefix);
  return error ? { files, bytes, error } : { files, bytes };
}

async function ownerContact(admin: AdminClient, ownerId: string): Promise<{ email: string; name: string }> {
  let email = "";
  let name = "there";
  try {
    const { data: authUser } = await admin.auth.admin.getUserById(ownerId);
    email = authUser?.user?.email ?? "";
  } catch {
    email = "";
  }
  try {
    const { data: profile } = await admin.from("profiles").select("full_name").eq("id", ownerId).maybeSingle();
    if (profile?.full_name) name = String(profile.full_name);
  } catch {
    // default greeting
  }
  return { email, name };
}

/**
 * Daily cron target: sends 3-day and 24-hour expiry reminders, permanently deletes
 * drafts past their 14-day deadline together with their stored files, and sweeps
 * storage folders that no longer belong to any project. Safe to run repeatedly.
 * Protected by `Authorization: Bearer ${CRON_SECRET}`.
 */
export async function GET(request: NextRequest) {
  const secret = (process.env.CRON_SECRET ?? "").trim();
  if (!secret) {
    return NextResponse.json({ ok: false, error: "CRON_SECRET is not configured." }, { status: 503 });
  }
  if (!authorized(request, secret)) {
    return NextResponse.json({ ok: false, error: "Unauthorized." }, { status: 401 });
  }
  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json({ ok: false, error: "Supabase is not configured." }, { status: 503 });
  }

  const nowMs = Date.now();
  const remoteNow = new Date(nowMs).toISOString();
  const horizon = new Date(nowMs + REMINDER_HORIZON_MS).toISOString();

  try {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("projects")
      .select(
        "id, owner_id, title, template_slug, status, published_at, expires_at, created_at, draft_reminder_3d_sent_at, draft_reminder_24h_sent_at",
      )
      .neq("status", "published")
      .is("published_at", null)
      .not("expires_at", "is", null)
      .lte("expires_at", horizon)
      .order("expires_at", { ascending: true })
      .limit(500);
    if (error) {
      return NextResponse.json({ ok: false, error: "Drafts could not be read." }, { status: 500 });
    }

    const rows = (data ?? []) as DueDraft[];
    let reminders3d = 0;
    let reminders24h = 0;
    let expired = 0;
    let deletedFiles = 0;
    let deletedBytes = 0;
    let skipped = 0;
    let failed = 0;

    for (const row of rows) {
      if (!row.expires_at || !row.owner_id) continue;
      const expiresMs = new Date(row.expires_at).getTime();
      if (!Number.isFinite(expiresMs)) continue;

      if (expiresMs <= nowMs) {
        // Re-read right before deleting so a website that just went live is never touched.
        const { data: fresh } = await admin
          .from("projects")
          .select("id, owner_id, status, published_at, expires_at")
          .eq("id", row.id)
          .maybeSingle();
        if (
          !fresh ||
          fresh.owner_id !== row.owner_id ||
          fresh.status === "published" ||
          fresh.published_at ||
          !fresh.expires_at ||
          new Date(fresh.expires_at).getTime() > nowMs
        ) {
          skipped += 1;
          continue;
        }

        const own = await removePrefix(admin, `${row.owner_id}/${row.id}`);
        const guest = await removePrefix(admin, `${row.owner_id}/guest/${row.id}`);
        const errors = [own.error, guest.error].filter((value): value is string => Boolean(value));
        const contact = await ownerContact(admin, row.owner_id);

        if (errors.length > 0) {
          failed += 1;
          await logAdminAudit({
            actorId: row.owner_id,
            actorEmail: contact.email,
            actorRole: "system",
            action: "draft.expiry_cleanup_failed",
            targetType: "project",
            targetId: row.id,
            detail: {
              title: row.title,
              template_slug: row.template_slug,
              expires_at: fresh.expires_at,
              errors,
              removed_files: own.files + guest.files,
            },
          });
          continue;
        }

        const { data: deleted, error: deleteError } = await admin
          .from("projects")
          .delete()
          .eq("id", row.id)
          .eq("owner_id", row.owner_id)
          .neq("status", "published")
          .is("published_at", null)
          .select("id");
        if (deleteError) {
          failed += 1;
          await logAdminAudit({
            actorId: row.owner_id,
            actorEmail: contact.email,
            actorRole: "system",
            action: "draft.expiry_cleanup_failed",
            targetType: "project",
            targetId: row.id,
            detail: { title: row.title, expires_at: fresh.expires_at, error: deleteError.message },
          });
          continue;
        }
        if (!deleted || deleted.length === 0) {
          skipped += 1;
          continue;
        }

        expired += 1;
        deletedFiles += own.files + guest.files;
        deletedBytes += own.bytes + guest.bytes;
        await logAdminAudit({
          actorId: row.owner_id,
          actorEmail: contact.email,
          actorRole: "system",
          action: "draft.expired_deleted",
          targetType: "project",
          targetId: row.id,
          detail: {
            title: row.title,
            template_slug: row.template_slug,
            created_at: row.created_at,
            expires_at: fresh.expires_at,
            deleted_files: own.files + guest.files,
            deleted_bytes: own.bytes + guest.bytes,
          },
        });

        if (contact.email) {
          try {
            await sendEmail({
              to: contact.email,
              template: "draft_expired",
              data: {
                name: contact.name,
                title: row.title || "Your website",
                expiresAt: fresh.expires_at,
                projectId: row.id,
              },
            });
          } catch {
            // The deletion is complete; the notice is best-effort.
          }
        }
        continue;
      }

      const stage = draftReminderStage(row.expires_at, nowMs, {
        threeDaySent: Boolean(row.draft_reminder_3d_sent_at),
        daySent: Boolean(row.draft_reminder_24h_sent_at),
      });
      if (!stage || stage === "expired") continue;

      const contact = await ownerContact(admin, row.owner_id);
      if (!contact.email) {
        skipped += 1;
        continue;
      }

      const msLeft = expiresMs - nowMs;
      const result = await sendEmail({
        to: contact.email,
        template: draftReminderEmailKey(stage),
        data: {
          name: contact.name,
          title: row.title || "Your website",
          expiresAt: row.expires_at,
          projectId: row.id,
          daysLeft: Math.max(1, Math.ceil(msLeft / DAY_MS)),
          hoursLeft: Math.max(1, Math.ceil(msLeft / HOUR_MS)),
        },
      });

      if (result.status === "sent") {
        if (stage === "24h") reminders24h += 1;
        else reminders3d += 1;
        await admin
          .from("projects")
          .update({ [draftReminderMarkerColumn(stage)]: remoteNow })
          .eq("id", row.id)
          .neq("status", "published")
          .is("published_at", null);
      } else if (result.status === "skipped") {
        skipped += 1;
        // A disabled notification preference counts as handled; a missing provider does not, so it retries.
        if (!/provider not configured/i.test(result.reason)) {
          await admin
            .from("projects")
            .update({ [draftReminderMarkerColumn(stage)]: remoteNow })
            .eq("id", row.id)
            .neq("status", "published")
            .is("published_at", null);
        }
      } else {
        failed += 1;
      }
    }

    // Orphan sweep: storage folders that no longer have a matching project row.
    let orphanFoldersRemoved = 0;
    let orphanFilesRemoved = 0;
    let orphanErrors = 0;
    try {
      const bucket = admin.storage.from(MEDIA_BUCKET);
      const { data: top, error: topError } = await bucket.list("", { limit: 1000 });
      if (!topError && top) {
        const owners = top.filter((entry) => isFolder(entry) && UUID_RE.test(entry.name)).map((entry) => entry.name);
        if (owners.length > 0) {
          const existing = new Set<string>();
          const { data: projectRows } = await admin
            .from("projects")
            .select("id, owner_id")
            .in("owner_id", owners)
            .limit(5000);
          for (const project of projectRows ?? []) {
            existing.add(`${String(project.owner_id)}/${String(project.id)}`);
          }

          for (const owner of owners) {
            const { data: ownerEntries, error: ownerError } = await bucket.list(owner, { limit: 1000 });
            if (ownerError || !ownerEntries) {
              if (ownerError) orphanErrors += 1;
              continue;
            }
            for (const entry of ownerEntries) {
              if (!isFolder(entry)) continue;
              if (UUID_RE.test(entry.name)) {
                if (existing.has(`${owner}/${entry.name}`)) continue;
                const removal = await removePrefix(admin, `${owner}/${entry.name}`);
                if (removal.error) orphanErrors += 1;
                else {
                  orphanFoldersRemoved += 1;
                  orphanFilesRemoved += removal.files;
                }
                continue;
              }
              if (entry.name === "guest") {
                const { data: guestEntries, error: guestError } = await bucket.list(`${owner}/guest`, { limit: 1000 });
                if (guestError || !guestEntries) {
                  if (guestError) orphanErrors += 1;
                  continue;
                }
                for (const guestEntry of guestEntries) {
                  if (!isFolder(guestEntry) || !UUID_RE.test(guestEntry.name)) continue;
                  if (existing.has(`${owner}/${guestEntry.name}`)) continue;
                  const removal = await removePrefix(admin, `${owner}/guest/${guestEntry.name}`);
                  if (removal.error) orphanErrors += 1;
                  else {
                    orphanFoldersRemoved += 1;
                    orphanFilesRemoved += removal.files;
                  }
                }
              }
            }
          }
        }
      } else if (topError) {
        orphanErrors += 1;
      }
    } catch {
      orphanErrors += 1;
    }

    return NextResponse.json({
      ok: true,
      checked: rows.length,
      reminders3d,
      reminders24h,
      expired,
      deletedFiles,
      deletedBytes,
      skipped,
      failed,
      orphanFoldersRemoved,
      orphanFilesRemoved,
      orphanErrors,
    });
  } catch {
    return NextResponse.json({ ok: false, error: "The draft cleanup run could not complete." }, { status: 500 });
  }
}
