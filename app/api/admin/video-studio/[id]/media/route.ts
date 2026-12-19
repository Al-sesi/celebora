import { NextResponse } from "next/server";
import { getAdminAccess, type AdminAccess } from "@/lib/admin";
import { getAdVideo, signedAdMediaUrl } from "@/lib/video-studio/jobs";


function denied(access: Extract<AdminAccess, { ok: false }>) {
  const unauthenticated = access.reason === "unauthenticated";
  return NextResponse.json(
    { ok: false, error: unauthenticated ? "Sign in required." : "Not allowed." },
    { status: unauthenticated ? 401 : 403, headers: { "Cache-Control": "no-store" } },
  );
}

/**
 * Redirects an authorised admin to a short-lived signed URL for the rendered
 * MP4 (inline for the preview player, attachment when ?download=1). The file
 * itself never gets a permanent public URL.
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const access = await getAdminAccess("video.view");
  if (!access.ok) return denied(access);
  const { id } = await params;
  const video = await getAdVideo(id);
  if (!video) {
    return NextResponse.json({ ok: false, error: "Advertisement not found." }, { status: 404 });
  }
  const download = new URL(request.url).searchParams.get("download") === "1";
  const url = await signedAdMediaUrl(video, download);
  if (!url) {
    return NextResponse.json(
      { ok: false, error: "This advertisement does not have a finished video file." },
      { status: 409 },
    );
  }
  return new NextResponse(null, {
    status: 302,
    headers: { Location: url, "Cache-Control": "no-store" },
  });
}
