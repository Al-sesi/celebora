import { NextResponse } from "next/server";
import { getAdminAccess, type AdminAccess } from "@/lib/admin";
import { getAdVideo, runAdRenderStep } from "@/lib/video-studio/jobs";

export const maxDuration = 300;

function denied(access: Extract<AdminAccess, { ok: false }>) {
  const unauthenticated = access.reason === "unauthenticated";
  return NextResponse.json(
    { ok: false, error: unauthenticated ? "Sign in required." : "Not allowed." },
    { status: unauthenticated ? 401 : 403, headers: { "Cache-Control": "no-store" } },
  );
}

/**
 * Renders the next scene of a queued/rendering advertisement, or assembles the
 * final MP4 once all scenes are rendered. Called repeatedly by the studio UI
 * until the job reaches "ready" or "failed".
 */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const access = await getAdminAccess("video.manage");
  if (!access.ok) return denied(access);
  const { id } = await params;
  const existing = await getAdVideo(id);
  if (!existing) {
    return NextResponse.json({ ok: false, error: "Advertisement not found." }, { status: 404 });
  }
  const video = await runAdRenderStep(id);
  if (!video) {
    return NextResponse.json({ ok: false, error: "Advertisement not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true, video }, { headers: { "Cache-Control": "no-store" } });
}
