import { NextResponse } from "next/server";
import { getCmsSession } from "@/server/auth/cms-session";
import { canAnywhere, loadPrincipal } from "@/server/auth/rbac";
import { cmsPreviewEmbedUrl } from "@/server/bunny/playback";

export const instant = false;

export async function GET(request: Request) {
  const session = await getCmsSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const principal = await loadPrincipal(session.user.id);
  if (!canAnywhere(principal, "media.upload")) {
    return NextResponse.json(
      { error: "You cannot preview uploads." },
      { status: 403 },
    );
  }

  const videoId = new URL(request.url).searchParams.get("videoId")?.trim();
  if (!videoId || videoId.length > 80) {
    return NextResponse.json({ error: "Missing video id." }, { status: 400 });
  }

  const embedUrl = cmsPreviewEmbedUrl(videoId);
  if (!embedUrl) {
    return NextResponse.json(
      { error: "Bunny preview is not configured." },
      { status: 503 },
    );
  }

  return NextResponse.json({ embedUrl });
}
