import "server-only";

import { buildEmail, type EmailTemplateKey } from "@/lib/email-templates";
import { getPlatformSettings } from "@/lib/packages-server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import type { PlatformSettings } from "@/lib/platform";
import { DEFAULT_PLATFORM_SETTINGS } from "@/lib/platform";

const RESEND_ENDPOINT = "https://api.resend.com/emails";

const PREF_KEY: Record<EmailTemplateKey, keyof PlatformSettings["emailNotifications"]> = {
  welcome: "welcome",
  payment_success: "paymentSuccess",
  payment_failed: "paymentFailed",
  website_published: "websitePublished",
  rsvp_received: "rsvpReceived",
  guest_contribution: "guestContribution",
  storage_warning: "storageWarning",
  package_expiry: "packageExpiry",
  draft_expiring_3d: "draftExpiring3d",
  draft_expiring_24h: "draftExpiring24h",
  draft_expired: "draftExpired",
};

export type EmailResult =
  | { status: "sent"; providerId: string }
  | { status: "failed"; error: string }
  | { status: "skipped"; reason: string };

function cleanEmail(value: string): string {
  return value.trim().toLowerCase();
}

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function fromHeader(settings: PlatformSettings): string {
  return (process.env.EMAIL_FROM ?? "").trim() || settings.emailFrom || "Celebora <hello@celebora.com.ng>";
}

async function logEmail(entry: {
  to: string;
  template: EmailTemplateKey;
  subject: string;
  status: "sent" | "failed" | "skipped";
  provider: string;
  providerId?: string | null;
  error?: string | null;
  meta?: Record<string, unknown>;
}): Promise<void> {
  try {
    const admin = createSupabaseAdminClient();
    await admin.from("email_log").insert({
      to_email: entry.to,
      template: entry.template,
      subject: entry.subject,
      status: entry.status,
      provider: entry.provider,
      provider_id: entry.providerId ?? null,
      error: entry.error ?? null,
      meta: entry.meta ?? {},
    });
  } catch {
    // Logging must never break the caller.
  }
}

/**
 * Sends a transactional email through Resend when RESEND_API_KEY is set.
 * Without credentials the send is recorded as "skipped" — never as delivered.
 */
export async function sendEmail(input: {
  to: string;
  template: EmailTemplateKey;
  data?: Record<string, unknown>;
  /** Bypass the admin notification preference (used for account-critical mail). */
  force?: boolean;
}): Promise<EmailResult> {
  const to = cleanEmail(input.to);
  if (!to || !isValidEmail(to)) {
    return { status: "skipped", reason: "No valid recipient address." };
  }

  let settings: PlatformSettings;
  try {
    settings = await getPlatformSettings();
  } catch {
    settings = DEFAULT_PLATFORM_SETTINGS;
  }

  if (!input.force && !settings.emailNotifications[PREF_KEY[input.template]]) {
    return { status: "skipped", reason: "Disabled in platform notification settings." };
  }

  const content = buildEmail(input.template, input.data ?? {}, settings.platformName);
  const apiKey = (process.env.RESEND_API_KEY ?? "").trim();
  if (!apiKey) {
    const reason = "Email provider not configured (RESEND_API_KEY missing).";
    await logEmail({ to, template: input.template, subject: content.subject, status: "skipped", provider: "none", error: reason, meta: input.data });
    return { status: "skipped", reason };
  }

  try {
    const response = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromHeader(settings),
        to: [to],
        subject: content.subject,
        html: content.html,
        text: content.text,
      }),
      cache: "no-store",
    });
    const payload = (await response.json().catch(() => null)) as { id?: string; message?: string } | null;
    if (!response.ok || !payload?.id) {
      const error = payload?.message || `Provider rejected the message (HTTP ${response.status}).`;
      await logEmail({ to, template: input.template, subject: content.subject, status: "failed", provider: "resend", error, meta: input.data });
      return { status: "failed", error };
    }
    await logEmail({
      to,
      template: input.template,
      subject: content.subject,
      status: "sent",
      provider: "resend",
      providerId: payload.id,
      meta: input.data,
    });
    return { status: "sent", providerId: payload.id };
  } catch {
    const error = "The email provider could not be reached.";
    await logEmail({ to, template: input.template, subject: content.subject, status: "failed", provider: "resend", error, meta: input.data });
    return { status: "failed", error };
  }
}
