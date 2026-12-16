"use server";

import { cookies, headers } from "next/headers";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { logAnalyticsEvent } from "@/lib/analytics-server";
import { sendEmail } from "@/lib/email";
import { getEntitlementsForUser } from "@/lib/entitlements";
import { getPublishedProjectBySlug } from "@/lib/public-site";
import {
  galleryAccessCookie,
  galleryAccessPayload,
  siteAccessCookie,
  siteAccessPayload,
} from "@/lib/public-access";
import { signToken, verifyPassword, visitorHash } from "@/lib/security";
import { isReportReason } from "@/lib/reports";

export type ActionResult = { ok: boolean; error?: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* ---------------------------------------------------------------------------
   Lightweight in-memory rate limiting (best effort per server instance)
--------------------------------------------------------------------------- */
const buckets = new Map<string, { count: number; resetAt: number }>();

function rateLimited(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = buckets.get(key);
  if (!entry || entry.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    if (buckets.size > 5000) buckets.clear();
    return false;
  }
  entry.count += 1;
  return entry.count > limit;
}

async function hashFromHeaders(projectId: string): Promise<string> {
  try {
    const store = await headers();
    const ip = store.get("x-forwarded-for")?.split(",")[0]?.trim() || store.get("x-real-ip") || "unknown";
    return visitorHash(projectId, ip, store.get("user-agent") ?? "unknown");
  } catch {
    return "unknown";
  }
}

/* ---------------------------------------------------------------------------
   RSVP submission
--------------------------------------------------------------------------- */
export async function submitRsvp(input: {
  slug: string;
  name: string;
  email?: string;
  attending: boolean;
  partySize?: number;
  message?: string;
  website?: string;
}): Promise<{ ok: boolean; error?: string; updated?: boolean }> {
  try {
    // Honeypot: silently accept so bots cannot tell they were caught.
    if (input.website && input.website.trim().length > 0) return { ok: true };

    const slug = String(input.slug ?? "").trim();
    const name = String(input.name ?? "").trim().replace(/\s+/g, " ");
    const email = String(input.email ?? "").trim().toLowerCase();
    const message = String(input.message ?? "").trim();

    if (!slug) return { ok: false, error: "This website could not be found." };
    if (name.length < 2) return { ok: false, error: "Please enter your full name." };
    if (name.length > 90) return { ok: false, error: "Please use a shorter name." };
    if (email && !EMAIL_RE.test(email)) return { ok: false, error: "Please enter a valid email address." };
    if (message.length > 800) return { ok: false, error: "Please keep your message under 800 characters." };
    if (typeof input.attending !== "boolean") return { ok: false, error: "Please let us know whether you can attend." };

    const project = await getPublishedProjectBySlug(slug);
    if (!project) return { ok: false, error: "This website could not be found." };

    const rsvpSettings = project.settings.rsvp;
    if (!rsvpSettings.enabled) return { ok: false, error: "RSVP is not available for this event." };
    const entitlements = await getEntitlementsForUser(project.owner_id);
    if (!entitlements.active || !entitlements.rsvpEnabled) {
      return { ok: false, error: "RSVP is not available for this event." };
    }
    if (rsvpSettings.closed) return { ok: false, error: "RSVP is now closed. Please contact the host directly." };
    if (rsvpSettings.requireEmail && !email) return { ok: false, error: "Please enter your email address." };

    let partySize = 1;
    if (input.attending) {
      const requested = Math.floor(Number(input.partySize) || 1);
      partySize = rsvpSettings.allowPlusOnes ? Math.min(Math.max(requested, 1), rsvpSettings.maxGuests) : 1;
    }

    const visitor = await hashFromHeaders(project.id);
    if (rateLimited(`rsvp:${project.id}:${visitor}`, 12, 10 * 60 * 1000)) {
      return { ok: false, error: "Too many responses were sent from this device. Please try again later." };
    }

    const admin = createSupabaseAdminClient();
    let updated = false;

    if (email) {
      const { data: existing } = await admin
        .from("rsvps")
        .select("id")
        .eq("project_id", project.id)
        .ilike("email", email)
        .maybeSingle();
      if (existing?.id) {
        const { error } = await admin
          .from("rsvps")
          .update({ guest_name: name, attending: input.attending, party_size: partySize, message: message || null })
          .eq("id", existing.id);
        if (error) return { ok: false, error: "Your response could not be saved. Please try again." };
        updated = true;
      }
    }

    if (!updated) {
      const { error } = await admin.from("rsvps").insert({
        project_id: project.id,
        guest_name: name,
        email: email || null,
        attending: input.attending,
        party_size: partySize,
        message: message || null,
      });
      if (error) {
        if (error.code === "23505") return { ok: false, error: "A response with this email already exists. Please try again." };
        return { ok: false, error: "Your response could not be saved. Please try again." };
      }
    }

    await logAnalyticsEvent(project.id, "rsvp_submitted", {
      visitor,
      meta: { attending: input.attending, updated },
    });

    if (!updated) {
      try {
        const { data: owner } = await admin.auth.admin.getUserById(project.owner_id);
        const ownerEmail = owner?.user?.email;
        if (ownerEmail) {
          const { data: ownerProfile } = await admin.from("profiles").select("full_name").eq("id", project.owner_id).maybeSingle();
          await sendEmail({
            to: ownerEmail,
            template: "rsvp_received",
            data: {
              name: ownerProfile?.full_name || "there",
              guestName: name,
              attending: input.attending,
              guests: partySize,
              message: message || undefined,
              title: project.content.title.trim() || "your website",
              projectId: project.id,
            },
          });
        }
      } catch {
        // Notifications are best-effort and never block the guest's response.
      }
    }
    return { ok: true, updated };
  } catch {
    return { ok: false, error: "Your response could not be saved right now. Please try again." };
  }
}

/* ---------------------------------------------------------------------------
   Report a public website
--------------------------------------------------------------------------- */
export async function submitReport(input: {
  slug: string;
  reason: string;
  detail?: string;
  email?: string;
  website?: string;
}): Promise<ActionResult> {
  try {
    // Honeypot: silently accept so bots cannot tell they were caught.
    if (input.website && input.website.trim().length > 0) return { ok: true };

    const slug = String(input.slug ?? "").trim().toLowerCase();
    const reason = String(input.reason ?? "").trim();
    const detail = String(input.detail ?? "").trim();
    const email = String(input.email ?? "").trim().toLowerCase();

    if (!slug) return { ok: false, error: "This website could not be found." };
    if (!isReportReason(reason)) return { ok: false, error: "Please choose a reason for the report." };
    if (detail.length > 1000) return { ok: false, error: "Please keep the details under 1000 characters." };
    if (email && !EMAIL_RE.test(email)) return { ok: false, error: "Please enter a valid email address, or leave it blank." };

    const project = await getPublishedProjectBySlug(slug);
    if (!project) return { ok: false, error: "This website could not be found." };

    const visitor = await hashFromHeaders(project.id);
    if (rateLimited(`report:${project.id}:${visitor}`, 5, 60 * 60 * 1000)) {
      return { ok: false, error: "Too many reports were sent from this device. Please try again later." };
    }

    const admin = createSupabaseAdminClient();
    const { error } = await admin.from("reports").insert({
      project_id: project.id,
      reason,
      detail: detail || null,
      reporter_email: email || null,
      status: "open",
    });
    if (error) return { ok: false, error: "Your report could not be sent right now. Please try again." };
    return { ok: true };
  } catch {
    return { ok: false, error: "Your report could not be sent right now. Please try again." };
  }
}

/* ---------------------------------------------------------------------------
   Password gates
--------------------------------------------------------------------------- */
export async function unlockSite(input: { slug: string; password: string }): Promise<ActionResult> {
  const project = await getPublishedProjectBySlug(String(input.slug ?? ""));
  if (!project) return { ok: false, error: "This website could not be found." };
  if (project.settings.privacy.siteAccess !== "password") return { ok: true };
  const visitor = await hashFromHeaders(project.id);
  if (rateLimited(`site-unlock:${project.id}:${visitor}`, 15, 10 * 60 * 1000)) {
    return { ok: false, error: "Too many attempts. Please try again in a few minutes." };
  }
  if (!verifyPassword(String(input.password ?? ""), project.settings.privacy.sitePasswordHash)) {
    return { ok: false, error: "That password is not correct. Please try again." };
  }
  const store = await cookies();
  store.set(siteAccessCookie(project.id), signToken(siteAccessPayload(project.id), "site-access"), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
  return { ok: true };
}

export async function unlockGallery(input: { slug: string; password: string }): Promise<ActionResult> {
  const project = await getPublishedProjectBySlug(String(input.slug ?? ""));
  if (!project) return { ok: false, error: "This website could not be found." };
  if (project.settings.privacy.galleryAccess !== "private") return { ok: true };
  const visitor = await hashFromHeaders(project.id);
  if (rateLimited(`gallery-unlock:${project.id}:${visitor}`, 15, 10 * 60 * 1000)) {
    return { ok: false, error: "Too many attempts. Please try again in a few minutes." };
  }
  if (!verifyPassword(String(input.password ?? ""), project.settings.privacy.galleryPasswordHash)) {
    return { ok: false, error: "That password is not correct. Please try again." };
  }
  const store = await cookies();
  store.set(galleryAccessCookie(project.id), signToken(galleryAccessPayload(project.id), "gallery-access"), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
  return { ok: true };
}
