import { NextResponse } from "next/server";
import { auditAs, getAdminAccess, type AdminAccess } from "@/lib/admin";
import { deleteAdVideo, getAdVideo } from "@/lib/video-studio/jobs";
import { isActiveStatus } from "@/lib/video-studio/types";


function denied(access: Extract<AdminAccess, { ok: false }>) {
  const unauthenticated = access.reason === "unauthenticated";
  return NextResponse.json(
    { ok: false, error: unauthenticated ? "Sign in required." : "Not allowed." },
    { status: unauthenticated ? 401 : 403, headers: { "Cache-Control": "no-store" } },
  );
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const access = await getAdminAccess("video.view");
  if (!access.ok) return denied(access);
  const { id } = await params;
  const video = await getAdVideo(id);
  if (!video) {
    return NextResponse.json({ ok: false, error: "Advertisement not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true, video }, { headers: { "Cache-Control": "no-store" } });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const access = await getAdminAccess("video.manage");
  if (!access.ok) return denied(access);
  const { id } = await params;
  const video = await getAdVideo(id);
  if (!video) {
    return NextResponse.json({ ok: false, error: "Advertisement not found." }, { status: 404 });
  }
  if (isActiveStatus(video.status)) {
    return NextResponse.json(
      { ok: false, error: "This advertisement is still being generated. Wait for it to finish before deleting it." },
      { status: 409 },
    );
  }
  const result = await deleteAdVideo(video);
  if (!result.ok) {
    return NextResponse.json({ ok: false, error: result.error }, { status: 500 });
  }
  await auditAs(access.session, "video.delete", "ad_video", video.id, {
    title: video.title,
    durationSeconds: video.durationSeconds,
    aspect: video.aspect,
  });
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
