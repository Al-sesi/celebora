import "server-only";

import { normalizeRole, type AdminRole } from "@/lib/admin-permissions";
import { entitlementsFromPlan, type Entitlements } from "@/lib/packages";
import { withComplimentaryPlan } from "@/lib/complimentary";
import { getPlatformSettings, listPackages } from "@/lib/packages-server";
import { draftStorageLimitBytesFromMb } from "@/lib/drafts";
import { countDiscountUses } from "@/lib/payments-server";
import { isUuid } from "@/lib/projects-server";
import { signStoragePaths } from "@/lib/public-site";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { getTemplate } from "@/lib/templates";

/* ---------------------------------------------------------------------------
   Shared helpers
--------------------------------------------------------------------------- */

/** Strips PostgREST filter syntax characters from free-text search input. */
export function cleanSearch(value: unknown): string {
  return String(value ?? "")
    .trim()
    .replace(/[^a-zA-Z0-9@._+\- ]/g, "")
    .slice(0, 80);
}

function str(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function dateParam(value: unknown): string {
  if (typeof value !== "string") return "";
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : "";
}

function isoDayStart(day: string): string {
  return new Date(`${day}T00:00:00.000Z`).toISOString();
}

function isoDayEnd(day: string): string {
  return new Date(`${day}T23:59:59.999Z`).toISOString();
}

type PrevPage = { id: string; full_name?: string | null; role?: string | null };

async function authUserMap(): Promise<Map<string, { email: string; lastSignInAt: string | null; createdAt: string; confirmed: boolean }>> {
  const map = new Map<string, { email: string; lastSignInAt: string | null; createdAt: string; confirmed: boolean }>();
  try {
    const admin = createSupabaseAdminClient();
    for (let page = 1; page <= 10; page++) {
      const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
      if (error || !data?.users || data.users.length === 0) break;
      for (const user of data.users) {
        map.set(user.id, {
          email: user.email ?? "",
          lastSignInAt: user.last_sign_in_at ?? null,
          createdAt: user.created_at ?? "",
          confirmed: Boolean(user.email_confirmed_at),
        });
      }
      if (data.users.length < 1000) break;
    }
  } catch {
    // Caller degrades to profile-only data.
  }
  return map;
}

async function profileNameMap(): Promise<Map<string, { name: string; role: string }>> {
  const map = new Map<string, { name: string; role: string }>();
  try {
    const admin = createSupabaseAdminClient();
    const { data } = await admin.from("profiles").select("id, full_name, role").limit(5000);
    for (const row of (data ?? []) as PrevPage[]) {
      map.set(row.id, { name: row.full_name ?? "", role: row.role ?? "user" });
    }
  } catch {
    // Names fall back to "Member".
  }
  return map;
}

/* ---------------------------------------------------------------------------
   Users
--------------------------------------------------------------------------- */

export type AdminUserRow = {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: AdminRole;
  suspendedAt: string | null;
  plan: string;
  planStatus: string;
  planStartedAt: string | null;
  planExpiresAt: string | null;
  createdAt: string;
  lastSignInAt: string | null;
  confirmed: boolean;
};

type ProfileRow = {
  id: string;
  full_name?: string | null;
  phone?: string | null;
  role?: string | null;
  suspended_at?: string | null;
  plan?: string | null;
  plan_status?: string | null;
  plan_started_at?: string | null;
  plan_expires_at?: string | null;
  created_at?: string | null;
};

export async function listAdminUsers(): Promise<AdminUserRow[]> {
  try {
    const admin = createSupabaseAdminClient();
    const [auth, profilesRes] = await Promise.all([
      authUserMap(),
      admin
        .from("profiles")
        .select("id, full_name, phone, role, suspended_at, plan, plan_status, plan_started_at, plan_expires_at, created_at")
        .order("created_at", { ascending: false })
        .limit(5000),
    ]);
    const rows = new Map<string, AdminUserRow>();
    for (const profile of (profilesRes.data ?? []) as ProfileRow[]) {
      const authUser = auth.get(profile.id);
      rows.set(profile.id, {
        id: profile.id,
        email: authUser?.email ?? "",
        fullName: profile.full_name ?? "",
        phone: profile.phone ?? null,
        role: normalizeRole(profile.role),
        suspendedAt: profile.suspended_at ?? null,
        plan: profile.plan ?? "none",
        planStatus: profile.plan_status ?? "none",
        planStartedAt: profile.plan_started_at ?? null,
        planExpiresAt: profile.plan_expires_at ?? null,
        createdAt: profile.created_at ?? authUser?.createdAt ?? "",
        lastSignInAt: authUser?.lastSignInAt ?? null,
        confirmed: authUser?.confirmed ?? false,
      });
    }
    for (const [id, authUser] of auth) {
      if (rows.has(id)) continue;
      rows.set(id, {
        id,
        email: authUser.email,
        fullName: "",
        phone: null,
        role: "user",
        suspendedAt: null,
        plan: "none",
        planStatus: "none",
        planStartedAt: null,
        planExpiresAt: null,
        createdAt: authUser.createdAt,
        lastSignInAt: authUser.lastSignInAt,
        confirmed: authUser.confirmed,
      });
    }
    return Array.from(rows.values()).sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0));
  } catch {
    return [];
  }
}

export type AdminProjectRow = {
  id: string;
  ownerId: string;
  ownerName: string;
  ownerEmail: string;
  title: string;
  slug: string | null;
  status: "draft" | "published";
  templateSlug: string;
  category: string;
  occasionSlug: string;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
};

type ProjectRow = {
  id: string;
  owner_id: string;
  title?: string | null;
  slug?: string | null;
  occasion_category?: string | null;
  occasion_slug?: string | null;
  template_slug?: string | null;
  status?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  published_at?: string | null;
};

export async function listAdminProjects(): Promise<AdminProjectRow[]> {
  try {
    const admin = createSupabaseAdminClient();
    const [projectsRes, names, auth] = await Promise.all([
      admin
        .from("projects")
        .select("id, owner_id, title, slug, occasion_category, occasion_slug, template_slug, status, created_at, updated_at, published_at")
        .order("updated_at", { ascending: false })
        .limit(3000),
      profileNameMap(),
      authUserMap(),
    ]);
    return ((projectsRes.data ?? []) as ProjectRow[]).map((row) => ({
      id: row.id,
      ownerId: row.owner_id,
      ownerName: names.get(row.owner_id)?.name ?? "",
      ownerEmail: auth.get(row.owner_id)?.email ?? "",
      title: row.title ?? "Untitled celebration",
      slug: row.slug ?? null,
      status: row.status === "published" ? "published" : "draft",
      templateSlug: row.template_slug ?? "",
      category: row.occasion_category ?? "",
      occasionSlug: row.occasion_slug ?? "",
      createdAt: row.created_at ?? "",
      updatedAt: row.updated_at ?? "",
      publishedAt: row.published_at ?? null,
    }));
  } catch {
    return [];
  }
}

export type AdminUserDetail = {
  user: AdminUserRow | null;
  projects: AdminProjectRow[];
  transactions: AdminTransaction[];
  activity: { id: string; action: string; detail: string; projectId: string | null; createdAt: string }[];
  superAdminCount: number;
};

export async function getAdminUserDetail(userId: string): Promise<AdminUserDetail> {
  const empty: AdminUserDetail = { user: null, projects: [], transactions: [], activity: [], superAdminCount: 0 };
  if (!isUuid(userId)) return empty;
  try {
    const admin = createSupabaseAdminClient();
    const [allUsers, projectsRes, txRes, activityRes, superRes, profileRes, authRes] = await Promise.all([
      listAdminUsers(),
      admin
        .from("projects")
        .select("id, owner_id, title, slug, occasion_category, occasion_slug, template_slug, status, created_at, updated_at, published_at")
        .eq("owner_id", userId)
        .order("updated_at", { ascending: false })
        .limit(200),
      admin.from("transactions").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(200),
      admin.from("activity_log").select("id, action, detail, project_id, created_at").eq("owner_id", userId).order("created_at", { ascending: false }).limit(40),
      admin.from("profiles").select("id", { count: "exact", head: true }).eq("role", "super_admin"),
      admin.from("profiles").select("id, full_name, phone, role, suspended_at, plan, plan_status, plan_started_at, plan_expires_at, created_at").eq("id", userId).maybeSingle(),
      admin.auth.admin.getUserById(userId),
    ]);

    let user = allUsers.find((u) => u.id === userId) ?? null;
    if (!user) {
      const profile = profileRes.data as ProfileRow | null;
      const authUser = authRes.data?.user;
      if (!profile && !authUser) return { ...empty, superAdminCount: superRes.count ?? 0 };
      user = {
        id: userId,
        email: authUser?.email ?? "",
        fullName: profile?.full_name ?? "",
        phone: profile?.phone ?? null,
        role: normalizeRole(profile?.role),
        suspendedAt: profile?.suspended_at ?? null,
        plan: profile?.plan ?? "none",
        planStatus: profile?.plan_status ?? "none",
        planStartedAt: profile?.plan_started_at ?? null,
        planExpiresAt: profile?.plan_expires_at ?? null,
        createdAt: profile?.created_at ?? authUser?.created_at ?? "",
        lastSignInAt: authUser?.last_sign_in_at ?? null,
        confirmed: Boolean(authUser?.email_confirmed_at),
      };
    }

    return {
      user,
      projects: ((projectsRes.data ?? []) as ProjectRow[]).map((row) => ({
        id: row.id,
        ownerId: row.owner_id,
        ownerName: user?.fullName ?? "",
        ownerEmail: user?.email ?? "",
        title: row.title ?? "Untitled celebration",
        slug: row.slug ?? null,
        status: row.status === "published" ? "published" : "draft",
        templateSlug: row.template_slug ?? "",
        category: row.occasion_category ?? "",
        occasionSlug: row.occasion_slug ?? "",
        createdAt: row.created_at ?? "",
        updatedAt: row.updated_at ?? "",
        publishedAt: row.published_at ?? null,
      })),
      transactions: ((txRes.data ?? []) as Record<string, unknown>[]).map(toAdminTransaction),
      activity: ((activityRes.data ?? []) as Record<string, unknown>[]).map((row) => ({
        id: String(row.id ?? ""),
        action: String(row.action ?? ""),
        detail: String(row.detail ?? ""),
        projectId: typeof row.project_id === "string" ? row.project_id : null,
        createdAt: String(row.created_at ?? ""),
      })),
      superAdminCount: superRes.count ?? 0,
    };
  } catch {
    return empty;
  }
}

/* ---------------------------------------------------------------------------
   Transactions & revenue
--------------------------------------------------------------------------- */

export type AdminTransaction = {
  id: string;
  reference: string;
  userId: string;
  projectId: string | null;
  packageSlug: string;
  packageName: string;
  amountMinor: number;
  currency: string;
  status: string;
  channel: string | null;
  discountCode: string | null;
  discountAmountMinor: number;
  customerEmail: string | null;
  authorizationUrl: string | null;
  gatewayResponse: Record<string, unknown>;
  metadata: Record<string, unknown>;
  paidAt: string | null;
  verifiedAt: string | null;
  createdAt: string;
};

function toAdminTransaction(row: Record<string, unknown>): AdminTransaction {
  return {
    id: String(row.id ?? ""),
    reference: String(row.reference ?? ""),
    userId: String(row.user_id ?? ""),
    projectId: typeof row.project_id === "string" ? row.project_id : null,
    packageSlug: String(row.package_slug ?? ""),
    packageName: String(row.package_name ?? ""),
    amountMinor: Math.max(0, Number(row.amount_minor) || 0),
    currency: String(row.currency ?? "NGN"),
    status: String(row.status ?? "pending"),
    channel: typeof row.channel === "string" ? row.channel : null,
    discountCode: typeof row.discount_code === "string" ? row.discount_code : null,
    discountAmountMinor: Math.max(0, Number(row.discount_amount_minor) || 0),
    customerEmail: typeof row.customer_email === "string" ? row.customer_email : null,
    authorizationUrl: typeof row.authorization_url === "string" ? row.authorization_url : null,
    gatewayResponse: row.gateway_response && typeof row.gateway_response === "object" ? (row.gateway_response as Record<string, unknown>) : {},
    metadata: row.metadata && typeof row.metadata === "object" ? (row.metadata as Record<string, unknown>) : {},
    paidAt: typeof row.paid_at === "string" ? row.paid_at : null,
    verifiedAt: typeof row.verified_at === "string" ? row.verified_at : null,
    createdAt: String(row.created_at ?? ""),
  };
}

export const TX_STATUSES = ["success", "pending", "failed", "abandoned", "refunded"] as const;

export type TransactionFilters = {
  q: string;
  status: string;
  packageSlug: string;
  from: string;
  to: string;
};

export function parseTransactionFilters(params: Record<string, string | string[] | undefined>): TransactionFilters {
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  const statusRaw = str(first(params.status)).toLowerCase();
  return {
    q: cleanSearch(first(params.q)),
    status: (TX_STATUSES as readonly string[]).includes(statusRaw) ? statusRaw : "",
    packageSlug: cleanSearch(first(params.package)).toLowerCase(),
    from: dateParam(first(params.from)),
    to: dateParam(first(params.to)),
  };
}

export function transactionFiltersQuery(filters: TransactionFilters): string {
  const query = new URLSearchParams();
  if (filters.q) query.set("q", filters.q);
  if (filters.status) query.set("status", filters.status);
  if (filters.packageSlug) query.set("package", filters.packageSlug);
  if (filters.from) query.set("from", filters.from);
  if (filters.to) query.set("to", filters.to);
  return query.toString();
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function applyTxFilters(query: any, filters: TransactionFilters): any {
  if (filters.status) query = query.eq("status", filters.status);
  if (filters.packageSlug) query = query.eq("package_slug", filters.packageSlug);
  if (filters.from) query = query.gte("created_at", isoDayStart(filters.from));
  if (filters.to) query = query.lte("created_at", isoDayEnd(filters.to));
  if (filters.q) {
    const q = filters.q;
    query = query.or(`reference.ilike.%${q}%,customer_email.ilike.%${q}%,package_name.ilike.%${q}%`);
  }
  return query;
}

export async function listAdminTransactions(filters: TransactionFilters, limit = 100): Promise<AdminTransaction[]> {
  try {
    const admin = createSupabaseAdminClient();
    const query = applyTxFilters(admin.from("transactions").select("*"), filters)
      .order("created_at", { ascending: false })
      .limit(Math.min(Math.max(limit, 1), 500));
    const { data, error } = await query;
    if (error || !Array.isArray(data)) return [];
    return (data as Record<string, unknown>[]).map(toAdminTransaction);
  } catch {
    return [];
  }
}

export type TransactionSummary = {
  total: number;
  byStatus: Record<string, number>;
  revenueByCurrency: Record<string, number>;
  refundedByCurrency: Record<string, number>;
  discountByCurrency: Record<string, number>;
};

export async function summariseAdminTransactions(filters: TransactionFilters): Promise<TransactionSummary> {
  const summary: TransactionSummary = { total: 0, byStatus: {}, revenueByCurrency: {}, refundedByCurrency: {}, discountByCurrency: {} };
  try {
    const admin = createSupabaseAdminClient();
    const PAGE = 1000;
    for (let offset = 0; offset < 50000; offset += PAGE) {
      const query = applyTxFilters(admin.from("transactions").select("status, amount_minor, currency, discount_amount_minor"), filters)
        .order("created_at", { ascending: false })
        .range(offset, offset + PAGE - 1);
      const { data, error } = await query;
      if (error || !Array.isArray(data) || data.length === 0) break;
      for (const row of data as Record<string, unknown>[]) {
        const status = String(row.status ?? "pending");
        const currency = String(row.currency ?? "NGN").toUpperCase();
        const amount = Math.max(0, Number(row.amount_minor) || 0);
        summary.total += 1;
        summary.byStatus[status] = (summary.byStatus[status] ?? 0) + 1;
        if (status === "success") {
          summary.revenueByCurrency[currency] = (summary.revenueByCurrency[currency] ?? 0) + amount;
          const discount = Math.max(0, Number(row.discount_amount_minor) || 0);
          if (discount > 0) summary.discountByCurrency[currency] = (summary.discountByCurrency[currency] ?? 0) + discount;
        }
        if (status === "refunded") {
          summary.refundedByCurrency[currency] = (summary.refundedByCurrency[currency] ?? 0) + amount;
        }
      }
      if (data.length < PAGE) break;
    }
    return summary;
  } catch {
    return summary;
  }
}

/* ---------------------------------------------------------------------------
   Reports
--------------------------------------------------------------------------- */

export type AdminReportRow = {
  id: string;
  projectId: string;
  projectTitle: string;
  projectSlug: string | null;
  ownerName: string;
  projectPublished: boolean;
  reason: string;
  detail: string | null;
  reporterEmail: string | null;
  status: string;
  createdAt: string;
  resolvedAt: string | null;
};

export async function listAdminReports(): Promise<AdminReportRow[]> {
  try {
    const admin = createSupabaseAdminClient();
    const [reportsRes, projectsRes, names] = await Promise.all([
      admin.from("reports").select("*").order("created_at", { ascending: false }).limit(500),
      admin.from("projects").select("id, title, slug, status, owner_id").limit(3000),
      profileNameMap(),
    ]);
    const projectMap = new Map<string, { title: string; slug: string | null; status: string; ownerId: string }>();
    for (const row of (projectsRes.data ?? []) as Record<string, unknown>[]) {
      projectMap.set(String(row.id), {
        title: String(row.title ?? "Untitled celebration"),
        slug: typeof row.slug === "string" ? row.slug : null,
        status: String(row.status ?? "draft"),
        ownerId: String(row.owner_id ?? ""),
      });
    }
    return ((reportsRes.data ?? []) as Record<string, unknown>[]).map((row) => {
      const project = projectMap.get(String(row.project_id));
      return {
        id: String(row.id ?? ""),
        projectId: String(row.project_id ?? ""),
        projectTitle: project?.title ?? "Untitled celebration",
        projectSlug: project?.slug ?? null,
        ownerName: project ? names.get(project.ownerId)?.name ?? "" : "",
        projectPublished: project?.status === "published",
        reason: String(row.reason ?? ""),
        detail: typeof row.detail === "string" ? row.detail : null,
        reporterEmail: typeof row.reporter_email === "string" ? row.reporter_email : null,
        status: String(row.status ?? "open"),
        createdAt: String(row.created_at ?? ""),
        resolvedAt: typeof row.resolved_at === "string" ? row.resolved_at : null,
      };
    });
  } catch {
    return [];
  }
}

/* ---------------------------------------------------------------------------
   Storage & media moderation
--------------------------------------------------------------------------- */

export type AdminMediaRow = {
  id: string;
  projectId: string;
  projectTitle: string;
  ownerId: string;
  ownerName: string;
  kind: string;
  source: string;
  status: string;
  storagePath: string;
  thumbPath: string | null;
  sizeBytes: number;
  caption: string | null;
  contributorName: string | null;
  createdAt: string;
};

export async function listPendingGuestMedia(): Promise<AdminMediaRow[]> {
  try {
    const admin = createSupabaseAdminClient();
    const [mediaRes, projectsRes, names] = await Promise.all([
      admin
        .from("media")
        .select("id, project_id, owner_id, kind, source, status, storage_path, thumb_path, size_bytes, caption, contributor_name, created_at")
        .eq("source", "guest")
        .eq("status", "pending")
        .order("created_at", { ascending: true })
        .limit(200),
      admin.from("projects").select("id, title").limit(3000),
      profileNameMap(),
    ]);
    const titles = new Map<string, string>();
    for (const row of (projectsRes.data ?? []) as Record<string, unknown>[]) {
      titles.set(String(row.id), String(row.title ?? "Untitled celebration"));
    }
    return ((mediaRes.data ?? []) as Record<string, unknown>[]).map((row) => ({
      id: String(row.id ?? ""),
      projectId: String(row.project_id ?? ""),
      projectTitle: titles.get(String(row.project_id)) ?? "Untitled celebration",
      ownerId: String(row.owner_id ?? ""),
      ownerName: names.get(String(row.owner_id))?.name ?? "",
      kind: String(row.kind ?? "image"),
      source: String(row.source ?? "guest"),
      status: String(row.status ?? "pending"),
      storagePath: String(row.storage_path ?? ""),
      thumbPath: typeof row.thumb_path === "string" ? row.thumb_path : null,
      sizeBytes: Math.max(0, Number(row.size_bytes) || 0),
      caption: typeof row.caption === "string" ? row.caption : null,
      contributorName: typeof row.contributor_name === "string" ? row.contributor_name : null,
      createdAt: String(row.created_at ?? ""),
    }));
  } catch {
    return [];
  }
}

export type UserStorageRow = {
  userId: string;
  name: string;
  email: string;
  planLabel: string;
  planActive: boolean;
  usedBytes: number;
  imageBytes: number;
  videoBytes: number;
  otherBytes: number;
  fileCount: number;
  limitBytes: number;
  percent: number;
};

type OwnerStorageUsage = { imageBytes: number; videoBytes: number; otherBytes: number; fileCount: number };

function nonNegBytes(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : 0;
}

function parseOwnerStorageUsage(data: unknown): Map<string, OwnerStorageUsage> {
  const map = new Map<string, OwnerStorageUsage>();
  if (!Array.isArray(data)) return map;
  for (const raw of data as Record<string, unknown>[]) {
    const ownerId = typeof raw.owner_id === "string" ? raw.owner_id : "";
    if (!ownerId) continue;
    map.set(ownerId, {
      imageBytes: nonNegBytes(raw.image_bytes),
      videoBytes: nonNegBytes(raw.video_bytes),
      otherBytes: nonNegBytes(raw.other_bytes),
      fileCount: nonNegBytes(raw.file_count),
    });
  }
  return map;
}

export type AdminStorageOverview = {
  totalBytes: number;
  totalFiles: number;
  imageBytes: number;
  videoBytes: number;
  guestPendingCount: number;
  perUser: UserStorageRow[];
  nearing: UserStorageRow[];
  overLimit: UserStorageRow[];
};

type MediaLite = { owner_id: string; size_bytes: number; kind: string; source: string; status: string };

async function fetchAllMediaLite(): Promise<MediaLite[]> {
  const admin = createSupabaseAdminClient();
  const out: MediaLite[] = [];
  for (let offset = 0; offset < 50000; offset += 1000) {
    const { data, error } = await admin
      .from("media")
      .select("owner_id, size_bytes, kind, source, status")
      .range(offset, offset + 999);
    if (error || !Array.isArray(data) || data.length === 0) break;
    for (const row of data as Record<string, unknown>[]) {
      out.push({
        owner_id: String(row.owner_id ?? ""),
        size_bytes: Math.max(0, Number(row.size_bytes) || 0),
        kind: String(row.kind ?? "image"),
        source: String(row.source ?? "owner"),
        status: String(row.status ?? "approved"),
      });
    }
    if (data.length < 1000) break;
  }
  return out;
}

export async function getAdminStorageOverview(): Promise<AdminStorageOverview> {
  const empty: AdminStorageOverview = {
    totalBytes: 0,
    totalFiles: 0,
    imageBytes: 0,
    videoBytes: 0,
    guestPendingCount: 0,
    perUser: [],
    nearing: [],
    overLimit: [],
  };
  try {
    const admin = createSupabaseAdminClient();
    const [media, profilesRes, packages, auth, usageRes, settings] = await Promise.all([
      fetchAllMediaLite(),
      admin
        .from("profiles")
        .select("id, full_name, plan, plan_status, plan_started_at, plan_expires_at")
        .limit(5000),
      listPackages(),
      authUserMap(),
      // Actual stored bytes per owner, straight from Supabase Storage (includes avatars, covers, event photos and thumbnails).
      Promise.resolve(admin.rpc("storage_usage_by_owner")).catch(() => ({ data: null, error: true })),
      getPlatformSettings(),
    ]);
    const draftLimitBytes = draftStorageLimitBytesFromMb(settings.draftStorageLimitMb);

    const storageUsage = usageRes && !usageRes.error ? parseOwnerStorageUsage(usageRes.data) : null;

    const mediaByUser = new Map<string, OwnerStorageUsage>();
    let mediaTotalBytes = 0;
    let mediaImageBytes = 0;
    let mediaVideoBytes = 0;
    let guestPendingCount = 0;
    for (const item of media) {
      mediaTotalBytes += item.size_bytes;
      if (item.kind === "video") mediaVideoBytes += item.size_bytes;
      else mediaImageBytes += item.size_bytes;
      if (item.source === "guest" && item.status === "pending") guestPendingCount += 1;
      const entry = mediaByUser.get(item.owner_id) ?? { imageBytes: 0, videoBytes: 0, otherBytes: 0, fileCount: 0 };
      if (item.kind === "video") entry.videoBytes += item.size_bytes;
      else entry.imageBytes += item.size_bytes;
      entry.fileCount += 1;
      mediaByUser.set(item.owner_id, entry);
    }

    let totalBytes = mediaTotalBytes;
    let imageBytes = mediaImageBytes;
    let videoBytes = mediaVideoBytes;
    if (storageUsage) {
      totalBytes = 0;
      imageBytes = 0;
      videoBytes = 0;
      for (const usage of storageUsage.values()) {
        imageBytes += usage.imageBytes;
        videoBytes += usage.videoBytes;
        totalBytes += usage.imageBytes + usage.videoBytes + usage.otherBytes;
      }
    }

    const profMap = new Map<string, { name: string; plan: string; plan_status: string; plan_started_at: string | null; plan_expires_at: string | null }>();
    for (const row of (profilesRes.data ?? []) as Record<string, unknown>[]) {
      profMap.set(String(row.id), {
        name: String(row.full_name ?? ""),
        plan: String(row.plan ?? "none"),
        plan_status: String(row.plan_status ?? "none"),
        plan_started_at: typeof row.plan_started_at === "string" ? row.plan_started_at : null,
        plan_expires_at: typeof row.plan_expires_at === "string" ? row.plan_expires_at : null,
      });
    }
    for (const ownerId of mediaByUser.keys()) {
      if (!profMap.has(ownerId)) {
        profMap.set(ownerId, { name: "", plan: "none", plan_status: "none", plan_started_at: null, plan_expires_at: null });
      }
    }
    if (storageUsage) {
      for (const ownerId of storageUsage.keys()) {
        if (!profMap.has(ownerId)) {
          profMap.set(ownerId, { name: "", plan: "none", plan_status: "none", plan_started_at: null, plan_expires_at: null });
        }
      }
    }

    const zeroUsage: OwnerStorageUsage = { imageBytes: 0, videoBytes: 0, otherBytes: 0, fileCount: 0 };
    const perUser: UserStorageRow[] = [];
    for (const [userId, profile] of profMap) {
      const usage = (storageUsage ? storageUsage.get(userId) : mediaByUser.get(userId)) ?? zeroUsage;
      const used = usage.imageBytes + usage.videoBytes + usage.otherBytes;
      if (used === 0) continue;
      const entitlements: Entitlements = entitlementsFromPlan(
        withComplimentaryPlan(profile, auth.get(userId)?.email, packages),
        packages,
      );
      const limit = entitlements.active ? entitlements.storageLimitBytes : draftLimitBytes;
      perUser.push({
        userId,
        name: profile.name,
        email: auth.get(userId)?.email ?? "",
        planLabel: entitlements.active ? entitlements.planName : "No active package",
        planActive: entitlements.active,
        usedBytes: used,
        imageBytes: usage.imageBytes,
        videoBytes: usage.videoBytes,
        otherBytes: usage.otherBytes,
        fileCount: usage.fileCount,
        limitBytes: limit,
        percent: limit > 0 ? Math.round((used / limit) * 100) : 0,
      });
    }
    perUser.sort((a, b) => b.usedBytes - a.usedBytes);

    return {
      totalBytes,
      totalFiles: media.length,
      imageBytes,
      videoBytes,
      guestPendingCount,
      perUser,
      nearing: perUser.filter((u) => u.percent >= 80 && u.percent < 100),
      overLimit: perUser.filter((u) => u.percent >= 100),
    };
  } catch {
    return empty;
  }
}

/* ---------------------------------------------------------------------------
   Templates (raw admin rows)
--------------------------------------------------------------------------- */

export type AdminTemplateRow = {
  id: string;
  slug: string;
  name: string;
  style: string;
  baseSlug: string;
  description: string;
  features: string[];
  imagePath: string;
  imagePreview: string;
  accent: string;
  categories: string[];
  packageSlugs: string[];
  active: boolean;
  featured: boolean;
  sortOrder: number;
};

export async function listAdminTemplates(): Promise<AdminTemplateRow[]> {
  try {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("templates")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });
    if (error || !Array.isArray(data)) return [];
    const rows = data as Record<string, unknown>[];
    const paths = rows
      .map((row) => (typeof row.image_url === "string" ? row.image_url : ""))
      .filter((value) => value && !/^(https?:\/\/|\/|data:|blob:)/i.test(value));
    let signed: Record<string, string> = {};
    if (paths.length > 0) {
      try {
        signed = await signStoragePaths(paths);
      } catch {
        signed = {};
      }
    }
    return rows.map((row) => {
      const baseSlug = str(row.base_slug) || str(row.slug);
      const base = getTemplate(baseSlug);
      const rawImage = str(row.image_url);
      const imagePreview = rawImage
        ? /^(https?:\/\/|\/|data:|blob:)/i.test(rawImage)
          ? rawImage
          : signed[rawImage] ?? base.image
        : base.image;
      return {
        id: String(row.id ?? ""),
        slug: str(row.slug),
        name: str(row.name),
        style: str(row.style) || base.style,
        baseSlug,
        description: str(row.description) || base.description,
        features: Array.isArray(row.features) ? (row.features as unknown[]).map(String).filter(Boolean) : [],
        imagePath: rawImage,
        imagePreview,
        accent: str(row.accent) || base.accent,
        categories: Array.isArray(row.categories) ? (row.categories as unknown[]).map(String).filter(Boolean) : [],
        packageSlugs: Array.isArray(row.package_slugs) ? (row.package_slugs as unknown[]).map(String).filter(Boolean) : [],
        active: row.active !== false,
        featured: Boolean(row.featured),
        sortOrder: Number(row.sort_order) || 0,
      };
    });
  } catch {
    return [];
  }
}

/* ---------------------------------------------------------------------------
   Discounts
--------------------------------------------------------------------------- */

export type AdminDiscountRow = {
  id: string;
  code: string;
  description: string;
  type: "percent" | "fixed";
  value: number;
  startsAt: string | null;
  expiresAt: string | null;
  maxUses: number | null;
  uses: number;
  confirmedUses: number;
  packageSlugs: string[];
  active: boolean;
  createdAt: string;
};

export async function listAdminDiscounts(): Promise<AdminDiscountRow[]> {
  try {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin.from("discounts").select("*").order("created_at", { ascending: false }).limit(300);
    if (error || !Array.isArray(data)) return [];
    const rows = data as Record<string, unknown>[];
    const confirmed = await Promise.all(rows.map((row) => countDiscountUses(String(row.id ?? ""))));
    return rows.map((row, index) => ({
      id: String(row.id ?? ""),
      code: str(row.code),
      description: str(row.description),
      type: row.type === "fixed" ? "fixed" : "percent",
      value: Math.max(0, Number(row.value) || 0),
      startsAt: typeof row.starts_at === "string" ? row.starts_at : null,
      expiresAt: typeof row.expires_at === "string" ? row.expires_at : null,
      maxUses: row.max_uses === null || row.max_uses === undefined ? null : Number(row.max_uses) || null,
      uses: Math.max(0, Number(row.uses) || 0),
      confirmedUses: confirmed[index] ?? 0,
      packageSlugs: Array.isArray(row.package_slugs) ? (row.package_slugs as unknown[]).map(String).filter(Boolean) : [],
      active: row.active !== false,
      createdAt: String(row.created_at ?? ""),
    }));
  } catch {
    return [];
  }
}

/* ---------------------------------------------------------------------------
   Promotions
--------------------------------------------------------------------------- */

export type AdminPromotionItemRow = {
  packageSlug: string;
  originalMinor: number;
  discountedMinor: number;
  currency: string;
};

export type AdminPromotionRow = {
  id: string;
  name: string;
  description: string;
  message: string;
  discountType: "percent" | "fixed";
  discountValue: number;
  startsAt: string | null;
  expiresAt: string;
  active: boolean;
  activatedAt: string | null;
  items: AdminPromotionItemRow[];
  createdAt: string;
  updatedAt: string;
};

export async function listAdminPromotions(): Promise<AdminPromotionRow[]> {
  try {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin.from("promotions").select("*").order("created_at", { ascending: false }).limit(300);
    if (error || !Array.isArray(data)) return [];
    const rows = data as Record<string, unknown>[];
    if (rows.length === 0) return [];

    const ids = rows.map((row) => String(row.id ?? ""));
    const { data: itemRows } = await admin
      .from("promotion_packages")
      .select("*")
      .in("promotion_id", ids)
      .order("created_at", { ascending: true });

    const itemsByPromotion = new Map<string, AdminPromotionItemRow[]>();
    for (const item of (itemRows ?? []) as Record<string, unknown>[]) {
      const promotionId = String(item.promotion_id ?? "");
      const list = itemsByPromotion.get(promotionId) ?? [];
      list.push({
        packageSlug: str(item.package_slug),
        originalMinor: Math.max(0, Math.round(Number(item.original_price_minor) || 0)),
        discountedMinor: Math.max(0, Math.round(Number(item.discounted_price_minor) || 0)),
        currency: (str(item.currency) || "NGN").toUpperCase(),
      });
      itemsByPromotion.set(promotionId, list);
    }

    return rows.map((row) => ({
      id: String(row.id ?? ""),
      name: str(row.name),
      description: str(row.description),
      message: str(row.message) || "Limited-Time Offer",
      discountType: row.discount_type === "fixed" ? "fixed" : "percent",
      discountValue: Math.max(0, Math.round(Number(row.value) || 0)),
      startsAt: typeof row.starts_at === "string" ? row.starts_at : null,
      expiresAt: typeof row.expires_at === "string" ? row.expires_at : "",
      active: row.active === true,
      activatedAt: typeof row.activated_at === "string" ? row.activated_at : null,
      items: itemsByPromotion.get(String(row.id ?? "")) ?? [],
      createdAt: String(row.created_at ?? ""),
      updatedAt: String(row.updated_at ?? ""),
    }));
  } catch {
    return [];
  }
}

/* ---------------------------------------------------------------------------
   Email log & audit log
--------------------------------------------------------------------------- */

export type AdminEmailLogRow = {
  id: string;
  toEmail: string;
  template: string;
  subject: string;
  status: string;
  provider: string | null;
  error: string | null;
  createdAt: string;
};

export async function listEmailLog(limit = 40): Promise<AdminEmailLogRow[]> {
  try {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("email_log")
      .select("id, to_email, template, subject, status, provider, error, created_at")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error || !Array.isArray(data)) return [];
    return (data as Record<string, unknown>[]).map((row) => ({
      id: String(row.id ?? ""),
      toEmail: str(row.to_email),
      template: str(row.template),
      subject: str(row.subject),
      status: str(row.status),
      provider: typeof row.provider === "string" ? row.provider : null,
      error: typeof row.error === "string" ? row.error : null,
      createdAt: String(row.created_at ?? ""),
    }));
  } catch {
    return [];
  }
}

export type AdminAuditRow = {
  id: string;
  actorId: string | null;
  actorEmail: string | null;
  actorRole: string | null;
  action: string;
  targetType: string | null;
  targetId: string | null;
  detail: Record<string, unknown>;
  createdAt: string;
};

export async function listAdminAudit(opts: { q?: string; page?: number; perPage?: number } = {}): Promise<{ rows: AdminAuditRow[]; total: number; page: number; pages: number }> {
  const perPage = Math.min(100, Math.max(10, opts.perPage ?? 50));
  const page = Math.max(1, opts.page ?? 1);
  try {
    const admin = createSupabaseAdminClient();
    const q = cleanSearch(opts.q ?? "");
    let query = admin.from("audit_log").select("*", { count: "exact" });
    if (q) query = query.or(`action.ilike.%${q}%,actor_email.ilike.%${q}%,target_type.ilike.%${q}%`);
    const from = (page - 1) * perPage;
    const { data, error, count } = await query.order("created_at", { ascending: false }).range(from, from + perPage - 1);
    if (error || !Array.isArray(data)) return { rows: [], total: 0, page, pages: 1 };
    const total = count ?? 0;
    return {
      rows: (data as Record<string, unknown>[]).map((row) => ({
        id: String(row.id ?? ""),
        actorId: typeof row.actor_id === "string" ? row.actor_id : null,
        actorEmail: typeof row.actor_email === "string" ? row.actor_email : null,
        actorRole: typeof row.actor_role === "string" ? row.actor_role : null,
        action: str(row.action),
        targetType: typeof row.target_type === "string" ? row.target_type : null,
        targetId: typeof row.target_id === "string" ? row.target_id : null,
        detail: row.detail && typeof row.detail === "object" ? (row.detail as Record<string, unknown>) : {},
        createdAt: String(row.created_at ?? ""),
      })),
      total,
      page,
      pages: Math.max(1, Math.ceil(total / perPage)),
    };
  } catch {
    return { rows: [], total: 0, page, pages: 1 };
  }
}

/* ---------------------------------------------------------------------------
   Overview
--------------------------------------------------------------------------- */

export type AdminOverview = {
  users: { total: number; newThisMonth: number; suspended: number; activePlans: number; admins: number };
  websites: { total: number; published: number; drafts: number };
  payments: TransactionSummary;
  storage: { totalBytes: number; totalFiles: number; guestPending: number; nearing: number };
  reportsOpen: number;
  recentUsers: AdminUserRow[];
  recentTransactions: AdminTransaction[];
};

export async function getAdminOverview(): Promise<AdminOverview> {
  try {
    const [users, projects, payments, storage, reports, recentTx] = await Promise.all([
      listAdminUsers(),
      listAdminProjects(),
      summariseAdminTransactions({ q: "", status: "", packageSlug: "", from: "", to: "" }),
      getAdminStorageOverview(),
      listAdminReports(),
      listAdminTransactions({ q: "", status: "", packageSlug: "", from: "", to: "" }, 6),
    ]);
    const monthStart = new Date();
    monthStart.setUTCDate(1);
    monthStart.setUTCHours(0, 0, 0, 0);
    const now = Date.now();
    const activePlans = users.filter((u) => {
      if (u.plan === "none" || !u.plan) return false;
      if (u.planStatus !== "active") return false;
      if (!u.planExpiresAt) return true;
      const exp = new Date(u.planExpiresAt).getTime();
      return Number.isFinite(exp) ? exp > now : true;
    }).length;
    return {
      users: {
        total: users.length,
        newThisMonth: users.filter((u) => u.createdAt && new Date(u.createdAt).getTime() >= monthStart.getTime()).length,
        suspended: users.filter((u) => Boolean(u.suspendedAt)).length,
        activePlans,
        admins: users.filter((u) => u.role !== "user").length,
      },
      websites: {
        total: projects.length,
        published: projects.filter((p) => p.status === "published").length,
        drafts: projects.filter((p) => p.status !== "published").length,
      },
      payments,
      storage: {
        totalBytes: storage.totalBytes,
        totalFiles: storage.totalFiles,
        guestPending: storage.guestPendingCount,
        nearing: storage.nearing.length,
      },
      reportsOpen: reports.filter((r) => r.status === "open").length,
      recentUsers: users.slice(0, 6),
      recentTransactions: recentTx,
    };
  } catch {
    return {
      users: { total: 0, newThisMonth: 0, suspended: 0, activePlans: 0, admins: 0 },
      websites: { total: 0, published: 0, drafts: 0 },
      payments: { total: 0, byStatus: {}, revenueByCurrency: {}, refundedByCurrency: {}, discountByCurrency: {} },
      storage: { totalBytes: 0, totalFiles: 0, guestPending: 0, nearing: 0 },
      reportsOpen: 0,
      recentUsers: [],
      recentTransactions: [],
    };
  }
}
