"use server";

import { auditAs, requireAdmin } from "@/lib/admin";
import { ADMIN_ROLES, normalizeRole, roleRank } from "@/lib/admin-permissions";
import { isUuid } from "@/lib/projects-server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export type AdminActionResult = { ok: true } | { ok: false; error: string };

const ASSIGNABLE_ROLES: string[] = ["user", ...ADMIN_ROLES];

export async function setUserRole(input: { userId: string; role: string }): Promise<AdminActionResult> {
  const guard = await requireAdmin("roles.manage");
  if (!guard.ok) return { ok: false, error: guard.error };
  const session = guard.session;

  const userId = String(input.userId ?? "");
  const requested = String(input.role ?? "");
  if (!isUuid(userId)) return { ok: false, error: "User not found." };
  if (!ASSIGNABLE_ROLES.includes(requested)) return { ok: false, error: "Choose a valid role." };
  if (userId === session.profile.id) return { ok: false, error: "You cannot change your own role." };

  const nextRole = normalizeRole(requested);
  try {
    const admin = createSupabaseAdminClient();
    const { data: target } = await admin.from("profiles").select("id, role").eq("id", userId).maybeSingle();
    if (!target) return { ok: false, error: "User not found." };
    const current = normalizeRole(target.role);
    if (current === nextRole) return { ok: true };

    if (current === "super_admin" && nextRole !== "super_admin") {
      const { count } = await admin.from("profiles").select("id", { count: "exact", head: true }).eq("role", "super_admin");
      if ((count ?? 0) <= 1) return { ok: false, error: "The platform needs at least one Super Admin." };
    }
    if ((current === "super_admin" || nextRole === "super_admin") && session.role !== "super_admin") {
      return { ok: false, error: "Only a Super Admin can manage Super Admin roles." };
    }

    const { error } = await admin.from("profiles").update({ role: nextRole }).eq("id", userId);
    if (error) return { ok: false, error: "The role could not be updated. Please try again." };
    await auditAs(session, "user.role_changed", "user", userId, { from: current, to: nextRole });
    return { ok: true };
  } catch {
    return { ok: false, error: "The role could not be updated right now." };
  }
}

export async function setUserSuspended(input: { userId: string; suspended: boolean }): Promise<AdminActionResult> {
  const guard = await requireAdmin("users.manage");
  if (!guard.ok) return { ok: false, error: guard.error };
  const session = guard.session;

  const userId = String(input.userId ?? "");
  if (!isUuid(userId)) return { ok: false, error: "User not found." };
  if (userId === session.profile.id) return { ok: false, error: "You cannot suspend your own account." };
  const suspended = Boolean(input.suspended);

  try {
    const admin = createSupabaseAdminClient();
    const { data: target } = await admin.from("profiles").select("id, role, suspended_at").eq("id", userId).maybeSingle();
    if (!target) return { ok: false, error: "User not found." };
    const targetRole = normalizeRole(target.role);
    if (roleRank(targetRole) >= roleRank(session.role)) {
      return { ok: false, error: "You cannot suspend an administrator at or above your own role." };
    }
    if (suspended && target.suspended_at) return { ok: true };
    if (!suspended && !target.suspended_at) return { ok: true };

    const { error } = await admin
      .from("profiles")
      .update({ suspended_at: suspended ? new Date().toISOString() : null })
      .eq("id", userId);
    if (error) return { ok: false, error: "The account could not be updated. Please try again." };
    await auditAs(session, suspended ? "user.suspended" : "user.reactivated", "user", userId, {
      role: targetRole,
    });
    return { ok: true };
  } catch {
    return { ok: false, error: "The account could not be updated right now." };
  }
}
