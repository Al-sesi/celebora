"use server";

import { updateTag } from "next/cache";
import { auditAs, requireAdmin, type AdminActionResult } from "@/lib/admin";
import { readSeoConfig } from "@/lib/seo-config";
import { readSeoConfigFresh, saveSeoConfig } from "@/lib/seo-server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

/**
 * Saves SEO metadata settings. Crawl-policy switches (search crawlers, AI
 * search crawlers, model-training crawlers and the global celebration indexing
 * switch) are stripped from this payload and kept from the stored config —
 * they can only be changed through `updateRobotsSettings` (super admin).
 */
export async function updateSeoConfig(input: unknown): Promise<AdminActionResult> {
  const guard = await requireAdmin("seo.manage");
  if (!guard.ok) return { ok: false, error: guard.error };
  const session = guard.session;

  const before = await readSeoConfigFresh();
  const raw: Record<string, unknown> = input && typeof input === "object" ? { ...(input as Record<string, unknown>) } : {};
  delete raw.allowCelebrationIndexing;
  delete raw.allowSearchCrawlers;
  delete raw.allowAiSearchCrawlers;
  delete raw.allowModelTrainingCrawlers;

  const parsed = readSeoConfig(raw);
  const next = {
    ...parsed,
    allowCelebrationIndexing: before.allowCelebrationIndexing,
    allowSearchCrawlers: before.allowSearchCrawlers,
    allowAiSearchCrawlers: before.allowAiSearchCrawlers,
    allowModelTrainingCrawlers: before.allowModelTrainingCrawlers,
  };

  const changed: string[] = [];
  (Object.keys(next) as (keyof typeof next)[]).forEach((key) => {
    if (JSON.stringify(before[key] ?? null) !== JSON.stringify(next[key] ?? null)) changed.push(String(key));
  });

  const saved = await saveSeoConfig(next);
  if (!saved.ok) return { ok: false, error: saved.error ?? "SEO configuration could not be saved." };
  await auditAs(session, "seo.updated", "platform_settings", "seo", { changed });
  updateTag("seo");
  return { ok: true };
}

/** Robots / crawler switches. Super-admin only: these change what every crawler may access. */
export async function updateRobotsSettings(input: {
  allowSearchCrawlers?: unknown;
  allowAiSearchCrawlers?: unknown;
  allowModelTrainingCrawlers?: unknown;
  allowCelebrationIndexing?: unknown;
}): Promise<AdminActionResult> {
  const guard = await requireAdmin("settings.manage");
  if (!guard.ok) return { ok: false, error: guard.error };
  const session = guard.session;

  const current = await readSeoConfigFresh();
  const next = {
    ...current,
    allowSearchCrawlers: input?.allowSearchCrawlers === true,
    allowAiSearchCrawlers: input?.allowAiSearchCrawlers === true,
    allowModelTrainingCrawlers: input?.allowModelTrainingCrawlers === true,
    allowCelebrationIndexing: input?.allowCelebrationIndexing === true,
  };

  const saved = await saveSeoConfig(next);
  if (!saved.ok) return { ok: false, error: saved.error ?? "Robots settings could not be saved." };
  await auditAs(session, "seo.robots_updated", "platform_settings", "seo", {
    allowSearchCrawlers: next.allowSearchCrawlers,
    allowAiSearchCrawlers: next.allowAiSearchCrawlers,
    allowModelTrainingCrawlers: next.allowModelTrainingCrawlers,
    allowCelebrationIndexing: next.allowCelebrationIndexing,
  });
  updateTag("seo");
  return { ok: true };
}

/** Owner-level indexing preference override for a single celebration website. */
export async function adminSetProjectIndexing(projectId: string, allow: boolean): Promise<AdminActionResult> {
  const guard = await requireAdmin("seo.manage");
  if (!guard.ok) return { ok: false, error: guard.error };
  const session = guard.session;

  const id = String(projectId ?? "");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    return { ok: false, error: "That website could not be found." };
  }

  try {
    const admin = createSupabaseAdminClient();
    const { error } = await admin
      .from("projects")
      .update({ search_indexing: allow === true })
      .eq("id", id);
    if (error) return { ok: false, error: "The indexing preference could not be saved." };
    await auditAs(session, "seo.project_indexing", "project", id, { searchIndexing: allow === true });
    return { ok: true };
  } catch {
    return { ok: false, error: "The indexing preference could not be saved right now." };
  }
}
