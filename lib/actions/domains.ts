"use server";

import { randomBytes } from "node:crypto";
import { resolveTxt } from "node:dns/promises";
import {
  validateDomainInput,
  verificationRecordName,
  verificationRecordValue,
  type DomainRecord,
  type DomainStatus,
  type SslStatus,
} from "@/lib/domains";
import { getEntitlementsForUser } from "@/lib/entitlements";
import { getOwnerProject, getOwnerSession, isUuid } from "@/lib/projects-server";
import { getSiteUrl } from "@/lib/supabase/env";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export type DomainActionResult = { ok: true; message?: string; status?: DomainStatus } | { ok: false; error: string };

function siteHostname(): string {
  try {
    return new URL(getSiteUrl()).hostname;
  } catch {
    return "";
  }
}

function rowToDomain(row: Record<string, unknown>): DomainRecord {
  const status = row.status === "verified" || row.status === "connected" || row.status === "error" ? row.status : "pending";
  const ssl = row.ssl_status === "active" || row.ssl_status === "error" ? row.ssl_status : "pending";
  return {
    id: String(row.id ?? ""),
    projectId: String(row.project_id ?? ""),
    domain: String(row.domain ?? ""),
    status,
    verificationToken: String(row.verification_token ?? ""),
    verifiedAt: typeof row.verified_at === "string" ? row.verified_at : null,
    sslStatus: ssl,
    lastCheckedAt: typeof row.last_checked_at === "string" ? row.last_checked_at : null,
    error: typeof row.error === "string" ? row.error : null,
    createdAt: String(row.created_at ?? ""),
    updatedAt: String(row.updated_at ?? ""),
  };
}

async function loadDomain(projectId: string): Promise<DomainRecord | null> {
  try {
    const admin = createSupabaseAdminClient();
    const { data } = await admin
      .from("domains")
      .select("*")
      .eq("project_id", projectId)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    return data ? rowToDomain(data as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

async function ownerContext(
  projectId: string,
): Promise<{ ok: true; userId: string; projectId: string } | { ok: false; error: string }> {
  if (!isUuid(projectId)) return { ok: false, error: "This website could not be found." };
  const session = await getOwnerSession();
  if (!session) return { ok: false, error: "Please sign in to manage custom domains." };
  if (session.profile.suspended_at) return { ok: false, error: "This account is suspended. Please contact support." };
  const project = await getOwnerProject(projectId);
  if (!project || project.owner_id !== session.profile.id) return { ok: false, error: "This website could not be found." };
  return { ok: true, userId: session.profile.id, projectId: project.id };
}

/** Owner-scoped read used by the custom domain page. Returns null when not signed in or not the owner. */
export async function getProjectDomain(projectId: string): Promise<DomainRecord | null> {
  if (!isUuid(projectId)) return null;
  const session = await getOwnerSession();
  if (!session) return null;
  const project = await getOwnerProject(projectId);
  if (!project || project.owner_id !== session.profile.id) return null;
  return loadDomain(project.id);
}

/* ---------------------------------------------------------------------------
   Save (enter or change) the domain — always starts as "pending"
--------------------------------------------------------------------------- */
export async function saveDomain(input: { projectId: string; domain: string }): Promise<DomainActionResult> {
  const ctx = await ownerContext(input.projectId);
  if (!ctx.ok) return { ok: false, error: ctx.error };

  const entitlements = await getEntitlementsForUser(ctx.userId);
  if (!entitlements.customDomainEnabled) {
    return { ok: false, error: "Custom domains are included with the Luxury package. Upgrade to connect your own domain." };
  }

  const checked = validateDomainInput(input.domain, { siteHost: siteHostname() });
  if (!checked.ok) return { ok: false, error: checked.error };
  const host = checked.domain;

  try {
    const admin = createSupabaseAdminClient();
    const { data: claim } = await admin.from("domains").select("id, project_id").eq("domain", host).maybeSingle();
    if (claim && claim.project_id !== ctx.projectId) {
      return { ok: false, error: "That domain is already connected to another website." };
    }

    const existing = await loadDomain(ctx.projectId);
    if (existing && existing.domain === host) {
      return { ok: true, status: existing.status, message: "This domain is already saved. Use Check connection to refresh its status." };
    }

    const token = randomBytes(16).toString("hex");
    const patch = {
      domain: host,
      status: "pending",
      verification_token: token,
      verified_at: null,
      ssl_status: "pending",
      last_checked_at: null,
      error: null,
    };

    if (existing) {
      const { error } = await admin.from("domains").update(patch).eq("id", existing.id);
      if (error) {
        if (error.code === "23505") return { ok: false, error: "That domain is already connected to another website." };
        return { ok: false, error: "Your domain could not be saved. Please try again." };
      }
    } else {
      const { error } = await admin.from("domains").insert({
        project_id: ctx.projectId,
        owner_id: ctx.userId,
        ...patch,
      });
      if (error) {
        if (error.code === "23505") return { ok: false, error: "That domain is already connected to another website." };
        return { ok: false, error: "Your domain could not be saved. Please try again." };
      }
    }
    return { ok: true, status: "pending", message: "Domain saved. Add the DNS records below, then check the connection." };
  } catch {
    return { ok: false, error: "Your domain could not be saved right now. Please try again." };
  }
}

/* ---------------------------------------------------------------------------
   Hosting integration (Vercel Domains API) — only marks "connected" when the
   hosting provider confirms the domain is attached and its DNS is configured.
--------------------------------------------------------------------------- */
type HostingCheck = { configured: boolean; connected: boolean; ssl: SslStatus; error: string | null };

async function checkHosting(domain: string): Promise<HostingCheck> {
  const token = (process.env.VERCEL_API_TOKEN ?? "").trim();
  const project = (process.env.VERCEL_PROJECT_ID ?? "").trim();
  if (!token || !project) return { configured: false, connected: false, ssl: "pending", error: null };

  const team = (process.env.VERCEL_TEAM_ID ?? "").trim();
  const qs = team ? `?teamId=${encodeURIComponent(team)}` : "";
  const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };

  try {
    const attach = await fetch(`https://api.vercel.com/v10/projects/${encodeURIComponent(project)}/domains${qs}`, {
      method: "POST",
      headers,
      body: JSON.stringify({ name: domain }),
      cache: "no-store",
    });
    if (!attach.ok) {
      const body = (await attach.json().catch(() => null)) as { error?: { code?: string; message?: string } } | null;
      const code = body?.error?.code ?? "";
      if (code === "domain_already_in_use" || attach.status === 403 || attach.status === 401) {
        return {
          configured: true,
          connected: false,
          ssl: "error",
          error: body?.error?.message || "Hosting could not attach this domain to the platform.",
        };
      }
      if (attach.status !== 409) {
        return {
          configured: true,
          connected: false,
          ssl: "pending",
          error: body?.error?.message || `Hosting could not attach the domain (HTTP ${attach.status}).`,
        };
      }
    }

    const configRes = await fetch(`https://api.vercel.com/v6/domains/${encodeURIComponent(domain)}/config${qs}`, {
      headers,
      cache: "no-store",
    });
    if (!configRes.ok) {
      return {
        configured: true,
        connected: false,
        ssl: "pending",
        error: `Hosting could not read the domain configuration (HTTP ${configRes.status}).`,
      };
    }
    const config = (await configRes.json().catch(() => null)) as { configuredBy?: string | null; misconfigured?: boolean } | null;

    const domainRes = await fetch(
      `https://api.vercel.com/v9/projects/${encodeURIComponent(project)}/domains/${encodeURIComponent(domain)}${qs}`,
      { headers, cache: "no-store" },
    );
    const domainInfo = domainRes.ok
      ? ((await domainRes.json().catch(() => null)) as { verified?: boolean } | null)
      : null;

    if (config?.misconfigured) {
      return {
        configured: true,
        connected: false,
        ssl: "error",
        error: `The DNS records for ${domain} do not match the hosting configuration yet.`,
      };
    }
    if (config?.configuredBy && domainInfo?.verified !== false) {
      return { configured: true, connected: true, ssl: "active", error: null };
    }
    return { configured: true, connected: false, ssl: "pending", error: null };
  } catch {
    return {
      configured: true,
      connected: false,
      ssl: "pending",
      error: "The hosting provider could not be reached. Please try again shortly.",
    };
  }
}

/* ---------------------------------------------------------------------------
   Check connection: verifies the TXT record, then asks hosting to confirm
--------------------------------------------------------------------------- */
export async function checkDomain(input: { projectId: string }): Promise<DomainActionResult> {
  const ctx = await ownerContext(input.projectId);
  if (!ctx.ok) return { ok: false, error: ctx.error };

  const existing = await loadDomain(ctx.projectId);
  if (!existing) return { ok: false, error: "Enter and save a domain first." };

  let txtOk = false;
  const notFoundNote =
    "Verification record not found yet. Add the TXT record shown below and allow a few minutes for DNS to update.";
  try {
    const records = await resolveTxt(verificationRecordName(existing.domain));
    const expected = verificationRecordValue(existing.verificationToken);
    txtOk = records.some((parts) => parts.join("").trim() === expected);
  } catch {
    txtOk = false;
  }

  const nowIso = new Date().toISOString();
  let status: DomainStatus = "pending";
  let sslStatus: SslStatus = "pending";
  let error: string | null = notFoundNote;
  let message: string;

  if (!txtOk) {
    // Keep a previously connected domain connected — DNS lookups can be transient.
    if (existing.status === "connected") {
      status = "connected";
      sslStatus = existing.sslStatus;
      error = null;
      message = "Your domain is connected and serving your website.";
    } else if (existing.status === "verified") {
      status = "verified";
      sslStatus = existing.sslStatus === "active" ? "active" : "pending";
      message = notFoundNote;
    } else {
      status = "pending";
      sslStatus = "pending";
      message = notFoundNote;
    }
  } else {
    const hosting = await checkHosting(existing.domain);
    if (!hosting.configured) {
      status = "verified";
      sslStatus = "pending";
      error = null;
      message = `Domain verified. Hosting connection is not enabled on this deployment yet, so ${existing.domain} is not live yet.`;
    } else if (hosting.connected) {
      status = "connected";
      sslStatus = "active";
      error = null;
      message = `Success — ${existing.domain} is connected with SSL active.`;
    } else {
      status = "verified";
      sslStatus = hosting.ssl;
      error = hosting.error;
      message =
        hosting.error ??
        "Domain verified. DNS has not fully propagated to hosting yet — check again in a few minutes.";
    }
  }

  const verifiedAt = txtOk ? existing.verifiedAt ?? nowIso : existing.verifiedAt;

  try {
    const admin = createSupabaseAdminClient();
    const { error: updateError } = await admin
      .from("domains")
      .update({
        status,
        ssl_status: sslStatus,
        verified_at: verifiedAt,
        last_checked_at: nowIso,
        error,
      })
      .eq("id", existing.id)
      .eq("owner_id", ctx.userId);
    if (updateError) return { ok: false, error: "The connection check could not be saved. Please try again." };
    return { ok: true, status, message };
  } catch {
    return { ok: false, error: "The connection check could not be saved. Please try again." };
  }
}

export async function removeDomain(input: { projectId: string }): Promise<DomainActionResult> {
  const ctx = await ownerContext(input.projectId);
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
    const admin = createSupabaseAdminClient();
    const { error } = await admin.from("domains").delete().eq("project_id", ctx.projectId).eq("owner_id", ctx.userId);
    if (error) return { ok: false, error: "The domain could not be removed. Please try again." };
    return { ok: true, message: "Domain removed." };
  } catch {
    return { ok: false, error: "The domain could not be removed. Please try again." };
  }
}
