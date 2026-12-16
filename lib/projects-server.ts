import "server-only";

import type { User } from "@supabase/supabase-js";
import { createSupabaseServerClient, getAuthUser } from "@/lib/supabase/server";
import { rowToProject } from "@/lib/public-site";
import type { ActivityEntry, Profile, Project } from "@/lib/types";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string | null | undefined): value is string {
  return Boolean(value && UUID_RE.test(value));
}

export type OwnerSession = { user: User; profile: Profile };

export async function getOwnerSession(): Promise<OwnerSession | null> {
  const user = await getAuthUser();
  if (!user) return null;
  try {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
    if (data) {
      return {
        user,
        profile: {
          id: data.id,
          full_name: data.full_name ?? "",
          phone: data.phone ?? null,
          avatar_url: data.avatar_url ?? null,
          plan: data.plan ?? "none",
          plan_status: (data.plan_status ?? "none") as Profile["plan_status"],
          plan_started_at: data.plan_started_at ?? null,
          plan_expires_at: data.plan_expires_at ?? null,
          role: (data.role ?? "user") as Profile["role"],
          suspended_at: data.suspended_at ?? null,
          created_at: data.created_at,
          updated_at: data.updated_at,
        },
      };
    }
  } catch {
    // fall through to a derived profile
  }
  const fallbackName =
    (typeof user.user_metadata?.full_name === "string" && user.user_metadata.full_name.trim()) ||
    (typeof user.user_metadata?.name === "string" && user.user_metadata.name.trim()) ||
    user.email?.split("@")[0] ||
    "Friend";
  const now = new Date().toISOString();
  return {
    user,
    profile: {
      id: user.id,
      full_name: fallbackName,
      phone: null,
      avatar_url: null,
      plan: "none",
      plan_status: "none",
      plan_started_at: null,
      plan_expires_at: null,
      role: "user",
      suspended_at: null,
      created_at: user.created_at ?? now,
      updated_at: now,
    },
  };
}

export async function listOwnerProjects(): Promise<Project[]> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.from("projects").select("*").order("updated_at", { ascending: false });
    return (data ?? []).map(rowToProject);
  } catch {
    return [];
  }
}

export async function getOwnerProject(id: string): Promise<Project | null> {
  if (!isUuid(id)) return null;
  try {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.from("projects").select("*").eq("id", id).maybeSingle();
    return data ? rowToProject(data) : null;
  } catch {
    return null;
  }
}

export async function listOwnerActivity(limit = 12): Promise<ActivityEntry[]> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from("activity_log")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);
    return (data ?? []) as ActivityEntry[];
  } catch {
    return [];
  }
}

export async function listProjectEventsForOwner(projectId: string) {
  try {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from("project_events")
      .select("*")
      .eq("project_id", projectId)
      .order("event_date", { ascending: true, nullsFirst: false })
      .order("start_time", { ascending: true, nullsFirst: true })
      .order("sort_order", { ascending: true });
    return data ?? [];
  } catch {
    return [];
  }
}

export async function listOwnerProjectRsvps(projectId: string) {
  if (!isUuid(projectId)) return [];
  try {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from("rsvps")
      .select("*")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false });
    return data ?? [];
  } catch {
    return [];
  }
}

export async function listOwnerProjectAnalytics(projectId: string, limit = 5000) {
  if (!isUuid(projectId)) return [];
  try {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from("analytics_events")
      .select("*")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false })
      .limit(limit);
    return data ?? [];
  } catch {
    return [];
  }
}
