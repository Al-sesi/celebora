"use server";

import { updateTag } from "next/cache";
import { auditAs, requireAdmin } from "@/lib/admin";
import { readPlatformSettings } from "@/lib/platform";
import { getPlatformSettings, savePlatformSettings } from "@/lib/packages-server";

export type AdminActionResult = { ok: true } | { ok: false; error: string };

export async function updatePlatformSettings(input: unknown): Promise<AdminActionResult> {
  const guard = await requireAdmin("settings.manage");
  if (!guard.ok) return { ok: false, error: guard.error };
  const session = guard.session;

  const before = await getPlatformSettings();
  const next = readPlatformSettings(input);

  const changed: string[] = [];
  const check = (key: string, a: unknown, b: unknown) => {
    if (JSON.stringify(a ?? null) !== JSON.stringify(b ?? null)) changed.push(key);
  };
  (Object.keys(next) as (keyof typeof next)[]).forEach((key) => check(String(key), before[key], next[key]));

  const saved = await savePlatformSettings(next);
  if (!saved.ok) return { ok: false, error: saved.error ?? "Platform settings could not be saved." };
  await auditAs(session, "settings.updated", "platform_settings", "platform", { changed });
  updateTag("platform");
  return { ok: true };
}
