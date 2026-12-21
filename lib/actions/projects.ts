"use server";

import { createSupabaseAdminClient, createSupabaseServerClient, getAuthUser } from "@/lib/supabase/server";
import { hashPassword } from "@/lib/security";
import { slugify, validateSlug } from "@/lib/slug";
import { normaliseContent, occasionLabel, isOccasionCategorySlug, getOccasionCategory } from "@/lib/occasions";
import { defaultSettingsFor } from "@/lib/templates";
import { buildDefaultContent } from "@/lib/demo";
import { logActivity } from "@/lib/analytics-server";
import { getEntitlementsForUser } from "@/lib/entitlements";
import { canPublishTemplateWithPlan } from "@/lib/publish-access";
import { getPlatformSettings, listPackages } from "@/lib/packages-server";
import { getActivePromotionForPackage } from "@/lib/promotions-server";
import type { PublicPromotionPrice } from "@/lib/promotions";
import { sendEmail } from "@/lib/email";
import { getSiteUrl } from "@/lib/supabase/env";
import { getCatalog } from "@/lib/template-catalog";
import { MEDIA_BUCKET } from "@/lib/media";
import { getOwnerProject, getOwnerSession, isUuid } from "@/lib/projects-server";
import type { SiteContent, SiteSettings } from "@/lib/types";

async function suspendedOwnerError(): Promise<string | null> {
  const session = await getOwnerSession();
  return session?.profile.suspended_at ? "This account is suspended. Please contact support." : null;
}

export type PublishPackageOption = {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  features: string[];
  storageLimitBytes: number;
  priceMinor: number;
  currency: string;
  billingNote: string;
  promo: PublicPromotionPrice | null;
};

export type ProjectActionResult = {
  ok: boolean;
  error?: string;
  id?: string;
  slug?: string;
  reused?: boolean;
  /** Set when publishing requires a verified package; the UI shows the payment popup. */
  code?: "payment_required" | "conflict";
  requiredPackage?: PublishPackageOption;
  updatedAt?: string;
};

function hasRevisionConflict(base: string | null | undefined, server: string | null | undefined): boolean {
  if (!base || !server) return false;
  const baseMs = Date.parse(base);
  const serverMs = Date.parse(server);
  return Number.isFinite(baseMs) && Number.isFinite(serverMs) && serverMs > baseMs;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{2}:\d{2}$/;

/* ---------------------------------------------------------------------------
   Slug helpers
--------------------------------------------------------------------------- */
async function slugTaken(slug: string, excludeId?: string): Promise<boolean> {
  try {
    const admin = createSupabaseAdminClient();
    const { data } = await admin.from("projects").select("id").ilike("slug", slug).limit(5);
    return (data ?? []).some((row: { id: string }) => row.id !== excludeId);
  } catch {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.from("projects").select("id").ilike("slug", slug).limit(5);
    return (data ?? []).some((row: { id: string }) => row.id !== excludeId);
  }
}

async function uniqueSlugFromTitle(title: string, fallback: string): Promise<string> {
  let base = slugify(title || fallback) || "celebration";
  if (validateSlug(base)) {
    const cleaned = base.replace(/[^a-z0-9-]/g, "").slice(0, 40) || "celebration";
    base = validateSlug(cleaned) ? "our-celebration" : cleaned;
  }
  if (!(await slugTaken(base))) return base;
  for (let i = 2; i <= 60; i++) {
    const candidate = `${base.slice(0, 58)}-${i}`;
    if (!validateSlug(candidate) && !(await slugTaken(candidate))) return candidate;
  }
  return `${base.slice(0, 48)}-${Date.now().toString(36)}`;
}

export async function checkSlugAvailability(input: {
  slug: string;
  excludeId?: string;
}): Promise<{ ok: boolean; available: boolean; slug: string; message: string }> {
  const slug = slugify(String(input.slug ?? ""));
  const invalid = validateSlug(slug);
  if (invalid) return { ok: true, available: false, slug, message: invalid };
  try {
    const taken = await slugTaken(slug, input.excludeId);
    return {
      ok: true,
      available: !taken,
      slug,
      message: taken ? "That link is already taken. Try another." : "That link is available.",
    };
  } catch {
    return { ok: true, available: false, slug, message: "Availability could not be checked right now." };
  }
}

/* ---------------------------------------------------------------------------
   Create draft from the wizard
--------------------------------------------------------------------------- */
export async function createProjectDraft(input: {
  category: string;
  occasionSlug: string;
  customOccasion?: string;
  templateSlug: string;
  reuseId?: string;
}): Promise<ProjectActionResult> {
  const user = await getAuthUser();
  if (!user) return { ok: false, error: "Please sign in to create a website." };
  const suspended = await suspendedOwnerError();
  if (suspended) return { ok: false, error: suspended };

  if (!isOccasionCategorySlug(input.category)) return { ok: false, error: "Please choose an occasion." };
  const category = getOccasionCategory(input.category);
  const occasionSlug = String(input.occasionSlug ?? "");
  if (occasionSlug !== "custom" && !category.subOccasions.some((sub) => sub.slug === occasionSlug)) {
    return { ok: false, error: "Please choose an occasion." };
  }
  const catalog = await getCatalog();
  const template = catalog.find((t) => t.slug === input.templateSlug);
  if (!template) return { ok: false, error: "Please choose a template." };

  const customOccasion = String(input.customOccasion ?? "").trim().slice(0, 60);
  if (occasionSlug === "custom" && customOccasion.length < 2) {
    return { ok: false, error: "Please name your occasion." };
  }
  const storedCustom = occasionSlug === "custom" ? customOccasion : null;
  const reuseId = typeof input.reuseId === "string" && isUuid(input.reuseId) ? input.reuseId : null;

  try {
    const supabase = await createSupabaseServerClient();
    if (reuseId) {
      const { data: existing } = await supabase
        .from("projects")
        .select("id, status, template_slug, occasion_category, occasion_slug, custom_occasion")
        .eq("id", reuseId)
        .maybeSingle();
      if (
        existing &&
        existing.status === "draft" &&
        existing.template_slug === template.slug &&
        existing.occasion_category === category.slug &&
        existing.occasion_slug === occasionSlug &&
        (existing.custom_occasion ?? null) === storedCustom
      ) {
        return { ok: true, id: existing.id, reused: true };
      }
    }
    const content = buildDefaultContent(category.slug, occasionSlug, storedCustom);
    const settings = defaultSettingsFor(category.slug, template.slug);
    const { data, error } = await supabase
      .from("projects")
      .insert({
        owner_id: user.id,
        title: content.title,
        slug: null,
        occasion_category: category.slug,
        occasion_slug: occasionSlug,
        custom_occasion: storedCustom,
        template_slug: template.slug,
        status: "draft",
        content,
        settings,
      })
      .select("id")
      .single();
    if (error || !data) return { ok: false, error: "Your website could not be created. Please try again." };
    await logActivity(user.id, "created", `Started a new website: ${content.title}`, data.id);
    return { ok: true, id: data.id };
  } catch {
    return { ok: false, error: "Your website could not be created right now. Please try again." };
  }
}

/* ---------------------------------------------------------------------------
   Save edits (autosave from wizard / editor)
--------------------------------------------------------------------------- */
export async function saveProject(input: {
  id: string;
  title?: string;
  content?: Partial<SiteContent>;
  settings?: Partial<SiteSettings>;
  templateSlug?: string;
  /** Revision the client last synced; a newer server revision means another device saved first. */
  baseUpdatedAt?: string | null;
  /** Resolve a conflict in favour of this client's edit. */
  force?: boolean;
}): Promise<{ ok: boolean; error?: string; updatedAt?: string; code?: "conflict" | "not_found" | "auth" }> {
  const user = await getAuthUser();
  if (!user) return { ok: false, error: "Please sign in again.", code: "auth" };
  if (!isUuid(input.id)) return { ok: false, error: "Website not found.", code: "not_found" };

  const existing = await getOwnerProject(input.id);
  if (!existing || existing.owner_id !== user.id) return { ok: false, error: "Website not found.", code: "not_found" };
  if (!input.force && hasRevisionConflict(input.baseUpdatedAt, existing.updated_at)) {
    return {
      ok: false,
      code: "conflict",
      error: "This website was changed somewhere else since you opened it.",
      updatedAt: existing.updated_at,
    };
  }

  try {
    const supabase = await createSupabaseServerClient();
    const patch: Record<string, unknown> = {};

    if (typeof input.title === "string") {
      const title = input.title.trim().slice(0, 120);
      patch.title = title || existing.title;
    }

    if (input.content) {
      const merged = normaliseContent({ ...existing.content, ...input.content });
      // Arrays are replaced wholesale, strings are trimmed & length-limited.
      merged.title = merged.title.trim().slice(0, 120);
      merged.hostName = merged.hostName.trim().slice(0, 120);
      merged.tagline = merged.tagline.trim().slice(0, 200);
      merged.description = merged.description.trim().slice(0, 3000);
      merged.story = merged.story.trim().slice(0, 6000);
      merged.message = merged.message.trim().slice(0, 3000);
      merged.birthdayMessage = merged.birthdayMessage.trim().slice(0, 3000);
      merged.achievementMessage = merged.achievementMessage.trim().slice(0, 3000);
      merged.thankYouMessage = merged.thankYouMessage.trim().slice(0, 2000);
      merged.venueAddress = merged.venueAddress.trim().slice(0, 300);
      merged.venueUrl = merged.venueUrl.trim().slice(0, 500);
      merged.rsvpNote = merged.rsvpNote.trim().slice(0, 400);
      merged.giftInfo = merged.giftInfo.trim().slice(0, 1500);
      merged.achievements = (Array.isArray(input.content.achievements) ? input.content.achievements : existing.content.achievements)
        .map((a) => String(a).trim().slice(0, 200))
        .filter(Boolean)
        .slice(0, 30);
      merged.sponsors = (Array.isArray(input.content.sponsors) ? input.content.sponsors : existing.content.sponsors)
        .map((s) => String(s).trim().slice(0, 120))
        .filter(Boolean)
        .slice(0, 30);
      merged.speakers = (Array.isArray(input.content.speakers) ? input.content.speakers : existing.content.speakers)
        .map((s, i) => ({
          id: String(s.id || `speaker-${i}`),
          name: String(s.name ?? "").trim().slice(0, 100),
          role: String(s.role ?? "").trim().slice(0, 140),
          bio: String(s.bio ?? "").trim().slice(0, 600),
        }))
        .filter((s) => s.name)
        .slice(0, 20);
      patch.content = merged;
      if (!patch.title && merged.title) patch.title = merged.title;
    }

    if (input.settings) {
      const incoming = input.settings;
      // Privacy locks (password hashes + access modes) are only changed through their dedicated actions.
      const merged: SiteSettings = {
        ...existing.settings,
        ...incoming,
        colors: { ...existing.settings.colors, ...(incoming.colors ?? {}) },
        rsvp: { ...existing.settings.rsvp, ...(incoming.rsvp ?? {}) },
        privacy: {
          ...existing.settings.privacy,
          ...(incoming.privacy ?? {}),
          siteAccess: existing.settings.privacy.siteAccess,
          sitePasswordHash: existing.settings.privacy.sitePasswordHash,
          galleryAccess: existing.settings.privacy.galleryAccess,
          galleryPasswordHash: existing.settings.privacy.galleryPasswordHash,
        },
        sectionTitles: { ...existing.settings.sectionTitles, ...(incoming.sectionTitles ?? {}) },
        sectionOrder: Array.isArray(incoming.sectionOrder) ? incoming.sectionOrder.filter((s) => typeof s === "string").slice(0, 40) : existing.settings.sectionOrder,
        hiddenSections: Array.isArray(incoming.hiddenSections) ? incoming.hiddenSections.filter((s) => typeof s === "string").slice(0, 40) : existing.settings.hiddenSections,
        customSections: Array.isArray(incoming.customSections)
          ? incoming.customSections
              .filter((s) => s && typeof s.id === "string")
              .map((s) => ({
                id: s.id.slice(0, 40),
                title: String(s.title ?? "").trim().slice(0, 100),
                body: String(s.body ?? "").trim().slice(0, 4000),
              }))
              .slice(0, 12)
          : existing.settings.customSections,
      };
      merged.fontPair = typeof merged.fontPair === "string" ? merged.fontPair.slice(0, 40) : existing.settings.fontPair;
      merged.rsvp = {
        enabled: merged.rsvp.enabled !== false,
        requireEmail: merged.rsvp.requireEmail !== false,
        allowPlusOnes: Boolean(merged.rsvp.allowPlusOnes),
        maxGuests: Math.min(20, Math.max(1, Number(merged.rsvp.maxGuests) || 4)),
        closed: Boolean(merged.rsvp.closed),
      };
      merged.privacy = {
        ...merged.privacy,
        downloadsEnabled: merged.privacy.downloadsEnabled !== false,
        guestUploadsEnabled: Boolean(merged.privacy.guestUploadsEnabled),
        searchIndexing: merged.privacy.searchIndexing !== false,
      };
      patch.settings = merged;
      patch.search_indexing = merged.privacy.searchIndexing;
    }

    if (typeof input.templateSlug === "string" && /^[a-z0-9-]{2,60}$/.test(input.templateSlug) && input.templateSlug !== existing.template_slug) {
      const catalog = await getCatalog();
      const template = catalog.find((t) => t.slug === input.templateSlug);
      if (template) patch.template_slug = template.slug;
    }

    if (Object.keys(patch).length === 0) return { ok: true, updatedAt: existing.updated_at };

    const { data, error } = await supabase
      .from("projects")
      .update(patch)
      .eq("id", input.id)
      .eq("owner_id", user.id)
      .select("updated_at")
      .single();
    if (error || !data) return { ok: false, error: "Your changes could not be saved. Please try again." };
    return { ok: true, updatedAt: data.updated_at };
  } catch {
    return { ok: false, error: "Your changes could not be saved right now. Please try again." };
  }
}

/* ---------------------------------------------------------------------------
   Publish / unpublish / slug
--------------------------------------------------------------------------- */
export async function publishProject(input: { id: string; slug?: string }): Promise<ProjectActionResult> {
  const user = await getAuthUser();
  if (!user) return { ok: false, error: "Please sign in again." };
  const existing = await getOwnerProject(input.id);
  if (!existing || existing.owner_id !== user.id) return { ok: false, error: "Website not found." };
  const suspended = await suspendedOwnerError();
  if (suspended) return { ok: false, error: suspended };

  const c = existing.content;
  if (!c.title.trim() && !c.hostName.trim() && !c.brideName.trim() && !c.groomName.trim()) {
    return { ok: false, error: "Add a title or host name before publishing." };
  }

  try {
    let slug = existing.slug;
    if (typeof input.slug === "string" && input.slug.trim()) {
      const cleaned = slugify(input.slug);
      const invalid = validateSlug(cleaned);
      if (invalid) return { ok: false, error: invalid };
      if (cleaned !== slug) {
        if (await slugTaken(cleaned, existing.id)) {
          return { ok: false, error: "That link is already taken. Please choose another." };
        }
      }
      slug = cleaned;
    }
    if (!slug) {
      const fallback = occasionLabel(existing.occasion_category, existing.occasion_slug, existing.custom_occasion);
      slug = await uniqueSlugFromTitle(c.title || c.hostName || fallback, fallback);
    }

    const admin = createSupabaseAdminClient();

    // Already live: keep it live (idempotent) and only apply a link change.
    if (existing.status === "published") {
      if (slug !== existing.slug) {
        const { error } = await admin.from("projects").update({ slug }).eq("id", existing.id).eq("owner_id", user.id);
        if (error) return { ok: false, error: "Your link could not be updated. Please try again." };
      }
      return { ok: true, slug, id: existing.id };
    }

    // Publishing gate: a verified package covering the selected design is
    // required unless the administrator has turned the requirement off.
    // Enforced here on the server; the database guard blocks direct bypasses.
    const [entitlements, packages, settings, catalog] = await Promise.all([
      getEntitlementsForUser(user.id, user.email),
      listPackages(),
      getPlatformSettings(),
      getCatalog({ includeInactive: true }),
    ]);
    const template = catalog.find((t) => t.slug === existing.template_slug);
    const capability = canPublishTemplateWithPlan(
      { active: entitlements.active, planSlug: entitlements.planSlug },
      template ? { packages: template.packageSlugs } : null,
      packages,
    );
    const requiresPayment = settings.publishRequiresPayment !== false;
    if (requiresPayment && !capability.ok) {
      if (!existing.published_at) {
        // Publication was requested but payment is still pending. The database
        // guard keeps expires_at untouched: paying never extends the 14-day clock.
        await admin
          .from("projects")
          .update({ publish_state: "awaiting_payment", publish_requested_at: new Date().toISOString() })
          .eq("id", existing.id)
          .eq("owner_id", user.id)
          .neq("status", "published")
          .is("published_at", null);
      }
      const required = packages.find((p) => p.slug === capability.requiredSlug) ?? null;
      if (!required) {
        return { ok: false, error: "Publishing is not available right now. Please try again later." };
      }
      let promo: PublicPromotionPrice | null = null;
      try {
        promo = await getActivePromotionForPackage(required);
      } catch {
        promo = null;
      }
      return {
        ok: false,
        code: "payment_required",
        error: `Publishing this design requires the ${required.name} package.`,
        requiredPackage: {
          slug: required.slug,
          name: required.name,
          tagline: required.tagline,
          description: required.description,
          features: Array.isArray(required.features) ? required.features : [],
          storageLimitBytes: required.storage_limit_bytes,
          priceMinor: required.price_minor,
          currency: required.currency,
          billingNote: required.billing_note,
          promo,
        },
      };
    }

    // Publish via the service role so the database guard can reject any
    // client that tries to set status = 'published' on its own.
    const { error } = await admin
      .from("projects")
      .update({
        slug,
        status: "published",
        publish_state: "published",
        published_at: existing.published_at ?? new Date().toISOString(),
        title: existing.title || c.title || "My Celebration",
        expires_at: null,
      })
      .eq("id", existing.id)
      .eq("owner_id", user.id)
      .neq("status", "published");
    if (error) return { ok: false, error: "Your website could not be published. Please try again." };
    await logActivity(user.id, "published", `Published "${existing.title}" at /w/${slug}`, existing.id);
    try {
      const session = await getOwnerSession();
      if (user.email) {
        await sendEmail({
          to: user.email,
          template: "website_published",
          data: {
            name: session?.profile.full_name || "there",
            title: existing.title || c.title || "Your website",
            url: `${getSiteUrl()}/w/${slug}`,
          },
        });
      }
    } catch {
      // Publishing succeeded; notification delivery is best-effort.
    }
    return { ok: true, slug, id: existing.id };
  } catch {
    return { ok: false, error: "Your website could not be published right now. Please try again." };
  }
}

export async function unpublishProject(input: { id: string }): Promise<ProjectActionResult> {
  const user = await getAuthUser();
  if (!user) return { ok: false, error: "Please sign in again." };
  const existing = await getOwnerProject(input.id);
  if (!existing || existing.owner_id !== user.id) return { ok: false, error: "Website not found." };
  if (existing.status !== "published") return { ok: true, id: existing.id };
  try {
    const admin = createSupabaseAdminClient();
    const { error } = await admin
      .from("projects")
      .update({ status: "draft", publish_state: "unpublished" })
      .eq("id", existing.id)
      .eq("owner_id", user.id);
    if (error) return { ok: false, error: "Your website could not be unpublished. Please try again." };
    await logActivity(user.id, "unpublished", `Unpublished "${existing.title}"`, existing.id);
    return { ok: true, id: existing.id };
  } catch {
    return { ok: false, error: "Your website could not be unpublished right now. Please try again." };
  }
}

export async function changeSlug(input: { id: string; slug: string }): Promise<ProjectActionResult> {
  const user = await getAuthUser();
  if (!user) return { ok: false, error: "Please sign in again." };
  const existing = await getOwnerProject(input.id);
  if (!existing || existing.owner_id !== user.id) return { ok: false, error: "Website not found." };
  const cleaned = slugify(String(input.slug ?? ""));
  const invalid = validateSlug(cleaned);
  if (invalid) return { ok: false, error: invalid };
  if (cleaned === existing.slug) return { ok: true, slug: cleaned };
  try {
    if (await slugTaken(cleaned, existing.id)) {
      return { ok: false, error: "That link is already taken. Please choose another." };
    }
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.from("projects").update({ slug: cleaned }).eq("id", existing.id).eq("owner_id", user.id);
    if (error) return { ok: false, error: "Your link could not be updated. Please try again." };
    await logActivity(user.id, "link-updated", `Changed website link to /w/${cleaned}`, existing.id);
    return { ok: true, slug: cleaned };
  } catch {
    return { ok: false, error: "Your link could not be updated right now. Please try again." };
  }
}

/* ---------------------------------------------------------------------------
   Duplicate / delete
--------------------------------------------------------------------------- */
export async function duplicateProject(input: { id: string }): Promise<ProjectActionResult> {
  const user = await getAuthUser();
  if (!user) return { ok: false, error: "Please sign in again." };
  const existing = await getOwnerProject(input.id);
  if (!existing || existing.owner_id !== user.id) return { ok: false, error: "Website not found." };
  try {
    const supabase = await createSupabaseServerClient();
    const settings: SiteSettings = {
      ...existing.settings,
      privacy: {
        ...existing.settings.privacy,
        siteAccess: "public",
        sitePasswordHash: undefined,
        galleryAccess: "public",
        galleryPasswordHash: undefined,
      },
    };
    const title = `${existing.title || "Untitled"} (Copy)`.slice(0, 120);
    const { data: created, error } = await supabase
      .from("projects")
      .insert({
        owner_id: user.id,
        title,
        slug: null,
        occasion_category: existing.occasion_category,
        occasion_slug: existing.occasion_slug,
        custom_occasion: existing.custom_occasion,
        template_slug: existing.template_slug,
        status: "draft",
        content: existing.content,
        settings,
      })
      .select("id")
      .single();
    if (error || !created) return { ok: false, error: "The website could not be duplicated. Please try again." };

    const { data: events } = await supabase.from("project_events").select("*").eq("project_id", existing.id);
    if (events && events.length > 0) {
      await supabase.from("project_events").insert(
        events.map((event) => ({
          project_id: created.id,
          name: event.name,
          event_date: event.event_date,
          start_time: event.start_time,
          end_time: event.end_time,
          venue: event.venue,
          address: event.address,
          description: event.description,
          dress_code: event.dress_code,
          image_url: event.image_url,
          sort_order: event.sort_order,
        })),
      );
    }
    const { data: albums } = await supabase.from("albums").select("*").eq("project_id", existing.id);
    if (albums && albums.length > 0) {
      await supabase.from("albums").insert(
        albums.map((album) => ({
          project_id: created.id,
          owner_id: user.id,
          name: album.name,
          description: album.description,
          visibility: album.visibility,
          sort_order: album.sort_order,
        })),
      );
    }
    await logActivity(user.id, "duplicated", `Duplicated "${existing.title}"`, created.id);
    return { ok: true, id: created.id };
  } catch {
    return { ok: false, error: "The website could not be duplicated right now. Please try again." };
  }
}

async function removeStoragePrefix(prefix: string): Promise<void> {
  try {
    const admin = createSupabaseAdminClient();
    const bucket = admin.storage.from(MEDIA_BUCKET);
    const { data: entries } = await bucket.list(prefix, { limit: 1000 });
    if (!entries || entries.length === 0) return;
    const files: string[] = [];
    for (const entry of entries) {
      const path = `${prefix}/${entry.name}`;
      if (entry.id === null || entry.metadata === null) {
        await removeStoragePrefix(path);
      } else {
        files.push(path);
      }
    }
    for (let i = 0; i < files.length; i += 100) {
      await bucket.remove(files.slice(i, i + 100));
    }
  } catch {
    // Best-effort cleanup; deleting the project row still succeeds.
  }
}

export async function deleteProject(input: { id: string }): Promise<ProjectActionResult> {
  const user = await getAuthUser();
  if (!user) return { ok: false, error: "Please sign in again." };
  const existing = await getOwnerProject(input.id);
  if (!existing || existing.owner_id !== user.id) return { ok: false, error: "Website not found." };
  try {
    await removeStoragePrefix(`${user.id}/${existing.id}`);
    await removeStoragePrefix(`${user.id}/guest/${existing.id}`);
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.from("projects").delete().eq("id", existing.id).eq("owner_id", user.id);
    if (error) return { ok: false, error: "The website could not be deleted. Please try again." };
    await logActivity(user.id, "deleted", `Deleted "${existing.title}"`, null);
    return { ok: true };
  } catch {
    return { ok: false, error: "The website could not be deleted right now. Please try again." };
  }
}

/* ---------------------------------------------------------------------------
   Events
--------------------------------------------------------------------------- */
export async function saveEvents(input: {
  id: string;
  events: Array<{
    id?: string;
    name: string;
    event_date: string | null;
    start_time: string | null;
    end_time: string | null;
    venue: string | null;
    address: string | null;
    description: string | null;
    dress_code: string | null;
    image_url: string | null;
  }>;
  baseUpdatedAt?: string | null;
  force?: boolean;
}): Promise<ProjectActionResult> {
  const user = await getAuthUser();
  if (!user) return { ok: false, error: "Please sign in again." };
  const existing = await getOwnerProject(input.id);
  if (!existing || existing.owner_id !== user.id) return { ok: false, error: "Website not found." };
  if (!input.force && hasRevisionConflict(input.baseUpdatedAt, existing.updated_at)) {
    return {
      ok: false,
      code: "conflict",
      error: "This website was changed somewhere else since you opened it.",
      updatedAt: existing.updated_at,
    };
  }
  if (!Array.isArray(input.events)) return { ok: false, error: "Invalid schedule." };
  if (input.events.length > 30) return { ok: false, error: "You can add up to 30 events." };
  // Drafts can be edited freely on any design; the package schedule allowance
  // only applies once a website is live.
  if (existing.status === "published") {
    const entitlements = await getEntitlementsForUser(user.id, user.email);
    const maxEvents = Math.max(1, entitlements.maxEvents || 1);
    if (input.events.length > maxEvents) {
      return {
        ok: false,
        error:
          maxEvents === 1
            ? "Your current package includes 1 schedule event. Upgrade your package to add more."
            : `Your current package includes up to ${maxEvents} schedule events. Upgrade your package to add more.`,
      };
    }
  }

  const rows = [];
  for (let i = 0; i < input.events.length; i++) {
    const e = input.events[i];
    const name = String(e.name ?? "").trim().slice(0, 120);
    if (!name) return { ok: false, error: "Each event needs a name." };
    const date = e.event_date ? String(e.event_date).trim() : "";
    if (date && !DATE_RE.test(date)) return { ok: false, error: `"${name}" has an invalid date.` };
    const start = e.start_time ? String(e.start_time).trim().slice(0, 5) : "";
    const end = e.end_time ? String(e.end_time).trim().slice(0, 5) : "";
    if ((start && !TIME_RE.test(start)) || (end && !TIME_RE.test(end))) {
      return { ok: false, error: `"${name}" has an invalid time.` };
    }
    if (start && end && end < start) return { ok: false, error: `"${name}" ends before it starts.` };
    rows.push({
      project_id: existing.id,
      name,
      event_date: date || null,
      start_time: start || null,
      end_time: end || null,
      venue: e.venue ? String(e.venue).trim().slice(0, 160) || null : null,
      address: e.address ? String(e.address).trim().slice(0, 300) || null : null,
      description: e.description ? String(e.description).trim().slice(0, 1200) || null : null,
      dress_code: e.dress_code ? String(e.dress_code).trim().slice(0, 160) || null : null,
      image_url: e.image_url ? String(e.image_url).trim().slice(0, 500) || null : null,
      sort_order: i,
    });
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { error: deleteError } = await supabase.from("project_events").delete().eq("project_id", existing.id);
    if (deleteError) return { ok: false, error: "The schedule could not be saved. Please try again." };
    if (rows.length > 0) {
      const { error } = await supabase.from("project_events").insert(rows);
      if (error) return { ok: false, error: "The schedule could not be saved. Please try again." };
    }
    const touchedAt = new Date().toISOString();
    const { data: touched, error: touchError } = await supabase
      .from("projects")
      .update({ updated_at: touchedAt })
      .eq("id", existing.id)
      .eq("owner_id", user.id)
      .select("updated_at")
      .single();
    return { ok: true, id: existing.id, updatedAt: !touchError && touched?.updated_at ? touched.updated_at : touchedAt };
  } catch {
    return { ok: false, error: "The schedule could not be saved right now. Please try again." };
  }
}

/* ---------------------------------------------------------------------------
   Password protection
--------------------------------------------------------------------------- */
export async function setSitePassword(input: { id: string; password: string | null }): Promise<ProjectActionResult> {
  const user = await getAuthUser();
  if (!user) return { ok: false, error: "Please sign in again." };
  const existing = await getOwnerProject(input.id);
  if (!existing || existing.owner_id !== user.id) return { ok: false, error: "Website not found." };

  const password = input.password === null ? null : String(input.password ?? "");
  if (password !== null && (password.length < 4 || password.length > 100)) {
    return { ok: false, error: "Use a password between 4 and 100 characters." };
  }
  const privacy = {
    ...existing.settings.privacy,
    siteAccess: password ? ("password" as const) : ("public" as const),
    sitePasswordHash: password ? hashPassword(password) : undefined,
  };
  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
      .from("projects")
      .update({ settings: { ...existing.settings, privacy } })
      .eq("id", existing.id)
      .eq("owner_id", user.id);
    if (error) return { ok: false, error: "Privacy settings could not be saved. Please try again." };
    return { ok: true, id: existing.id };
  } catch {
    return { ok: false, error: "Privacy settings could not be saved right now. Please try again." };
  }
}

export async function setGalleryPassword(input: { id: string; password: string | null }): Promise<ProjectActionResult> {
  const user = await getAuthUser();
  if (!user) return { ok: false, error: "Please sign in again." };
  const existing = await getOwnerProject(input.id);
  if (!existing || existing.owner_id !== user.id) return { ok: false, error: "Website not found." };

  const password = input.password === null ? null : String(input.password ?? "");
  if (password !== null && (password.length < 4 || password.length > 100)) {
    return { ok: false, error: "Use a password between 4 and 100 characters." };
  }
  const privacy = {
    ...existing.settings.privacy,
    galleryAccess: password ? ("private" as const) : ("public" as const),
    galleryPasswordHash: password ? hashPassword(password) : undefined,
  };
  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
      .from("projects")
      .update({ settings: { ...existing.settings, privacy } })
      .eq("id", existing.id)
      .eq("owner_id", user.id);
    if (error) return { ok: false, error: "Privacy settings could not be saved. Please try again." };
    return { ok: true, id: existing.id };
  } catch {
    return { ok: false, error: "Privacy settings could not be saved right now. Please try again." };
  }
}
