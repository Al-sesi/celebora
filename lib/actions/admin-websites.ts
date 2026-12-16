"use server";

import { auditAs, requireAdmin } from "@/lib/admin";
import { isUuid } from "@/lib/projects-server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export type AdminActionResult = { ok: true } | { ok: false; error: string };

export async function adminUnpublishProject(input: { projectId: string }): Promise<AdminActionResult> {
  const guard = await requireAdmin("websites.manage");
  if (!guard.ok) return { ok: false, error: guard.error };
  const session = guard.session;
  const projectId = String(input.projectId ?? "");
  if (!isUuid(projectId)) return { ok: false, error: "Website not found." };

  try {
    const admin = createSupabaseAdminClient();
    const { data: project } = await admin
      .from("projects")
      .select("id, title, slug, status, owner_id")
      .eq("id", projectId)
      .maybeSingle();
    if (!project) return { ok: false, error: "Website not found." };
    if (project.status !== "published") return { ok: true };

    const { error } = await admin.from("projects").update({ status: "draft" }).eq("id", projectId);
    if (error) return { ok: false, error: "The website could not be unpublished. Please try again." };
    await auditAs(session, "website.unpublished", "project", projectId, {
      title: project.title ?? "",
      slug: project.slug ?? null,
      owner_id: project.owner_id ?? null,
    });
    return { ok: true };
  } catch {
    return { ok: false, error: "The website could not be unpublished right now." };
  }
}

export async function adminResolveReport(input: {
  reportId: string;
  action: "resolved" | "dismissed";
  unpublish?: boolean;
}): Promise<AdminActionResult> {
  const guard = await requireAdmin("reports.manage");
  if (!guard.ok) return { ok: false, error: guard.error };
  const session = guard.session;
  const reportId = String(input.reportId ?? "");
  const status = input.action === "resolved" ? "resolved" : input.action === "dismissed" ? "dismissed" : "";
  if (!isUuid(reportId) || !status) return { ok: false, error: "Report not found." };

  try {
    const admin = createSupabaseAdminClient();
    const { data: report } = await admin
      .from("reports")
      .select("id, project_id, reason, status")
      .eq("id", reportId)
      .maybeSingle();
    if (!report) return { ok: false, error: "Report not found." };

    const { error } = await admin
      .from("reports")
      .update({
        status,
        resolved_at: new Date().toISOString(),
        resolved_by: session.profile.id,
      })
      .eq("id", reportId);
    if (error) return { ok: false, error: "The report could not be updated. Please try again." };

    let unpublished = false;
    if (status === "resolved" && input.unpublish && report.project_id) {
      const { error: projectError } = await admin
        .from("projects")
        .update({ status: "draft" })
        .eq("id", report.project_id)
        .eq("status", "published");
      unpublished = !projectError;
    }

    await auditAs(session, `report.${status}`, "report", reportId, {
      project_id: report.project_id ?? null,
      reason: report.reason ?? null,
      unpublished,
    });
    return { ok: true };
  } catch {
    return { ok: false, error: "The report could not be updated right now." };
  }
}
