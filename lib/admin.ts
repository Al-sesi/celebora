import "server-only";

import { notFound, redirect } from "next/navigation";
import { can, isAdminRole, normalizeRole, type AdminRole, type Permission } from "@/lib/admin-permissions";
import { getOwnerSession, type OwnerSession } from "@/lib/projects-server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export type AdminSession = OwnerSession & { role: AdminRole };

export type AdminAccess =
  | { ok: true; session: AdminSession }
  | { ok: false; reason: "unauthenticated" | "forbidden" | "suspended" };

function bootstrapEmails(): string[] {
  return (process.env.ADMIN_BOOTSTRAP_EMAILS ?? "")
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * Grants super_admin to a listed bootstrap email only while the platform has
 * no super_admin yet (first-run setup, set ADMIN_BOOTSTRAP_EMAILS).
 */
async function maybeBootstrapSuperAdmin(session: OwnerSession): Promise<AdminRole> {
  const current = normalizeRole(session.profile.role);
  if (current === "super_admin") return current;
  const email = (session.user.email ?? "").trim().toLowerCase();
  if (!email || !bootstrapEmails().includes(email)) return current;
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY && !process.env.SUPABASE_SECRET_KEY) return current;
  try {
    const admin = createSupabaseAdminClient();
    const { data: existing } = await admin.from("profiles").select("id").eq("role", "super_admin").limit(1).maybeSingle();
    if (existing) return current;
    const { error } = await admin.from("profiles").update({ role: "super_admin" }).eq("id", session.profile.id);
    if (error) return current;
    await logAdminAudit({
      actorId: session.profile.id,
      actorEmail: email,
      actorRole: "super_admin",
      action: "role.bootstrap",
      targetType: "user",
      targetId: session.profile.id,
      detail: { reason: "ADMIN_BOOTSTRAP_EMAILS first-run promotion" },
    });
    return "super_admin";
  } catch {
    return current;
  }
}

/** Resolves the current visitor as an admin (or explains why not). Never throws. */
export async function getAdminAccess(permission?: Permission): Promise<AdminAccess> {
  let session: OwnerSession | null = null;
  try {
    session = await getOwnerSession();
  } catch {
    session = null;
  }
  if (!session) return { ok: false, reason: "unauthenticated" };
  if (session.profile.suspended_at) return { ok: false, reason: "suspended" };

  const role = await maybeBootstrapSuperAdmin(session);
  if (!isAdminRole(role)) return { ok: false, reason: "forbidden" };
  if (permission && !can(role, permission)) return { ok: false, reason: "forbidden" };

  return {
    ok: true,
    session: {
      ...session,
      profile: { ...session.profile, role },
      role,
    },
  };
}

export type AdminActionResult = { ok: true } | { ok: false; error: string };

/** Page guard: redirects unauthenticated visitors to sign in and hides admin pages from non-admins. */
export async function requireAdminPage(permission: Permission): Promise<AdminSession> {
  const access = await getAdminAccess(permission);
  if (!access.ok) {
    if (access.reason === "unauthenticated") redirect("/login?next=/admin");
    notFound();
  }
  return access.session;
}

/** Server-action guard: returns the admin session or a user-facing error. */
export async function requireAdmin(permission: Permission): Promise<{ ok: true; session: AdminSession } | { ok: false; error: string }> {
  const access = await getAdminAccess(permission);
  if (!access.ok) {
    if (access.reason === "unauthenticated") return { ok: false, error: "You need to sign in to do that." };
    if (access.reason === "suspended") return { ok: false, error: "This account is suspended." };
    return { ok: false, error: "You do not have permission to do that." };
  }
  return { ok: true, session: access.session };
}

export async function logAdminAudit(input: {
  actorId: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId?: string | null;
  detail?: Record<string, unknown>;
}): Promise<void> {
  try {
    const admin = createSupabaseAdminClient();
    await admin.from("audit_log").insert({
      actor_id: input.actorId,
      actor_email: input.actorEmail,
      actor_role: input.actorRole,
      action: input.action,
      target_type: input.targetType,
      target_id: input.targetId ?? null,
      detail: input.detail ?? {},
    });
  } catch {
    // Audit failures must not abort the action the admin requested.
  }
}

export async function auditAs(
  session: AdminSession,
  action: string,
  targetType: string,
  targetId: string | null,
  detail?: Record<string, unknown>,
): Promise<void> {
  await logAdminAudit({
    actorId: session.profile.id,
    actorEmail: session.user.email ?? "",
    actorRole: session.role,
    action,
    targetType,
    targetId,
    detail,
  });
}
