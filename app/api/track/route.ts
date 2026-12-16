import { NextResponse } from "next/server";
import { logAnalyticsEvent, requestVisitorHash } from "@/lib/analytics-server";
import { hasSiteAccess } from "@/lib/public-access";
import { getPublishedProjectBySlug } from "@/lib/public-site";

const ALLOWED_EVENTS = new Set(["gallery_view"]);

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { slug?: unknown; type?: unknown };
    const slug = String(body.slug ?? "").trim().toLowerCase();
    const type = String(body.type ?? "");
    if (!slug || !ALLOWED_EVENTS.has(type)) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }
    const project = await getPublishedProjectBySlug(slug);
    if (!project) return NextResponse.json({ ok: false }, { status: 404 });
    if (!(await hasSiteAccess(project))) return NextResponse.json({ ok: false }, { status: 403 });

    const visitor = await requestVisitorHash(project.id);
    await logAnalyticsEvent(project.id, "gallery_view", { visitor });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
