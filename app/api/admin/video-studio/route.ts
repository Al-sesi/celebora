import { NextResponse } from "next/server";
import { auditAs, getAdminAccess, type AdminAccess } from "@/lib/admin";
import {
  createAdVideo,
  getActiveAdVideo,
  listAdVideos,
  reapStaleAdVideos,
} from "@/lib/video-studio/jobs";
import { validateAdOptions } from "@/lib/video-studio/types";

export const maxDuration = 300;

function denied(access: Extract<AdminAccess, { ok: false }>) {
  const unauthenticated = access.reason === "unauthenticated";
  return NextResponse.json(
    { ok: false, error: unauthenticated ? "Sign in required." : "Not allowed." },
    { status: unauthenticated ? 401 : 403, headers: { "Cache-Control": "no-store" } },
  );
}

export async function GET() {
  const access = await getAdminAccess("video.view");
  if (!access.ok) return denied(access);
  await reapStaleAdVideos();
  const [videos, active] = await Promise.all([listAdVideos(), getActiveAdVideo()]);
  return NextResponse.json({ ok: true, videos, activeId: active?.id ?? null }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const access = await getAdminAccess("video.manage");
  if (!access.ok) return denied(access);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }
  const parsed = validateAdOptions(body);
  if (!parsed.ok) return NextResponse.json({ ok: false, error: parsed.error }, { status: 400 });

  const created = await createAdVideo(parsed.options, access.session);
  if (!created.ok) {
    return NextResponse.json(
      { ok: false, error: created.error, activeId: created.active?.id ?? null },
      { status: created.status, headers: { "Cache-Control": "no-store" } },
    );
  }

  await auditAs(access.session, "video.generate", "ad_video", created.row.id, {
    title: parsed.options.title,
    duration: parsed.options.duration,
    aspect: parsed.options.aspect,
    voice: parsed.options.voice,
    music: parsed.options.music,
  });

  // Rendering is driven in bounded steps by the studio UI (POST .../[id]/step),
  // so no single serverless request has to render a whole 1–2 minute video.
  return NextResponse.json({ ok: true, video: created.row }, { headers: { "Cache-Control": "no-store" } });
}
