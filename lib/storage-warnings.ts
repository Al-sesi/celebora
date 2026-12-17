import "server-only";

import { sendEmail } from "@/lib/email";
import { storageUsageSummary, type StorageWarningLevel } from "@/lib/packages";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export type StorageWarningOutcome = { emailed: boolean; level: StorageWarningLevel };

/**
 * Emails the account owner once each time their storage crosses the 80% and
 * 95% thresholds within a package cycle. The level reached is stored on the
 * profile, so repeated uploads never send duplicate warnings; granting or
 * renewing a package resets it.
 */
export async function notifyStorageUsage(input: {
  userId: string;
  usedBytes: number;
  limitBytes: number;
  packageName?: string | null;
}): Promise<StorageWarningOutcome> {
  const summary = storageUsageSummary(input.usedBytes, input.limitBytes);
  if (summary.warningLevel === 0) return { emailed: false, level: 0 };

  try {
    const admin = createSupabaseAdminClient();
    const { data: profile, error } = await admin
      .from("profiles")
      .select("full_name, storage_warning_level")
      .eq("id", input.userId)
      .maybeSingle();
    if (error || !profile) return { emailed: false, level: 0 };

    const previous = Number(profile.storage_warning_level) || 0;
    if (summary.warningLevel <= previous) return { emailed: false, level: 0 };

    let email = "";
    try {
      const { data: authUser } = await admin.auth.admin.getUserById(input.userId);
      email = authUser?.user?.email ?? "";
    } catch {
      email = "";
    }
    if (!email) return { emailed: false, level: 0 };

    const result = await sendEmail({
      to: email,
      template: "storage_warning",
      data: {
        name: profile.full_name || "there",
        used: summary.usedLabel,
        limit: summary.limitLabel,
        remaining: summary.remainingLabel,
        percent: summary.percent,
        packageName: input.packageName ?? "",
      },
    });
    if (result.status === "failed") return { emailed: false, level: 0 };

    // Sent, or intentionally skipped (preference off / provider not configured):
    // record the level either way so the next upload does not retry in a loop.
    await admin
      .from("profiles")
      .update({ storage_warning_level: summary.warningLevel, storage_warning_sent_at: new Date().toISOString() })
      .eq("id", input.userId);
    return { emailed: result.status === "sent", level: summary.warningLevel };
  } catch {
    return { emailed: false, level: 0 };
  }
}
