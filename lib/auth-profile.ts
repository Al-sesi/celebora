import "server-only";

import type { User } from "@supabase/supabase-js";
import { buildProfileSyncPatch, extractOAuthProfile } from "@/lib/auth-utils";
import { sendEmail } from "@/lib/email";
import { isSupabaseAdminConfigured } from "@/lib/supabase/env";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";

function stripProviderColumns(patch: Record<string, string>): Record<string, string> {
  const legacy = { ...patch };
  delete legacy.auth_provider;
  delete legacy.provider_account_id;
  return legacy;
}

/**
 * Creates or fills in the profile row after an OAuth / email confirmation
 * callback. Existing names, avatars, websites, payments and entitlements are
 * never overwritten — only empty fields are populated from the provider.
 */
export async function syncProfileAfterAuth(user: User): Promise<void> {
  try {
    const info = extractOAuthProfile(user);
    if (!info.fullName && !info.avatarUrl && !info.provider && !info.providerAccountId) return;

    const adminAvailable = isSupabaseAdminConfigured();
    const supabase = adminAvailable ? createSupabaseAdminClient() : await createSupabaseServerClient();

    const { data: existing } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();

    const includeProviderColumns =
      existing !== null && existing !== undefined
        ? Object.prototype.hasOwnProperty.call(existing, "auth_provider")
        : adminAvailable;

    const basePatch = buildProfileSyncPatch(existing ?? null, info, false);

    if (!existing) {
      const fullName = basePatch.full_name ?? info.fullName ?? info.email?.split("@")[0] ?? "Friend";
      const row: Record<string, unknown> = { id: user.id, full_name: fullName };
      if (basePatch.avatar_url) row.avatar_url = basePatch.avatar_url;
      const providerPatch = buildProfileSyncPatch(null, info, true);
      const withProvider = {
        ...row,
        ...(providerPatch.auth_provider ? { auth_provider: providerPatch.auth_provider } : {}),
        ...(providerPatch.provider_account_id ? { provider_account_id: providerPatch.provider_account_id } : {}),
      };

      const first = await supabase.from("profiles").insert(withProvider);
      if (!first.error) return;
      // Migration 0005 may not be applied yet — retry with the base columns only.
      const retry = await supabase.from("profiles").insert(row);
      if (!retry.error) return;
      // Row was created concurrently; fall through to the update path.
    }

    const patch = buildProfileSyncPatch(existing ?? null, info, includeProviderColumns);
    if (Object.keys(patch).length === 0) return;

    const { error } = await supabase.from("profiles").update(patch).eq("id", user.id);
    if (error && includeProviderColumns) {
      const legacy = stripProviderColumns(patch);
      if (Object.keys(legacy).length > 0) {
        await supabase.from("profiles").update(legacy).eq("id", user.id);
      }
    }
  } catch {
    // Profile sync is best-effort and never blocks sign-in.
  }
}

/**
 * Provider sign-ups (Google) never run the registration action, so the welcome
 * email is sent from the callback — once per address, and only when no welcome
 * has ever been delivered to it.
 */
export async function sendProviderWelcome(user: User): Promise<void> {
  try {
    const info = extractOAuthProfile(user);
    if (!info.provider || info.provider === "email") return;
    const email = (info.email ?? "").trim().toLowerCase();
    if (!email || !isSupabaseAdminConfigured()) return;

    const admin = createSupabaseAdminClient();
    const { data } = await admin
      .from("email_log")
      .select("id")
      .eq("to_email", email)
      .eq("template", "welcome")
      .eq("status", "sent")
      .limit(1);
    if (data && data.length > 0) return;

    await sendEmail({
      to: email,
      template: "welcome",
      data: { name: info.fullName ?? email.split("@")[0] },
    });
  } catch {
    // Welcome mail is best-effort and never blocks sign-in.
  }
}
