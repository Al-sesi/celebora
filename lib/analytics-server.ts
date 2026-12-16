import "server-only";

import { headers } from "next/headers";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { visitorHash } from "@/lib/security";
import type { AnalyticsEventType } from "@/lib/types";

export async function requestVisitorHash(projectId: string): Promise<string> {
  try {
    const store = await headers();
    const ip =
      store.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      store.get("x-real-ip") ||
      "unknown";
    const ua = store.get("user-agent") ?? "unknown";
    return visitorHash(projectId, ip, ua);
  } catch {
    return "unknown";
  }
}

/** Fire-and-forget analytics insert using the service role. Never throws. */
export async function logAnalyticsEvent(
  projectId: string,
  eventType: AnalyticsEventType,
  options: { visitor?: string; meta?: Record<string, unknown> } = {},
): Promise<void> {
  try {
    const admin = createSupabaseAdminClient();
    await admin.from("analytics_events").insert({
      project_id: projectId,
      event_type: eventType,
      visitor_hash: options.visitor ?? null,
      meta: options.meta ?? {},
    });
  } catch {
    // Analytics must never break the guest experience.
  }
}

export async function logActivity(
  ownerId: string,
  action: string,
  detail: string,
  projectId?: string | null,
): Promise<void> {
  try {
    const admin = createSupabaseAdminClient();
    await admin.from("activity_log").insert({
      owner_id: ownerId,
      project_id: projectId ?? null,
      action,
      detail,
    });
  } catch {
    // Non-critical.
  }
}
