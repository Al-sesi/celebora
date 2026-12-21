import { NextResponse } from "next/server";
import { createSupabaseServerClient, getAuthUser } from "@/lib/supabase/server";
import { isUuid } from "@/lib/projects-server";
import { saveEvents, saveProject } from "@/lib/actions/projects";
import type { SiteContent, SiteSettings } from "@/lib/types";

type SyncEvent = {
  name: string;
  event_date: string | null;
  start_time: string | null;
  end_time: string | null;
  venue: string | null;
  address: string | null;
  description: string | null;
  dress_code: string | null;
  image_url: string | null;
};

type SyncBody = {
  id?: string;
  title?: string;
  content?: Partial<SiteContent>;
  settings?: Partial<SiteSettings>;
  templateSlug?: string;
  events?: SyncEvent[];
  baseUpdatedAt?: string | null;
  force?: boolean;
};

function serverRevisionNewer(base: string | null | undefined, server: string | null | undefined): boolean {
  if (!base || !server) return false;
  const baseMs = Date.parse(base);
  const serverMs = Date.parse(server);
  return Number.isFinite(baseMs) && Number.isFinite(serverMs) && serverMs > baseMs;
}

async function currentUpdatedAt(projectId: string): Promise<string | null> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.from("projects").select("updated_at").eq("id", projectId).maybeSingle();
    return (data?.updated_at as string | undefined) ?? null;
  } catch {
    return null;
  }
}

function cleanEvents(value: unknown): SyncEvent[] | null {
  if (!Array.isArray(value)) return null;
  if (value.length > 30) return null;
  const events: SyncEvent[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== "object") return null;
    const item = raw as Record<string, unknown>;
    const str = (key: string) => (typeof item[key] === "string" ? (item[key] as string) : null);
    const name = typeof item.name === "string" ? item.name : "";
    if (!name.trim() || name.length > 120) return null;
    if ((item.venue !== null && item.venue !== undefined && typeof item.venue !== "string") || (item.image_url !== null && item.image_url !== undefined && typeof item.image_url !== "string")) {
      return null;
    }
    events.push({
      name,
      event_date: str("event_date"),
      start_time: str("start_time"),
      end_time: str("end_time"),
      venue: str("venue"),
      address: str("address"),
      description: str("description"),
      dress_code: str("dress_code"),
      image_url: str("image_url"),
    });
  }
  return events;
}

export async function POST(request: Request) {
  const user = await getAuthUser();
  if (!user) {
    return NextResponse.json({ ok: false, code: "auth", error: "Please sign in again to sync your changes." }, { status: 401 });
  }

  let body: SyncBody;
  try {
    body = (await request.json()) as SyncBody;
  } catch {
    return NextResponse.json({ ok: false, error: "The saved changes could not be read." }, { status: 400 });
  }

  const projectId = typeof body.id === "string" ? body.id : "";
  if (!isUuid(projectId)) {
    return NextResponse.json({ ok: false, error: "Website not found." }, { status: 404 });
  }

  let revision: string | null = null;
  try {
    const supabase = await createSupabaseServerClient();
    const { data: project } = await supabase
      .from("projects")
      .select("id, owner_id, updated_at")
      .eq("id", projectId)
      .maybeSingle();
    if (!project || project.owner_id !== user.id) {
      return NextResponse.json({ ok: false, error: "Website not found." }, { status: 404 });
    }
    revision = (project.updated_at as string | undefined) ?? null;
  } catch {
    return NextResponse.json({ ok: false, error: "Sync is temporarily unavailable. Please try again." }, { status: 503 });
  }

  const force = body.force === true;
  const baseUpdatedAt = typeof body.baseUpdatedAt === "string" ? body.baseUpdatedAt : null;
  if (!force && serverRevisionNewer(baseUpdatedAt, revision)) {
    return NextResponse.json(
      {
        ok: false,
        code: "conflict",
        error: "This website was changed somewhere else since you saved this device copy.",
        updatedAt: revision,
      },
      { status: 409 },
    );
  }

  const hasProjectFields =
    typeof body.title === "string" ||
    (body.content !== undefined && body.content !== null && typeof body.content === "object") ||
    (body.settings !== undefined && body.settings !== null && typeof body.settings === "object") ||
    typeof body.templateSlug === "string";
  const hasEvents = body.events !== undefined;

  if (!hasProjectFields && !hasEvents) {
    return NextResponse.json({ ok: true, updatedAt: revision });
  }

  let events: SyncEvent[] | null = null;
  if (hasEvents) {
    events = cleanEvents(body.events);
    if (!events) {
      return NextResponse.json({ ok: false, error: "The saved schedule is not valid.", updatedAt: revision }, { status: 400 });
    }
  }

  let latestRevision = revision;
  let projectSaved = false;

  if (hasProjectFields) {
    const projectResult = await saveProject({
      id: projectId,
      title: typeof body.title === "string" ? body.title : undefined,
      content: body.content && typeof body.content === "object" ? body.content : undefined,
      settings: body.settings && typeof body.settings === "object" ? body.settings : undefined,
      templateSlug: typeof body.templateSlug === "string" ? body.templateSlug : undefined,
      baseUpdatedAt: null,
      force: true,
    });
    if (!projectResult.ok) {
      const fresh = (await currentUpdatedAt(projectId)) ?? latestRevision;
      return NextResponse.json(
        { ok: false, code: projectResult.code ?? "save_failed", error: projectResult.error || "Your changes could not be saved.", updatedAt: fresh },
        { status: projectResult.code === "auth" ? 401 : 500 },
      );
    }
    projectSaved = true;
    latestRevision = projectResult.updatedAt ?? latestRevision;
  }

  if (events) {
    const eventsResult = await saveEvents({ id: projectId, events, baseUpdatedAt: null, force: true });
    if (!eventsResult.ok) {
      const fresh = (await currentUpdatedAt(projectId)) ?? latestRevision;
      return NextResponse.json(
        { ok: false, code: "events_failed", error: eventsResult.error || "Your schedule could not be saved.", updatedAt: fresh },
        { status: 400 },
      );
    }
    latestRevision = eventsResult.updatedAt ?? latestRevision;
  }

  if (!projectSaved && !events) {
    latestRevision = (await currentUpdatedAt(projectId)) ?? latestRevision;
  }

  return NextResponse.json({ ok: true, updatedAt: latestRevision });
}
