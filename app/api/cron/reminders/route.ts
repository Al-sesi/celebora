import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { sendEmail } from "@/lib/email";
import { listPackages } from "@/lib/packages-server";
import { isSupabaseAdminConfigured } from "@/lib/supabase/env";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

const REMINDER_WINDOW_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

type DueProfile = {
  id: string;
  full_name: string | null;
  plan: string | null;
  plan_expires_at: string | null;
  plan_reminder_sent_at: string | null;
};

function authorized(request: NextRequest, secret: string): boolean {
  const provided = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  if (provided.length !== expected.length) return false;
  return timingSafeEqual(provided, expected);
}

/**
 * Daily cron target (e.g. Vercel Cron): expires lapsed active plans and sends
 * one package-expiry reminder per plan cycle to accounts expiring within 7 days.
 * Protected by `Authorization: Bearer ${CRON_SECRET}`.
 */
export async function GET(request: NextRequest) {
  const secret = (process.env.CRON_SECRET ?? "").trim();
  if (!secret) {
    return NextResponse.json({ ok: false, error: "CRON_SECRET is not configured." }, { status: 503 });
  }
  if (!authorized(request, secret)) {
    return NextResponse.json({ ok: false, error: "Unauthorized." }, { status: 401 });
  }
  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json({ ok: false, error: "Supabase is not configured." }, { status: 503 });
  }

  const now = new Date();
  const horizon = new Date(now.getTime() + REMINDER_WINDOW_DAYS * DAY_MS);

  try {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("profiles")
      .select("id, full_name, plan, plan_status, plan_expires_at, plan_reminder_sent_at")
      .eq("plan_status", "active")
      .not("plan_expires_at", "is", null)
      .lte("plan_expires_at", horizon.toISOString())
      .limit(500);
    if (error) {
      return NextResponse.json({ ok: false, error: "Accounts could not be read." }, { status: 500 });
    }

    const rows = (data ?? []) as DueProfile[];
    let packages: Awaited<ReturnType<typeof listPackages>> = [];
    try {
      packages = await listPackages();
    } catch {
      packages = [];
    }

    let expired = 0;
    let reminded = 0;
    let skipped = 0;
    let failed = 0;

    for (const row of rows) {
      if (!row.plan_expires_at) continue;
      const expiresMs = new Date(row.plan_expires_at).getTime();
      if (!Number.isFinite(expiresMs)) continue;

      if (expiresMs <= now.getTime()) {
        const { error: updateError } = await admin
          .from("profiles")
          .update({ plan_status: "expired" })
          .eq("id", row.id)
          .eq("plan_status", "active");
        if (!updateError) expired += 1;
        continue;
      }

      if (row.plan_reminder_sent_at) continue;

      let to = "";
      try {
        const { data: authUser } = await admin.auth.admin.getUserById(row.id);
        to = authUser?.user?.email ?? "";
      } catch {
        to = "";
      }
      if (!to) {
        skipped += 1;
        continue;
      }

      const pkg = packages.find((item) => item.slug === row.plan);
      const daysLeft = Math.max(1, Math.ceil((expiresMs - now.getTime()) / DAY_MS));

      const result = await sendEmail({
        to,
        template: "package_expiry",
        data: {
          name: row.full_name || "there",
          packageName: pkg?.name ?? row.plan ?? "your package",
          expiresAt: row.plan_expires_at,
          daysLeft,
        },
      });

      if (result.status === "sent") {
        reminded += 1;
        await admin.from("profiles").update({ plan_reminder_sent_at: now.toISOString() }).eq("id", row.id);
      } else if (result.status === "skipped") {
        skipped += 1;
        // A disabled notification preference counts as handled; a missing provider does not, so it retries.
        if (!/provider not configured/i.test(result.reason)) {
          await admin.from("profiles").update({ plan_reminder_sent_at: now.toISOString() }).eq("id", row.id);
        }
      } else {
        failed += 1;
      }
    }

    return NextResponse.json({ ok: true, checked: rows.length, reminded, expired, skipped, failed });
  } catch {
    return NextResponse.json({ ok: false, error: "The reminder run could not complete." }, { status: 500 });
  }
}
